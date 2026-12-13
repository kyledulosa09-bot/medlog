<?php
declare(strict_types=1);

if (!defined('MEDLOG_ENTRY')) {
    http_response_code(404);
    exit;
}

// Replace PASTE_MYSQL_PASSWORD_HERE with the current MySQL password for this hosting account.
return [
    'host' => 'sql205.infinityfree.com',
    'port' => 3306,
    'database' => 'if0_43631264_Medlogcare',
    'user' => 'if0_43631264',
    'password' => 'PASTE_MYSQL_PASSWORD_HERE',
];
