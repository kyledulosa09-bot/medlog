<?php
declare(strict_types=1);

if (!defined('MEDLOG_ENTRY')) {
    http_response_code(404);
    exit;
}

ini_set('display_errors', '0');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');

const LOCAL_PREVIEW = PHP_SAPI === 'cli-server';
$secure = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
if (!$secure && !(LOCAL_PREVIEW && in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true))) {
    http_response_code(403);
    exit('Open MEDLOG over HTTPS.');
}

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
session_name('medlog_redesign_session');
session_set_cookie_params([
    'path' => '/',
    'secure' => $secure,
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));

function db(): PDO
{
    static $database;
    if ($database instanceof PDO) {
        return $database;
    }

    $config = require __DIR__ . '/config.php';
    if (LOCAL_PREVIEW && $config['host'] === '') {
        $path = getenv('MEDLOG_LOCAL_DB') ?: dirname(__DIR__) . '/medlog-local.sqlite';
        $connection = new PDO('sqlite:' . $path);
        $connection->exec('PRAGMA busy_timeout = 5000');
        $id = 'INTEGER PRIMARY KEY AUTOINCREMENT';
    } else {
        if ($config['host'] === '' || $config['database'] === '' || $config['user'] === '') {
            throw new RuntimeException('Configure the database in config.php.');
        }
        $connection = new PDO(
            'mysql:host=' . $config['host'] . ';port=' . (int) $config['port']
                . ';dbname=' . $config['database'] . ';charset=utf8mb4',
            $config['user'],
            $config['password'],
            [PDO::ATTR_EMULATE_PREPARES => false]
        );
        $id = 'INT UNSIGNED PRIMARY KEY AUTO_INCREMENT';
    }
    $connection->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $connection->exec("CREATE TABLE IF NOT EXISTS medlog_users (
        id $id,
        full_name VARCHAR(100) NOT NULL,
        username VARCHAR(30) NOT NULL UNIQUE,
        email VARCHAR(254) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        recovery_hash CHAR(64) NOT NULL,
        auth_version INT NOT NULL DEFAULT 1,
        profile_json TEXT
    )");
    $connection->exec('CREATE TABLE IF NOT EXISTS medlog_attempts (
        bucket CHAR(64) PRIMARY KEY,
        window_id INT NOT NULL,
        attempts INT NOT NULL
    )');
    $database = $connection;
    return $database;
}

function limit_attempts(string $action, int $limit): void
{
    $connection = db();
    $window = intdiv(time(), 900);
    $bucket = hash('sha256', $action . '|' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
    if ($connection->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') {
        $sql = 'INSERT INTO medlog_attempts (bucket, window_id, attempts) VALUES (?, ?, 1)
            ON CONFLICT(bucket) DO UPDATE SET
            attempts = CASE WHEN window_id = excluded.window_id THEN attempts + 1 ELSE 1 END,
            window_id = excluded.window_id';
        $connection->prepare($sql)->execute([$bucket, $window]);
    } else {
        $sql = 'INSERT INTO medlog_attempts (bucket, window_id, attempts) VALUES (?, ?, 1)
            ON DUPLICATE KEY UPDATE
            attempts = CASE WHEN window_id = ? THEN attempts + 1 ELSE 1 END,
            window_id = ?';
        $connection->prepare($sql)->execute([$bucket, $window, $window, $window]);
    }

    $attempts = $connection->prepare('SELECT attempts FROM medlog_attempts WHERE bucket = ?');
    $attempts->execute([$bucket]);
    if (random_int(1, 50) === 1) {
        $connection->prepare('DELETE FROM medlog_attempts WHERE window_id < ?')->execute([$window - 1]);
    }
    if ((int) $attempts->fetchColumn() > $limit) {
        http_response_code(429);
        throw new DomainException('Too many attempts. Try again in a few minutes.');
    }
}

function post_value(string $name): string
{
    return is_string($_POST[$name] ?? null) ? $_POST[$name] : '';
}

function escape_html(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function redirect_to(string $path): never
{
    header('Location: ' . $path, true, 303);
    exit;
}

function find_user(string $identifier): ?array
{
    $identifier = strtolower(trim($identifier));
    if ($identifier === '' || strlen($identifier) > 254) {
        return null;
    }
    $field = str_contains($identifier, '@') ? 'email' : 'username';
    $query = db()->prepare("SELECT * FROM medlog_users WHERE $field = ?");
    $query->execute([$identifier]);
    return $query->fetch() ?: null;
}

function active_user(): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    $query = db()->prepare('SELECT * FROM medlog_users WHERE id = ? AND auth_version = ?');
    $query->execute([$_SESSION['user_id'], $_SESSION['auth_version'] ?? 0]);
    $user = $query->fetch();
    if (!$user) {
        unset($_SESSION['user_id'], $_SESSION['auth_version']);
    }
    return $user ?: null;
}

function sign_in(array $user): void
{
    session_regenerate_id(true);
    $_SESSION = [
        'csrf' => bin2hex(random_bytes(32)),
        'user_id' => (int) $user['id'],
        'auth_version' => (int) $user['auth_version'],
    ];
}

function checked_password(): string
{
    $password = post_value('password');
    if (strlen($password) < 12 || strlen($password) > 72 || str_contains($password, "\0")) {
        throw new DomainException('Use a password that is 12 to 72 bytes long.');
    }
    if ($password !== post_value('confirm_password')) {
        throw new DomainException('The passwords do not match.');
    }
    return $password;
}

function recovery_code(): string
{
    return bin2hex(random_bytes(16));
}
