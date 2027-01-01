<?php

/*
| Cross-Origin Resource Sharing (CORS): which other websites may call this API from a browser.
|
| Laravel's default allows every website ("*"). Here only the addresses in CORS_ALLOWED_ORIGINS may,
| e.g. CORS_ALLOWED_ORIGINS=https://levelxesports.in,https://www.levelxesports.in
|
| In development the React site reaches the API through Vite's /api proxy (same address), and in
| production it is usually served from the same domain, so CORS only matters when the API lives on
| a different address (VITE_API_URL). The local Vite addresses are allowed by default.
*/

$origins = array_values(array_filter(array_map('trim', explode(',', (string) env(
    'CORS_ALLOWED_ORIGINS',
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000',
)))));

return [

    'paths' => ['api/*'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => $origins,

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Accept', 'Authorization', 'Content-Type', 'X-Requested-With'],

    'exposed_headers' => [],

    'max_age' => 3600,

    // Sign-in uses a bearer token, not cookies, so browsers never send credentials cross-site.
    'supports_credentials' => false,

];
