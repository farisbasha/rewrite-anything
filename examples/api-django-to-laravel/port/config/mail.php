<?php

// Django's SMTP backend as the fixture configures it: EMAIL_HOST and EMAIL_PORT from MAIL_HOST and MAIL_PORT, no TLS and
// no login, DEFAULT_FROM_EMAIL from MAIL_FROM ("Name <address>") (effects.*).
$from = env('MAIL_FROM', 'Conduit <conduit@example.test>');
$name = null;
$address = trim($from);
if (preg_match('/^\s*(.*?)\s*<([^>]+)>\s*$/', $from, $m)) {
    $name = trim($m[1], " \t\"") ?: null;
    $address = $m[2];
}

return [
    'default' => 'smtp',
    'mailers' => [
        'smtp' => [
            'transport' => 'smtp',
            'scheme' => 'smtp',
            'host' => env('MAIL_HOST', '127.0.0.1'),
            'port' => (int) env('MAIL_PORT', 25),
            'username' => null,
            'password' => null,
            'timeout' => 10,
            'local_domain' => null,
            'auto_tls' => false,
        ],
    ],
    'from' => ['address' => $address, 'name' => $name],
];
