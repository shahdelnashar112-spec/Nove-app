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
use Tqdev\PhpCrudApi\Record\Condition\RelatedCondition;
use Tqdev\PhpCrudApi\RequestUtils;
use Tqdev\PhpCrudApi\ResponseUtils;

// The library supplies table metadata through its custom controller hook.
final class MobileRecordScopes extends Middleware
{
    public function __construct(
        Router $router,
        Responder $responder,
        GenericDB $db,
        private ReflectionService $reflection
    ) {
        $router->load($this);
    }

    public function process(ServerRequestInterface $request, RequestHandlerInterface $next): ResponseInterface
    {
        foreach (RequestUtils::getTableNames($request, $this->reflection) as $name) {
            if (!$this->reflection->hasTable($name)) {
                continue;
            }
            $customerId = $request->getAttribute('nova.customer_id');
            $condition = match ($name) {
                'products' => $this->visibleProduct(),
                'product_reviews' => $this->belongsTo('product_reviews', 'product_id', 'products', $this->visibleProduct()),
                'order_items', 'payments' => $this->belongsTo(
                    $name,
                    'order_id',
                    'orders',
                    $this->equals('orders', 'customer_id', $customerId)
                ),
                'couriers' => RelatedCondition::hasMany(
                    $this->reflection->getTable('couriers')->getPk(),
                    $this->reflection->getTable('orders'),
                    $this->reflection->getTable('orders')->getColumn('courier_id'),
                    $this->equals('orders', 'customer_id', $customerId)
                ),
                default => null,
            };
            if ($condition !== null) {
                VariableStore::set("multiTenancy.conditions.$name", $condition);
            }
        }
        return $next->handle($request);
    }

    private function equals(string $table, string $column, string $value): ColumnCondition
    {
        return new ColumnCondition($this->reflection->getTable($table)->getColumn($column), 'eq', $value);
    }

    private function belongsTo(string $table, string $column, string $parent, Condition $condition): RelatedCondition
    {
        $related = $this->reflection->getTable($parent);
        return RelatedCondition::belongsTo(
            $this->reflection->getTable($table)->getColumn($column),
            $related,
            $related->getPk(),
            $condition
        );
    }

    private function visibleProduct(): Condition
    {
        return $this->belongsTo('products', 'brand_id', 'brands', $this->equals('brands', 'status', 'approved'))
            ->_and($this->equals('products', 'status', 'inactive')->_not());
    }
}

function mobileRecords(
    ServerRequestInterface $request,
    string $basePath,
    string $route,
    PDO $db,
    ?array $account,
    array $data,
    array $connection
): void {
    $public = ['categories', 'brands', 'products', 'product_reviews'];
    $owners = [
        'users' => 'id',
        'customers' => 'user_id',
        'favorites' => 'customer_id',
        'search_histories' => 'user_id',
        'cart_items' => 'customer_id',
        'orders' => 'customer_id',
        'app_notifications' => 'user_id',
        'courier_visits' => 'customer_id',
    ];
    $private = [...array_keys($owners), 'order_items', 'payments', 'couriers'];
    $writes = [
        'users' => ['update' => ['name', 'governorate', 'city', 'address']],
        'favorites' => ['create' => ['product_id'], 'delete' => []],
        'cart_items' => [
            'create' => ['product_id', 'quantity', 'selected_size', 'selected_color'],
            'update' => ['quantity', 'selected_size', 'selected_color'],
            'delete' => [],
        ],
        'search_histories' => ['create' => ['query'], 'delete' => []],
        'app_notifications' => ['update' => ['is_read']],
    ];
    $hidden = [
        'users' => ['password', 'remember_token'],
        'brands' => ['merchant_id'],
        'products' => ['warehouse_id'],
        'product_reviews' => ['customer_id', 'order_id'],
        'payments' => ['transaction_reference', 'notes'],
        'couriers' => ['user_id', 'hire_date', 'visits_count', 'violations_count', 'last_visit_date',
            'last_visit_time', 'mission_status', 'manager_notes'],
        'courier_visits' => ['notes'],
    ];
    $method = $request->getMethod();
    if (!preg_match('#^records/([a-z_]+)(?:/([1-9][0-9]{0,19}))?$#D', $route, $match)
        || !in_array($match[1], [...$public, ...$private], true)) {
        novaResponse(404, ['message' => 'Route not found.']);
        return;
    }
    $table = $match[1];
    $hasId = isset($match[2]);
    $operation = match ($method) {
        'GET' => $hasId ? 'read' : 'list',
        'POST' => $hasId ? '' : 'create',
        'PUT' => $hasId ? 'update' : '',
        'DELETE' => $hasId ? 'delete' : '',
        default => '',
    };
    $reading = in_array($operation, ['list', 'read'], true);
    if (in_array($table, $private, true) && !$account) {
        novaResponse(401, ['message' => 'Authentication required.']);
        return;
    }
    if (!$reading && !isset($writes[$table][$operation])) {
        novaResponse(403, ['message' => 'This operation is not available.']);
        return;
    }
    if (!$reading && $operation !== 'delete' && !mobileValidWrite($db, $data, $writes[$table][$operation], $operation)) {
        novaResponse(422, ['message' => 'Invalid fields for this operation.']);
        return;
    }

    $params = RequestUtils::getParams($request);
    if ($operation === 'list') {
        $size = max(1, min(20, (int) ($params['size'][0] ?? 20)));
        $params['size'] = [(string) $size];
        if (isset($params['page'][0])) {
            $page = explode(',', $params['page'][0], 2);
            $params['page'] = [max(1, min(100, (int) $page[0])) . ',' . max(1, min($size, (int) ($page[1] ?? $size)))];
        }
        $request = RequestUtils::setParams($request, $params);
    }

    $config = new Config($connection + [
        'basePath' => $basePath,
        'controllers' => 'records',
        'customControllers' => MobileRecordScopes::class,
        'tables' => implode(',', [...$public, ...$private]),
        'middlewares' => 'joinLimits,authorization,multiTenancy,pageLimits,json',
        'joinLimits.depth' => '2',
        'joinLimits.tables' => '4',
        'joinLimits.records' => '100',
        'pageLimits.records' => '20',
        'authorization.tableHandler' => static function ($operation, $name) use ($public, $private, $writes, $account, $table) {
            if (in_array($operation, ['list', 'read'], true)) {
                return in_array($name, $public, true) || ($account && in_array($name, $private, true));
            }
            return $name === $table && isset($writes[$name][$operation]);
        },
        'authorization.columnHandler' => static function ($operation, $name, $column) use ($hidden, $writes, $owners) {
            // Keep primary and owner keys available for the library's scoped queries.
            if (in_array($operation, ['create', 'update'], true)) {
                return $column === 'id' || $column === ($owners[$name] ?? null)
                    || in_array($column, $writes[$name][$operation], true);
            }
            return !in_array($column, $hidden[$name] ?? [], true);
        },
        'authorization.recordHandler' => static fn ($operation, $name) =>
            $name === 'brands' ? 'filter=status,eq,approved' : '',
        'multiTenancy.handler' => static function ($operation, $name) use ($owners, $account) {
            if (!isset($owners[$name]) || !$account) {
                return [];
            }
            $owner = $owners[$name];
            return [$owner => $account[$owner === 'customer_id' ? 'customer_id' : 'id']];
        },
    ]);
    $api = new Api($config);
    ResponseUtils::output($api->handle($request->withAttribute('nova.customer_id', (string) ($account['customer_id'] ?? ''))));
}

function mobileValidWrite(PDO $db, array $data, array $fields, string $operation): bool
{
    if (!$data || array_diff(array_keys($data), $fields)) {
        return false;
    }
    if ($operation === 'create' && in_array('product_id', $fields, true)) {
        $id = $data['product_id'] ?? null;
        if ((!is_int($id) && !is_string($id)) || !preg_match('/^[1-9][0-9]{0,19}$/D', (string) $id)
            || !novaQuery($db, "SELECT p.id FROM products AS p INNER JOIN brands AS b ON b.id = p.brand_id
                WHERE p.id = ? AND p.status <> 'inactive' AND b.status = 'approved'", [$id])->fetchColumn()) {
            return false;
        }
    }
    foreach ($data as $field => $value) {
        $valid = match ($field) {
            'product_id' => true,
            'quantity' => is_int($value) && $value > 0 && $value <= 4294967295,
            'is_read' => is_bool($value),
            'name', 'query' => is_string($value) && trim($value) !== ''
                && mb_strlen($value, 'UTF-8') <= ($field === 'name' ? 100 : 150),
            default => $value === null || (is_string($value)
                && mb_strlen($value, 'UTF-8') <= ($field === 'address' ? 255 : 50)),
        };
        if (!$valid) {
            return false;
        }
    }
    return true;
}
