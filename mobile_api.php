<?php

declare(strict_types=1);

use Tqdev\PhpCrudApi\RequestFactory;

require_once __DIR__ . '/api_common.php';

function mobileRegister(PDO $db, array $data): void
{
    $name = is_string($data['name'] ?? null) ? trim($data['name']) : '';
    $email = $data['email'] ?? $data['username'] ?? '';
    $email = is_string($email) ? trim($email) : '';
    $phone = is_string($data['phone'] ?? null) ? trim($data['phone']) : '';
    $password = $data['password'] ?? null;

    if ($name === '' || mb_strlen($name, 'UTF-8') > 100
        || strlen($email) > 100 || !filter_var($email, FILTER_VALIDATE_EMAIL)
        || !preg_match('/^\+?[0-9]{7,19}$/D', $phone)) {
        novaResponse(422, ['message' => 'A valid name, email and phone number are required.']);
        return;
    }
    if (!novaValidPassword($password)) {
        novaResponse(422, ['message' => 'Password must be between 12 and 72 bytes.']);
        return;
    }

    $db->beginTransaction();
    try {
        novaQuery(
            $db,
            "INSERT INTO users (name, email, phone, password, role, account_status)
             VALUES (?, ?, ?, ?, 'customer', 'active')",
            [$name, $email, $phone, password_hash($password, PASSWORD_DEFAULT)]
        );
        $id = $db->lastInsertId();
        novaQuery($db, 'INSERT INTO customers (user_id) VALUES (?)', [$id]);
        $customerId = $db->lastInsertId();
        $db->commit();
    } catch (Throwable $error) {
        $db->rollBack();
        if ($error instanceof PDOException && (int) ($error->errorInfo[1] ?? 0) === 1062) {
            novaResponse(409, ['message' => 'This email or phone number is already registered.']);
            return;
        }
        throw $error;
    }

    novaResponse(201, ['id' => $id, 'customer_id' => $customerId, 'name' => $name, 'email' => $email]);
}

function mobileAccount(PDO $db, string $column, string $value): ?array
{
    $condition = $column === 'email' ? 'u.email = ?' : 'u.id = ?';
    $sql = "SELECT u.id, c.id AS customer_id, u.name, u.email, u.phone, u.password
            FROM users AS u INNER JOIN customers AS c ON c.user_id = u.id
            WHERE $condition AND u.role = 'customer' AND u.account_status = 'active'";
    return novaQuery($db, $sql, [$value])->fetch() ?: null;
}

function mobileAuth(PDO $db, string $route, array $data, ?array $account): void
{
    if ($route === 'register') {
        mobileRegister($db, $data);
        return;
    }

    if ($route === 'login') {
        $email = $data['email'] ?? $data['username'] ?? '';
        $password = $data['password'] ?? null;
        $account = is_string($email) ? mobileAccount($db, 'email', trim($email)) : null;
        if (!$account || !is_string($password) || !password_verify($password, $account['password'])) {
            novaResponse(401, ['message' => 'Invalid email or password.']);
            return;
        }
        session_regenerate_id(true);
        $_SESSION['user_id'] = (string) $account['id'];
    } elseif (!$account) {
        novaResponse(401, ['message' => 'Authentication required.']);
        return;
    } elseif ($route === 'logout') {
        novaLogout();
        novaResponse(200, ['message' => 'Signed out.']);
        return;
    } elseif ($route === 'password' && !novaChangePassword($db, $account, $data)) {
        return;
    }

    unset($account['password']);
    novaResponse(200, $account);
}

function mobileApi(): void
{
    $request = RequestFactory::fromGlobals();
    [$basePath, $route] = novaRoute($request);
    $method = $request->getMethod();
    if (!novaCors($request, 'NOVA_ALLOWED_ORIGINS', 'GET, POST, PUT, DELETE, OPTIONS')) {
        return;
    }

    $authRoutes = ['register' => 'POST', 'login' => 'POST', 'me' => 'GET', 'logout' => 'POST', 'password' => 'POST'];
    if (isset($authRoutes[$route]) && $method !== $authRoutes[$route]) {
        header('Allow: ' . $authRoutes[$route]);
        novaResponse(405, ['message' => 'Method not allowed.']);
        return;
    }
    $data = [];
    if (in_array($method, ['POST', 'PUT'], true) && $route !== 'logout') {
        $body = novaJsonBody($request);
        if ($body === null) {
            return;
        }
        $data = (array) $body;
        $request = $request->withParsedBody($body);
    }

    $settings = novaDatabaseSettings();
    $db = novaDatabase($settings);
    novaStartSession(
        'NOVA_MOBILE',
        $basePath,
        $request->getUri()->getScheme() === 'https',
        (bool) getenv('NOVA_ALLOWED_ORIGINS'),
        $route === 'login'
    );
    $account = isset($_SESSION['user_id']) ? mobileAccount($db, 'id', $_SESSION['user_id']) : null;
    if (isset($authRoutes[$route])) {
        mobileAuth($db, $route, $data, $account);
        return;
    }
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_write_close();
    }

    mobileRecords($request, $basePath, $route, $db, $account, $data, $settings);
}

require_once __DIR__ . '/mobile_records.php';

try {
    mobileApi();
} catch (Throwable $error) {
    error_log($error::class . ' in the NŌVA mobile API');
    novaResponse(500, ['message' => 'Internal server error.']);
}
