<?php

declare(strict_types=1);

if (!function_exists('novaDatabaseSettings')) {
    http_response_code(404);
    exit;
}

return [
    'driver' => 'mysql',
    'address' => 'sql311.infinityfree.com',
    'port' => 3306,
    'username' => 'if0_43568399',
    'password' => 'olVmJRw63ly8',
    'database' => 'if0_43568399_nova_brands_market',
];
