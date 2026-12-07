<?php

declare(strict_types=1);

use Tqdev\PhpCrudApi\RequestFactory;

require_once __DIR__ . '/api_common.php';
require_once __DIR__ . '/dashboard_records.php';

function dashboardAccount(PDO $db, string $field, string $value, bool $includeInactive = false): ?array
{
    $match = $field === 'email' ? 'u.email' : 'u.id';
    $active = $includeInactive ? '' : "AND u.account_status = 'active'";
    return novaQuery($db, "SELECT u.id, u.name, u.email, u.phone, u.password, u.role, u.account_status,
            m.id AS merchant_id, m.registration_code, wm.id AS warehouse_manager_id
        FROM users AS u
        LEFT JOIN merchants AS m ON m.user_id = u.id AND u.role = 'merchant'
        LEFT JOIN warehouse_managers AS wm ON wm.user_id = u.id AND u.role = 'warehouse_manager'
        WHERE $match = ? $active
          AND (m.id IS NOT NULL OR wm.id IS NOT NULL)", [$value])->fetch() ?: null;
}

function dashboardRegistrationBrand(PDO $db, mixed $input): array
{
    if (!$input instanceof stdClass) {
        throw new InvalidArgumentException('أدخل بيانات العلامة التجارية.');
    }
    $fields = [
        'name' => 100, 'category_id' => 20, 'description' => 300, 'phone' => 20, 'email' => 100,
        'governorate' => 50, 'city' => 50, 'address' => 255, 'facebook_url' => 255, 'instagram_url' => 255,
    ];
    if (array_diff(array_keys((array) $input), [...array_keys($fields), 'logo'])) {
        throw new InvalidArgumentException('تتضمن بيانات العلامة حقولاً غير معروفة.');
    }
    $brand = [];
    foreach ($fields as $key => $limit) {
        $value = $input->{$key} ?? '';
        if ((!is_string($value) && !($key === 'category_id' && is_int($value)))
            || mb_strlen((string) $value, 'UTF-8') > $limit) {
            throw new InvalidArgumentException('تحقق من طول حقول بيانات العلامة.');
        }
        $brand[$key] = trim((string) $value);
        if ($brand[$key] === '' && !str_ends_with($key, '_url')) {
            throw new InvalidArgumentException('أكمل بيانات العلامة التجارية المطلوبة.');
        }
    }
    if (!filter_var($brand['email'], FILTER_VALIDATE_EMAIL) || !preg_match('/^\+?[0-9]{7,19}$/D', $brand['phone'])) {
        throw new InvalidArgumentException('أدخل بريداً إلكترونياً ورقم هاتف صحيحين للعلامة.');
    }
    if (!dashboardValidId($brand['category_id']) || !novaQuery($db, 'SELECT id FROM categories WHERE id = ?', [$brand['category_id']])->fetchColumn()) {
        throw new InvalidArgumentException('اختر تصنيفاً متاحاً للعلامة.');
    }
    foreach (['facebook_url' => 'facebook.com', 'instagram_url' => 'instagram.com'] as $key => $domain) {
        $url = $brand[$key];
        if ($url !== '') {
            $host = strtolower((string) parse_url($url, PHP_URL_HOST));
            if (!filter_var($url, FILTER_VALIDATE_URL) || strtolower((string) parse_url($url, PHP_URL_SCHEME)) !== 'https'
                || ($host !== $domain && !str_ends_with($host, '.' . $domain))) {
                throw new InvalidArgumentException('أدخل رابط HTTPS صحيحاً لحساب التواصل الاجتماعي.');
            }
        }
        $brand[$key] = $url ?: null;
    }
    return $brand;
}

function dashboardRegistrationLogo(mixed $logo): ?array
{
    if ($logo === null) {
        return null;
    }
    if (!is_string($logo) || strlen($logo) > 2796250 || !preg_match('#^data:image/(png|jpeg);base64,([^,]+)$#D', $logo, $parts)) {
        throw new InvalidArgumentException('اختر شعار PNG أو JPG بحجم أقصاه 2 ميجابايت.');
    }
    $bytes = base64_decode($parts[2], true);
    $size = $bytes === false ? false : @getimagesizefromstring($bytes);
    if ($size === false || strlen($bytes) > 2097152 || $size['mime'] !== 'image/' . $parts[1]
        || $size[0] > 4096 || $size[1] > 4096) {
        throw new InvalidArgumentException('ملف الشعار غير صالح أو أبعاده أكبر من 4096 × 4096.');
    }
    return [$bytes, $parts[1] === 'jpeg' ? 'jpg' : 'png'];
}

function dashboardRegister(PDO $db, array $data, string $basePath): void
{
    $name = is_string($data['name'] ?? null) ? trim($data['name']) : '';
    $email = $data['email'] ?? $data['username'] ?? null;
    $email = is_string($email) ? trim($email) : '';
    $phone = is_string($data['phone'] ?? null) ? trim($data['phone']) : '';
    $password = $data['password'] ?? null;

    if ($name === '' || mb_strlen($name, 'UTF-8') > 100 || strlen($email) > 100
        || !filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^\+?[0-9]{7,19}$/D', $phone)
        || !novaValidPassword($password)) {
        novaResponse(422, ['message' => 'أدخل اسماً وبريداً ورقم هاتف صحيحين، وكلمة مرور من 12 إلى 72 بايت.']);
        return;
    }
    if (array_diff(array_keys($data), ['name', 'email', 'username', 'phone', 'password', 'brand'])) {
        novaResponse(422, ['message' => 'تتضمن بيانات التسجيل حقولاً غير معروفة.']);
        return;
    }

    $brand = null;
    $logo = null;
    if (array_key_exists('brand', $data)) {
        try {
            if (!preg_match('/[a-z]/', $password) || !preg_match('/[A-Z]/', $password) || !preg_match('/[0-9]/', $password)) {
                throw new InvalidArgumentException('أضف حرفاً إنجليزياً كبيراً وصغيراً ورقماً إلى كلمة المرور.');
            }
            $brand = dashboardRegistrationBrand($db, $data['brand']);
            $logo = dashboardRegistrationLogo($data['brand']->logo ?? null);
        } catch (InvalidArgumentException $error) {
            novaResponse(422, ['message' => $error->getMessage()]);
            return;
        }
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $logoFile = null;
    $db->beginTransaction();
    try {
        novaQuery($db, "INSERT INTO users (name, email, phone, password, role, account_status)
            VALUES (?, ?, ?, ?, 'merchant', 'pending')", [$name, $email, $phone, $hash]);
        $userId = $db->lastInsertId();
        novaQuery($db, 'INSERT INTO merchants (user_id) VALUES (?)', [$userId]);
        $merchantId = $db->lastInsertId();
        $reference = 'BR-' . gmdate('Y') . '-' . str_pad($merchantId, 6, '0', STR_PAD_LEFT);
        novaQuery($db, 'UPDATE merchants SET registration_code = ? WHERE id = ?', [$reference, $merchantId]);
        $brandId = null;
        if ($brand !== null) {
            $logoPath = null;
            if ($logo !== null) {
                [$bytes, $extension] = $logo;
                $directory = __DIR__ . '/uploads/brand-logos';
                if (!is_dir($directory) && !@mkdir($directory, 0755, true) && !is_dir($directory)) {
                    throw new RuntimeException('Could not create brand logo directory.');
                }
                $filename = bin2hex(random_bytes(16)) . '.' . $extension;
                $logoFile = $directory . '/' . $filename;
                if (file_put_contents($logoFile, $bytes, LOCK_EX) !== strlen($bytes)) {
                    throw new RuntimeException('Could not save brand logo.');
                }
                $logoPath = rtrim(dirname($basePath), '/\\') . '/uploads/brand-logos/' . $filename;
            }
            novaQuery($db, "INSERT INTO brands (merchant_id, category_id, name, description, phone, email, logo,
                governorate, city, address, facebook_url, instagram_url, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')", [
                $merchantId, $brand['category_id'], $brand['name'], $brand['description'], $brand['phone'],
                $brand['email'], $logoPath, $brand['governorate'], $brand['city'], $brand['address'],
                $brand['facebook_url'], $brand['instagram_url'],
            ]);
            $brandId = $db->lastInsertId();
        }
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        if ($logoFile !== null && is_file($logoFile)) {
            unlink($logoFile);
        }
        if ($error instanceof PDOException && (int) ($error->errorInfo[1] ?? 0) === 1062) {
            novaResponse(409, ['message' => 'البريد الإلكتروني أو رقم الهاتف مسجّل بالفعل.']);
            return;
        }
        throw $error;
    }
    novaResponse(201, ['id' => $userId, 'merchant_id' => $merchantId, 'brand_id' => $brandId,
        'registration_code' => $reference, 'account_status' => 'pending', 'submitted_at' => gmdate(DATE_ATOM)]);
}

function dashboardApi(): void
{
    $request = RequestFactory::fromGlobals();
    [$basePath, $route] = novaRoute($request);
    $method = $request->getMethod();
    $originVariable = 'NOVA_DASHBOARD_ALLOWED_ORIGINS';
    if (!novaCors($request, $originVariable, 'GET, POST, PUT, OPTIONS')) {
        return;
    }
    $authRoutes = ['register' => 'POST', 'registration-categories' => 'GET', 'login' => 'POST',
        'me' => 'GET', 'logout' => 'POST', 'password' => 'POST'];
    if (isset($authRoutes[$route]) && $method !== $authRoutes[$route]) {
        header('Allow: ' . $authRoutes[$route]);
        novaResponse(405, ['message' => 'Method not allowed.']);
        return;
    }

    $settings = novaDatabaseSettings();
    $db = novaDatabase($settings);
    if ($route === 'registration-categories') {
        novaResponse(200, ['records' => $db->query('SELECT id, name FROM categories ORDER BY name, id')->fetchAll()]);
        return;
    }
    if ($route === 'register' || $route === 'login') {
        if ($route === 'register' && (int) $request->getHeaderLine('Content-Length') > 2850000) {
            novaResponse(413, ['message' => 'حجم طلب التسجيل أكبر من الحد المسموح.']);
            return;
        }
        $body = novaJsonBody($request);
        if ($body === null) {
            return;
        }
        if ($route === 'register') {
            dashboardRegister($db, (array) $body, $basePath);
            return;
        }
        $email = $body->email ?? $body->username ?? null;
        $password = $body->password ?? null;
        $account = is_string($email) ? dashboardAccount($db, 'email', trim($email), true) : null;
        if (!$account || !is_string($password) || !password_verify($password, $account['password'])) {
            novaResponse(401, ['message' => 'Invalid email or password.']);
            return;
        }
        if ($account['account_status'] === 'pending') {
            novaResponse(403, ['code' => 'account_pending', 'message' => 'الحساب قيد المراجعة.',
                'registration_code' => $account['registration_code']]);
            return;
        }
        if ($account['account_status'] !== 'active') {
            novaResponse(403, ['message' => 'هذا الحساب غير متاح حالياً. تواصل مع مسؤول المنصة.']);
            return;
        }
    }

    novaStartSession(
        'NOVA_DASHBOARD',
        $basePath,
        $request->getUri()->getScheme() === 'https',
        (bool) getenv($originVariable),
        $route === 'login'
    );
    if ($route === 'login') {
        if (!session_regenerate_id(true)) {
            throw new RuntimeException('Unable to start dashboard session.');
        }
        $_SESSION['nova_dashboard_user_id'] = (string) $account['id'];
    } else {
        $id = $_SESSION['nova_dashboard_user_id'] ?? null;
        $account = is_string($id) ? dashboardAccount($db, 'id', $id) : null;
    }
    if (!$account) {
        novaResponse(401, ['message' => 'Authentication required.']);
        return;
    }
    if ($route === 'logout') {
        novaLogout();
        novaResponse(200, ['message' => 'Signed out.']);
        return;
    }
    if ($route === 'password') {
        $body = novaJsonBody($request);
        if ($body === null || !novaChangePassword($db, $account, (array) $body)) {
            return;
        }
    }
    unset($account['password']);
    session_write_close();
    if (isset($authRoutes[$route])) {
        novaResponse(200, $account);
        return;
    }

    if (preg_match('#^orders/([1-9][0-9]{0,19})/notes$#D', $route, $match) && dashboardValidId($match[1])) {
        dashboardOrderNotes($request, $db, $account, $match[1]);
        return;
    }
    dashboardRecords($request, $basePath, $route, $db, $account, $settings);
}

try {
    dashboardApi();
} catch (Throwable $error) {
    error_log($error::class . ' in the NŌVA dashboard API');
    novaResponse(500, ['message' => 'Internal server error.']);
}
