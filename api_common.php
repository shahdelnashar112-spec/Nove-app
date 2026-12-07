<?php

declare(strict_types=1);

use Psr\Http\Message\ServerRequestInterface;
use Tqdev\PhpCrudApi\Config\Config;
use Tqdev\PhpCrudApi\ResponseFactory;
use Tqdev\PhpCrudApi\ResponseUtils;

require_once __DIR__ . '/api.php';

function novaResponse(int $status, array|int $data): void
{
    ResponseUtils::output(ResponseFactory::fromObject($status, $data, JSON_UNESCAPED_UNICODE));
}

function novaQuery(PDO $db, string $sql, array $params = []): PDOStatement
{
    $statement = $db->prepare($sql);
    $statement->execute($params);
    return $statement;
}

function novaDatabaseSettings(): array
{
    if (getenv('NOVA_USE_LOCAL_DATABASE') === '0') {
        return require __DIR__ . '/nova_database.private.php';
    }

    return [
        'driver' => 'mysql', 'address' => '127.0.0.1', 'port' => 3306,
        'username' => 'root', 'password' => '', 'database' => 'nova_brands_market',
    ];
}

function novaDatabase(array $settings): PDO
{
    $config = new Config($settings);
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $config->getAddress(),
        $config->getPort(),
        $config->getDatabase()
    );
    return new PDO($dsn, $config->getUsername(), $config->getPassword(), [
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function novaRoute(ServerRequestInterface $request): array
{
    $script = $request->getServerParams()['SCRIPT_NAME'];
    $path = $request->getUri()->getPath();
    $basePath = str_starts_with($path, $script) ? $script : $request->getUri()->withPath($script)->getPath();
    return [$basePath, trim(substr($path, strlen($basePath)), '/')];
}

function novaCors(ServerRequestInterface $request, string $originVariable, string $methods): bool
{
    $origin = $request->getHeaderLine('Origin');
    $sameOrigin = $request->getUri()->getScheme() . '://' . $request->getUri()->getAuthority();
    $allowedOrigins = array_map('trim', explode(',', getenv($originVariable) ?: ''));

    header('Cache-Control: no-store');
    header('Vary: Origin');
    if ($origin !== '') {
        if ($origin === 'null' || ($origin !== $sameOrigin && !in_array($origin, $allowedOrigins, true))) {
            novaResponse(403, ['message' => 'Origin is not allowed.']);
            return false;
        }
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
    }
    if ($request->getMethod() === 'OPTIONS') {
        header('Access-Control-Allow-Methods: ' . $methods);
        header('Access-Control-Allow-Headers: Content-Type');
        http_response_code(204);
        return false;
    }
    return true;
}

function novaJsonBody(ServerRequestInterface $request): ?stdClass
{
    $contentType = strtolower(trim(explode(';', $request->getHeaderLine('Content-Type'), 2)[0]));
    if ($contentType !== 'application/json') {
        novaResponse(415, ['message' => 'Content-Type must be application/json.']);
        return null;
    }
    $body = json_decode((string) $request->getBody());
    if (!$body instanceof stdClass) {
        novaResponse(422, ['message' => 'A JSON object is required.']);
        return null;
    }
    return $body;
}

function novaStartSession(string $name, string $basePath, bool $secure, bool $crossSite, bool $login): void
{
    session_name($name);
    if ($login || isset($_COOKIE[$name])) {
        session_start([
            'use_strict_mode' => true,
            'use_only_cookies' => true,
            'cookie_httponly' => true,
            'cookie_secure' => $secure,
            'cookie_samesite' => $secure && $crossSite ? 'None' : 'Lax',
            'cookie_path' => $basePath,
        ]);
    }
}

function novaLogout(): void
{
    $_SESSION = [];
    session_destroy();
    $cookie = session_get_cookie_params();
    unset($cookie['lifetime']);
    setcookie(session_name(), '', ['expires' => 1] + $cookie);
}

function novaValidPassword(mixed $password): bool
{
    return is_string($password) && strlen($password) >= 12 && strlen($password) <= 72
        && !str_contains($password, "\0");
}

function novaChangePassword(PDO $db, array $account, array $data): bool
{
    $password = $data['password'] ?? null;
    $newPassword = $data['newPassword'] ?? null;
    if (!is_string($password) || !password_verify($password, $account['password'])) {
        novaResponse(401, ['message' => 'Invalid current password.']);
        return false;
    }
    if (!novaValidPassword($newPassword)) {
        novaResponse(422, ['message' => 'New password must be between 12 and 72 bytes.']);
        return false;
    }
    $updated = novaQuery(
        $db,
        'UPDATE users SET password = ? WHERE id = ? AND password = ?',
        [password_hash($newPassword, PASSWORD_DEFAULT), $account['id'], $account['password']]
    );
    if ($updated->rowCount() !== 1) {
        novaResponse(409, ['message' => 'The password was changed by another request.']);
        return false;
    }
    session_regenerate_id(true);
    return true;
}
