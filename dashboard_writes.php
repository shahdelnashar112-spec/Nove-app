<?php

declare(strict_types=1);

use Psr\Http\Message\ServerRequestInterface;

function dashboardValidId(mixed $id): bool
{
    if (!is_string($id) && !is_int($id)) {
        return false;
    }
    $id = (string) $id;
    return preg_match('/^[1-9][0-9]{0,19}$/D', $id)
        && (strlen($id) < 20 || strcmp($id, '18446744073709551615') <= 0);
}

function dashboardWrite(
    ServerRequestInterface $request,
    PDO $db,
    array $account,
    string $table,
    ?string $id
): void {
    $method = $request->getMethod();
    $merchant = $account['role'] === 'merchant';
    if ($table === 'orders' && $method === 'PUT' && $id !== null && $merchant) {
        dashboardStartOrder($request, $db, $account, $id);
        return;
    }
    $create = $method === 'POST' && $id === null && $merchant && in_array($table, ['brands', 'products'], true);
    $accountFields = ['name' => 100, 'governorate' => 50, 'city' => 50, 'address' => 255];
    $brandFields = $accountFields + [
        'category_id' => 'id', 'description' => 'text', 'country_of_origin' => 50, 'phone' => 20,
        'email' => 100, 'logo' => 255, 'facebook_url' => 255, 'instagram_url' => 255,
    ];
    $productFields = [
        'name' => 100, 'description' => 500, 'sku' => 30, 'category_id' => 'id',
        'price' => 'price', 'price_before_discount' => 'price', 'discount_percentage' => 'percent',
        'min_order_quantity' => 'positive_quantity', 'low_stock_threshold' => 'quantity',
        'images' => 'list', 'sizes' => 'list', 'colors' => 'list', 'is_customizable' => 'bool',
        'prep_time' => 20, 'status' => 'product_status',
    ];
    $fields = match ($table) {
        'users' => $accountFields,
        'brands' => $merchant ? $brandFields : [],
        'products' => $merchant ? $productFields : ['stock_quantity' => 'quantity', 'low_stock_threshold' => 'quantity'],
        'app_notifications' => ['is_read' => 'bool'],
        default => [],
    };
    if (!$create && ($method !== 'PUT' || $id === null || !$fields)) {
        novaResponse(403, ['message' => 'This operation is not available.']);
        return;
    }
    $body = novaJsonBody($request);
    if ($body === null) {
        return;
    }
    $values = (array) $body;
    $required = $create ? ($table === 'brands' ? ['name'] : ['brand_id', 'name', 'sku', 'price']) : [];
    if ($create && $table === 'products') {
        $fields['brand_id'] = 'id';
    }
    if (!$values || array_diff(array_keys($values), array_keys($fields)) || array_diff($required, array_keys($values))) {
        novaResponse(422, ['message' => 'Invalid fields for this operation.']);
        return;
    }
    $nonNullable = [
        'name', 'country_of_origin', 'brand_id', 'sku', 'price', 'discount_percentage', 'stock_quantity',
        'min_order_quantity', 'low_stock_threshold', 'is_customizable', 'status', 'is_read',
    ];
    foreach ($values as $column => $value) {
        if (($value === null && in_array($column, $nonNullable, true))
            || ($value !== null && !dashboardValidValue($fields[$column], $column, $value))) {
            novaResponse(422, ['message' => 'Invalid value for ' . $column . '.']);
            return;
        }
        if (is_bool($value)) {
            $values[$column] = (int) $value;
        } elseif (is_array($value)) {
            $values[$column] = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        }
    }

    try {
        if ($create) {
            dashboardCreate($db, $account, $table, $values);
            return;
        }
        dashboardUpdate($db, $account, $table, $id, $values);
    } catch (PDOException $error) {
        $code = (int) ($error->errorInfo[1] ?? 0);
        if ($code === 1062 || $code === 1452) {
            novaResponse($code === 1062 ? 409 : 422, [
                'message' => $code === 1062 ? 'A record with that unique value already exists.' : 'Invalid related record.',
            ]);
            return;
        }
        throw $error;
    }
}

function dashboardStartOrder(ServerRequestInterface $request, PDO $db, array $account, string $id): void
{
    $body = novaJsonBody($request);
    if ($body === null) {
        return;
    }
    if ((array) $body !== ['status' => 'preparing']) {
        novaResponse(422, ['message' => 'يمكن بدء تجهيز الطلب الجديد.']);
        return;
    }

    $owner = $account['merchant_id'];
    $updated = novaQuery($db, "UPDATE orders SET status = 'preparing', prep_started_at = CURRENT_TIMESTAMP
        WHERE id = ? AND merchant_id = ? AND status = 'new'", [$id, $owner]);
    if ($updated->rowCount() === 1) {
        novaResponse(200, 1);
        return;
    }
    $status = novaQuery($db, 'SELECT status FROM orders WHERE id = ? AND merchant_id = ?', [$id, $owner])->fetchColumn();
    if ($status === 'preparing') {
        novaResponse(200, 0);
        return;
    }
    novaResponse($status === false ? 404 : 409, ['message' => $status === false ? 'الطلب غير متاح.' : 'تغيّرت حالة الطلب. حدّث التفاصيل.']);
}

function dashboardOrderNotes(ServerRequestInterface $request, PDO $db, array $account, string $id): void
{
    if ($account['role'] !== 'merchant') {
        novaResponse(403, ['message' => 'ملاحظات التاجر متاحة لصاحب الطلب.']);
        return;
    }
    $owner = $account['merchant_id'];
    $order = novaQuery($db, 'SELECT id FROM orders WHERE id = ? AND merchant_id = ?', [$id, $owner]);
    if ($order->fetchColumn() === false) {
        novaResponse(404, ['message' => 'الطلب غير متاح.']);
        return;
    }
    if ($request->getMethod() === 'GET') {
        $notes = novaQuery($db, 'SELECT n.id, n.body AS text, n.created_at, u.name AS author
            FROM dashboard_order_notes AS n JOIN orders AS o ON o.id = n.order_id
            JOIN users AS u ON u.id = n.author_id
            WHERE o.id = ? AND o.merchant_id = ? ORDER BY n.id DESC', [$id, $owner]);
        novaResponse(200, ['records' => $notes->fetchAll()]);
        return;
    }
    if ($request->getMethod() !== 'POST') {
        header('Allow: GET, POST');
        novaResponse(405, ['message' => 'Method not allowed.']);
        return;
    }
    $body = novaJsonBody($request);
    if ($body === null) {
        return;
    }
    $text = is_string($body->text ?? null) ? trim($body->text) : '';
    if (count((array) $body) !== 1 || $text === '' || mb_strlen($text, 'UTF-8') > 300) {
        novaResponse(422, ['message' => 'اكتب ملاحظة من حرف واحد إلى 300 حرف.']);
        return;
    }
    $insert = novaQuery($db, 'INSERT INTO dashboard_order_notes (order_id, author_id, body)
        SELECT id, ?, ? FROM orders WHERE id = ? AND merchant_id = ?', [$account['id'], $text, $id, $owner]);
    if ($insert->rowCount() !== 1) {
        novaResponse(404, ['message' => 'الطلب غير متاح.']);
        return;
    }
    $note = novaQuery($db, 'SELECT id, body AS text, created_at FROM dashboard_order_notes WHERE id = ?', [$db->lastInsertId()])->fetch();
    novaResponse(201, $note + ['author' => $account['name']]);
}

function dashboardValidValue(string|int $type, string $column, mixed $value): bool
{
    if (is_int($type)) {
        return is_string($value) && mb_strlen($value, 'UTF-8') <= $type
            && (!in_array($column, ['name', 'sku', 'country_of_origin'], true) || trim($value) !== '');
    }
    return match ($type) {
        'id' => dashboardValidId($value),
        'text' => is_string($value) && strlen($value) <= 65535,
        'bool' => is_bool($value),
        'quantity', 'positive_quantity' => is_int($value) && $value >= ($type === 'quantity' ? 0 : 1)
            && $value <= 2147483647,
        'price', 'percent' => (is_int($value) || is_float($value) || is_string($value))
            && preg_match('/^[0-9]{1,8}(?:\.[0-9]{1,2})?$/D', (string) $value)
            && ($type === 'price' || (float) $value <= 100),
        'list' => is_array($value) && array_is_list($value)
            && count(array_filter($value, 'is_string')) === count($value),
        'product_status' => in_array($value, ['active', 'inactive', 'out_of_stock'], true),
    };
}

function dashboardCreate(PDO $db, array $account, string $table, array $values): void
{
    $owner = $account['merchant_id'];
    if ($table === 'brands') {
        $values['merchant_id'] = $owner;
        $columns = implode(', ', array_keys($values));
        $params = implode(', ', array_fill(0, count($values), '?'));
        novaQuery($db, "INSERT INTO brands ($columns) VALUES ($params)", array_values($values));
    } else {
        $brandId = $values['brand_id'];
        unset($values['brand_id']);
        $columns = implode(', ', array_keys($values));
        $params = implode(', ', array_fill(0, count($values), '?'));
        $insert = novaQuery($db, "INSERT INTO products (brand_id, $columns)
            SELECT b.id, $params FROM brands AS b
            WHERE b.id = CAST(? AS UNSIGNED) AND b.merchant_id = CAST(? AS UNSIGNED)",
            [...array_values($values), $brandId, $owner]);
        if ($insert->rowCount() !== 1) {
            novaResponse(404, ['message' => 'Brand not found.']);
            return;
        }
    }
    novaResponse(200, (int) $db->lastInsertId());
}

function dashboardUpdate(PDO $db, array $account, string $table, string $id, array $values): void
{
    $merchant = $account['role'] === 'merchant';
    [$from, $condition, $owner] = match ($table) {
        'users' => ['users AS t', 't.id', $account['id']],
        'app_notifications' => ['app_notifications AS t', 't.user_id', $account['id']],
        'brands' => ['brands AS t', 't.merchant_id', $account['merchant_id']],
        'products' => $merchant
            ? ['products AS t JOIN brands AS b ON b.id = t.brand_id', 'b.merchant_id', $account['merchant_id']]
            : ['products AS t JOIN warehouses AS w ON w.id = t.warehouse_id', 'w.manager_id', $account['warehouse_manager_id']],
    };
    $assignments = implode(', ', array_map(static fn ($column) => "t.$column = ?", array_keys($values)));
    $result = novaQuery($db, "UPDATE $from SET $assignments
        WHERE t.id = CAST(? AS UNSIGNED) AND $condition = CAST(? AS UNSIGNED)",
        [...array_values($values), $id, $owner]);
    novaResponse(200, $result->rowCount());
}
