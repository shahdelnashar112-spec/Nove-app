<?php

declare(strict_types=1);

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
use Tqdev\PhpCrudApi\Api;
use Tqdev\PhpCrudApi\Column\ReflectionService;
use Tqdev\PhpCrudApi\Config\Config;
use Tqdev\PhpCrudApi\Controller\Responder;
use Tqdev\PhpCrudApi\Database\GenericDB;
use Tqdev\PhpCrudApi\Middleware\Base\Middleware;
use Tqdev\PhpCrudApi\Middleware\Communication\VariableStore;
use Tqdev\PhpCrudApi\Middleware\Router\Router;
use Tqdev\PhpCrudApi\Record\Condition\ColumnCondition;
use Tqdev\PhpCrudApi\Record\Condition\Condition;
use Tqdev\PhpCrudApi\Record\RelationResolver;
use Tqdev\PhpCrudApi\RequestUtils;
use Tqdev\PhpCrudApi\ResponseUtils;

require_once __DIR__ . '/api_common.php';
require_once __DIR__ . '/dashboard_writes.php';

final class DashboardRecordScopes extends Middleware
{
    private RelationResolver $relations;

    public function __construct(
        Router $router,
        Responder $responder,
        GenericDB $db,
        private ReflectionService $reflection
    ) {
        $this->relations = new RelationResolver($reflection);
        $router->load($this);
    }

    public function process(ServerRequestInterface $request, RequestHandlerInterface $next): ResponseInterface
    {
        $account = $request->getAttribute('nova.dashboard_account');
        foreach (RequestUtils::getTableNames($request, $this->reflection) as $name) {
            if (!$this->reflection->hasTable($name)) {
                continue;
            }
            $condition = match ($name) {
                'categories' => null,
                'users' => $this->equals('users', 'id', (string) $account['id']),
                'app_notifications' => $this->equals($name, 'user_id', (string) $account['id']),
                default => $account['role'] === 'merchant'
                    ? $this->merchantScope($name, (string) $account['merchant_id'])
                    : $this->warehouseScope($name, (string) $account['warehouse_manager_id']),
            };
            if ($condition !== null) {
                VariableStore::set("authorization.conditions.$name", $condition);
            }
        }
        return $next->handle($request);
    }

    private function merchantScope(string $name, string $id): Condition
    {
        $brand = fn () => $this->equals('brands', 'merchant_id', $id);
        $order = fn () => $this->equals('orders', 'merchant_id', $id);
        $product = fn () => $this->related('products', 'brands', $brand());
        return match ($name) {
            'merchants' => $this->equals($name, 'id', $id),
            'brands' => $brand(),
            'products' => $product(),
            'orders' => $order(),
            'order_items' => $this->related($name, 'orders', $order())
                ->_and($this->related($name, 'products', $product())),
            'payments', 'customers', 'couriers', 'courier_visits' => $this->related($name, 'orders', $order()),
            'warehouses' => $this->related($name, 'products', $product()),
            'merchant_supplier_transactions' => $this->equals($name, 'merchant_id', $id),
            'suppliers' => $this->related(
                $name,
                'merchant_supplier_transactions',
                $this->equals('merchant_supplier_transactions', 'merchant_id', $id)
            ),
        };
    }

    private function warehouseScope(string $name, string $id): Condition
    {
        $warehouse = fn () => $this->equals('warehouses', 'manager_id', $id);
        $product = fn () => $this->related('products', 'warehouses', $warehouse());
        $item = fn () => $this->related('order_items', 'products', $product());
        return match ($name) {
            'warehouse_managers' => $this->equals($name, 'id', $id),
            'warehouses' => $warehouse(),
            'products' => $product(),
            'brands' => $this->related($name, 'products', $product()),
            'order_items' => $item(),
            'orders' => $this->related($name, 'order_items', $item()),
        };
    }

    private function equals(string $table, string $column, string $value): ColumnCondition
    {
        return new ColumnCondition($this->reflection->getTable($table)->getColumn($column), 'eq', $value);
    }

    private function related(string $table, string $related, Condition $condition): Condition
    {
        return $this->relations->relate($this->reflection->getTable($table), $related, $condition)
            ?? throw new LogicException("Missing dashboard relation from $table to $related.");
    }
}

function dashboardRecords(
    ServerRequestInterface $request,
    string $basePath,
    string $route,
    PDO $db,
    array $account,
    array $settings
): void {
    $merchant = $account['role'] === 'merchant';
    $tables = ['users', 'categories', 'brands', 'products', 'orders', 'order_items', 'warehouses', 'app_notifications'];
    $tables = [...$tables, ...($merchant
        ? ['merchants', 'payments', 'suppliers', 'merchant_supplier_transactions', 'couriers', 'courier_visits', 'customers']
        : ['warehouse_managers'])];
    if (!preg_match('#^records/([a-z_]+)(?:/([1-9][0-9]{0,19}))?$#D', $route, $match)
        || !in_array($match[1], $tables, true) || (isset($match[2]) && !dashboardValidId($match[2]))) {
        novaResponse(404, ['message' => 'Route not found.']);
        return;
    }
    $table = $match[1];
    $id = $match[2] ?? null;
    if ($request->getMethod() !== 'GET') {
        dashboardWrite($request, $db, $account, $table, $id);
        return;
    }

    $hidden = [
        'users' => ['password', 'remember_token'],
        'warehouse_managers' => ['admin_notes'],
        'payments' => ['transaction_reference', 'notes'],
        'couriers' => ['user_id', 'hire_date', 'violations_count', 'manager_notes'],
        'courier_visits' => ['notes'],
        'customers' => ['user_id', 'national_id', 'gender', 'birth_date', 'wallet_balance', 'reports_count'],
    ];
    if ($merchant) {
        $hidden['warehouses'] = ['manager_id'];
    } else {
        $hidden['brands'] = ['merchant_id'];
        $hidden['orders'] = ['customer_id', 'courier_id', 'delivery_address', 'subtotal', 'shipping_fee', 'total_amount', 'items_count'];
        $hidden['order_items'] = ['unit_price'];
    }
    $params = RequestUtils::getParams($request);
    if ($id === null) {
        $size = max(1, min(50, (int) ($params['size'][0] ?? 50)));
        $params['size'] = [(string) $size];
        if (isset($params['page'][0])) {
            $page = explode(',', $params['page'][0], 2);
            $params['page'] = [
                max(1, min(100, (int) $page[0])) . ',' . max(1, min($size, (int) ($page[1] ?? $size))),
            ];
        }
        $request = RequestUtils::setParams($request, $params);
    }
    $config = new Config($settings + [
        'basePath' => $basePath,
        'controllers' => 'records',
        'customControllers' => DashboardRecordScopes::class,
        'tables' => implode(',', $tables),
        'middlewares' => 'joinLimits,authorization,pageLimits,json',
        'joinLimits.depth' => '2',
        'joinLimits.tables' => '4',
        'joinLimits.records' => '100',
        'pageLimits.records' => '50',
        'authorization.tableHandler' => static fn ($operation, $name) =>
            in_array($operation, ['list', 'read'], true) && in_array($name, $tables, true),
        'authorization.columnHandler' => static fn ($operation, $name, $column) =>
            !in_array($column, $hidden[$name] ?? [], true),
    ]);
    $api = new Api($config);
    ResponseUtils::output($api->handle($request->withAttribute('nova.dashboard_account', $account)));
}
