<?php
declare(strict_types=1);

define('MEDLOG_ENTRY', true);
require __DIR__ . '/app.php';

$screens = [
    'login' => 'Sign In',
    'register' => 'Create an Account',
    'find' => 'Find Your Account',
    'reset' => 'Reset Password',
    'recovery' => 'Save Your Recovery Code',
    'profile' => 'Patient Profile',
];
$requested = $_GET['view'] ?? 'login';
$view = is_string($requested) && isset($screens[$requested]) ? $requested : 'login';
$error = '';
$message = $_SESSION['message'] ?? '';
unset($_SESSION['message']);
$user = null;
$codeToShow = '';
$profile = [];
$groups = [
    'Personal Information' => [
        'age' => ['Age', 'number'],
        'birthday' => ['Birthday', 'date'],
        'blood_type' => ['Blood type', 'text'],
    ],
    'Doctor Information' => [
        'doctor' => ['Primary doctor', 'text'],
        'clinic' => ['Clinic / hospital', 'text'],
        'doctor_contact' => ['Doctor contact', 'tel'],
    ],
    'Emergency Contact' => [
        'primary_contact' => ['Primary contact', 'text'],
        'phone' => ['Phone', 'tel'],
        'secondary_contact' => ['Secondary contact', 'text'],
    ],
    'Health Conditions and Allergies' => [
        'allergy1' => ['Allergy 1', 'text'],
        'allergy2' => ['Allergy 2', 'text'],
        'allergy3' => ['Allergy 3', 'text'],
        'condition1' => ['Condition 1', 'text'],
        'condition2' => ['Condition 2', 'text'],
        'condition3' => ['Condition 3', 'text'],
    ],
];

try {
    $user = active_user();
    $pending = $_SESSION['pending_reset'] ?? [];
    if ($view === 'profile' && !$user) {
        redirect_to('account.php');
    }
    if ($view === 'reset' && ($pending['expires'] ?? 0) < time()) {
        unset($_SESSION['pending_reset']);
        redirect_to('account.php?view=find');
    }
    if ($view === 'recovery') {
        $codeToShow = $_SESSION['new_recovery_code'] ?? '';
        unset($_SESSION['new_recovery_code']);
        if ($codeToShow === '') {
            redirect_to($user ? 'account.php?view=profile' : 'account.php');
        }
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!hash_equals($_SESSION['csrf'], post_value('csrf'))) {
            http_response_code(400);
            throw new DomainException('This form expired. Reload the page and try again.');
        }
        if ($view === 'register') {
            limit_attempts('register', 10);
            $name = trim(post_value('full_name'));
            $username = strtolower(trim(post_value('username')));
            $email = strtolower(trim(post_value('email')));
            $password = checked_password();
            if ($name === '' || mb_strlen($name) > 100) {
                throw new DomainException('Enter a name of up to 100 characters.');
            }
            if (!preg_match('/\A[a-z0-9_.-]{3,30}\z/', $username)) {
                throw new DomainException('Choose a username of 3 to 30 letters, numbers, dots, hyphens, or underscores.');
            }
            if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                throw new DomainException('Enter a valid email address.');
            }
            $code = recovery_code();
            $query = db()->prepare('INSERT INTO medlog_users
                (full_name, username, email, password_hash, recovery_hash) VALUES (?, ?, ?, ?, ?)');
            try {
                $query->execute([$name, $username, $email, password_hash($password, PASSWORD_DEFAULT), hash('sha256', $code)]);
            } catch (PDOException $exception) {
                if ($exception->getCode() === '23000') {
                    throw new DomainException('This username or email cannot be used. Sign in or try a different one.');
                }
                throw $exception;
            }
            sign_in(['id' => db()->lastInsertId(), 'auth_version' => 1]);
            $_SESSION['new_recovery_code'] = $code;
            redirect_to('account.php?view=recovery');
        }

        if ($view === 'login') {
            limit_attempts('login', 15);
            $match = find_user(post_value('identifier'));
            $password = post_value('password');
            $hash = $match['password_hash'] ?? '$2y$10$N2AJL8sc40VS2RHvOYjh5e.B3XqdqJ6AN0tme4BcM3F5TOKxhKx9i';
            $verified = strlen($password) <= 72 && password_verify($password, $hash);
            if (!$match || !$verified) {
                throw new DomainException('The sign-in details did not match.');
            }
            sign_in($match);
            redirect_to('html/Post-sign-in.php');
        }

        if ($view === 'find') {
            limit_attempts('find', 12);
            unset($_SESSION['pending_reset']);
            $match = find_user(post_value('identifier'));
            $code = strtolower(trim(post_value('recovery_code')));
            if (!$match || !hash_equals($match['recovery_hash'], hash('sha256', $code))) {
                throw new DomainException('The account details or recovery code did not match.');
            }
            session_regenerate_id(true);
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            $_SESSION['pending_reset'] = [
                'id' => $match['id'],
                'version' => $match['auth_version'],
                'expires' => time() + 600,
            ];
            redirect_to('account.php?view=reset');
        }

        if ($view === 'reset') {
            $password = checked_password();
            $code = recovery_code();
            $query = db()->prepare('UPDATE medlog_users
                SET password_hash = ?, recovery_hash = ?, auth_version = auth_version + 1
                WHERE id = ? AND auth_version = ?');
            $query->execute([password_hash($password, PASSWORD_DEFAULT), hash('sha256', $code), $pending['id'], $pending['version']]);
            unset($_SESSION['pending_reset']);
            if ($query->rowCount() !== 1) {
                $_SESSION['message'] = 'The reset expired. Find your account again.';
                redirect_to('account.php?view=find');
            }
            session_regenerate_id(true);
            $_SESSION = ['csrf' => bin2hex(random_bytes(32)), 'new_recovery_code' => $code];
            redirect_to('account.php?view=recovery');
        }

        if ($view === 'profile') {
            if (post_value('intent') === 'logout') {
                $_SESSION = [];
                session_regenerate_id(true);
                redirect_to('account.php');
            }
            $name = trim(post_value('full_name'));
            if ($name === '' || mb_strlen($name) > 100) {
                throw new DomainException('Enter a name of up to 100 characters.');
            }
            foreach ($groups as $fields) {
                foreach ($fields as $key => [$label]) {
                    $value = trim(post_value($key));
                    if (mb_strlen($value) > 150) {
                        throw new DomainException($label . ' must be 150 characters or fewer.');
                    }
                    $profile[$key] = $value;
                }
            }
            if ($profile['age'] !== '' && (
                !ctype_digit($profile['age']) || (int) $profile['age'] > 130
            )) {
                throw new DomainException('Enter a valid age.');
            }
            if ($profile['birthday'] !== '') {
                $date = DateTimeImmutable::createFromFormat('!Y-m-d', $profile['birthday']);
                if (!$date || $date->format('Y-m-d') !== $profile['birthday'] || $date > new DateTimeImmutable('today')) {
                    throw new DomainException('Enter a valid birthday.');
                }
            }
            $query = db()->prepare('UPDATE medlog_users SET full_name = ?, profile_json = ? WHERE id = ? AND auth_version = ?');
            $query->execute([$name, json_encode($profile, JSON_THROW_ON_ERROR), $user['id'], $user['auth_version']]);
            $_SESSION['message'] = 'Profile saved.';
            redirect_to('account.php?view=profile');
        }
    }
    if ($user) {
        $profile = json_decode($user['profile_json'] ?? '{}', true) ?: [];
    }
} catch (DomainException $exception) {
    $error = $exception->getMessage();
} catch (Throwable $exception) {
    error_log('MEDLOG account error: ' . $exception->getMessage());
    http_response_code(503);
    $error = 'The account service is unavailable. Check the database configuration or try again.';
}

$title = $screens[$view];
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= escape_html($title) ?> | MEDLOG</title>
    <link rel="stylesheet" href="css/medlog.css">
    <!-- The account page deliberately has a new URL so old account.css cannot style this form. -->
    <link rel="stylesheet" href="css/account-compact.css?v=1">
    <script src="js/medlog-ui.js" defer></script>
</head>
<body class="site-page account-page">
<a class="skip-link" href="#main-content">Skip to content</a>
<header class="site-header">
    <div class="site-container site-header-inner">
        <a class="brand" href="index.html">
            <!-- LOGO: Keep this path when replacing the MEDLOG wordmark. -->
            <span class="brand-logo"><img src="assets/medlog-logo.jpg" width="1920" height="1080" alt="MEDLOG home"></span>
        </a>
        <nav class="account-nav" aria-label="Account navigation">
            <?php if ($user): ?>
                <a href="html/Post-sign-in.php">
                    <svg class="line-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>
                    Dashboard
                </a>
            <?php else: ?>
                <a href="index.html#userManual">
                    <svg class="line-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.25"/><path d="M9.3 9a2.73 2.73 0 1 1 4.3 2.22c-1.13.75-1.6 1.08-1.6 2.28M12 17h.01"/></svg>
                    How to use
                </a>
            <?php endif; ?>
        </nav>
    </div>
</header>
<?php
$headings = [
    'login' => 'Welcome back',
    'register' => 'Create an account',
    'find' => 'Find your account',
    'reset' => 'Reset your password',
    'recovery' => 'Save your recovery code',
    'profile' => 'Patient profile',
];
$descriptions = [
    'login' => 'Sign in to your MEDLOG account.',
    'register' => 'Enter your details to get started.',
    'find' => 'Use the recovery code you saved when you registered or last reset your password.',
    'reset' => 'Choose a new password for your account.',
    'recovery' => 'Keep this one-time code somewhere private. You’ll need it to reset your password. It’s shown only once.',
];
$actions = ['login' => 'Sign in', 'register' => 'Create account', 'find' => 'Verify code', 'reset' => 'Reset password'];
$fields = [
    'login' => ['identifier', 'password'],
    'register' => ['full_name', 'username', 'email', 'password', 'confirm_password'],
    'find' => ['identifier', 'recovery_code'],
    'reset' => ['password', 'confirm_password'],
];
// Each definition gives the label, type, autocomplete, min/max length, placeholder and icon.
$definitions = [
    'identifier' => ['Email or username', 'text', 'username', 0, 254, 'Enter your email or username', 'user'],
    'full_name' => ['Full name', 'text', 'name', 0, 100, 'Your name', 'user'],
    'username' => ['Username', 'text', 'username', 3, 30, '3–30 characters', 'at'],
    'email' => ['Email', 'email', 'email', 0, 254, 'name@example.com', 'mail'],
    'recovery_code' => ['Recovery code', 'text', 'off', 32, 32, 'Enter your 32-character code', 'key'],
    'password' => $view === 'login'
        ? ['Password', 'password', 'current-password', 0, 0, 'Enter your password', 'lock']
        : [$view === 'reset' ? 'New password' : 'Password', 'password', 'new-password', 12, 72, 'At least 12 characters', 'lock'],
    'confirm_password' => ['Confirm password', 'password', 'new-password', 12, 72, 'Repeat your password', 'lock'],
];
$icons = [
    'user' => 'M15.8 7.25a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 0 1 7.6 0ZM4.8 20.5v-1.2c0-3 2.6-5 5.7-5h3c3.1 0 5.7 2 5.7 5v1.2',
    'lock' => 'M6.6 10h10.8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6.6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7.6 10V7a4.4 4.4 0 1 1 8.8 0v3M12 14.3v2.5',
    'mail' => 'M4 5h16a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 5ZM3 6l9 7 9-7',
    'at' => 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm0-4v6a2.5 2.5 0 0 0 5 0v-2a9 9 0 1 0-4 7.5',
    'key' => 'M21 8a5.6 5.6 0 0 1-7.2 5.3L11 16H8v3H5v2H2v-4l8.4-8.4A5.4 5.4 0 1 1 21 8ZM16.9 6.9h.1',
];
?>
<main id="main-content" class="<?= $view === 'profile' ? 'profile-page' : 'auth-shell' ?>">
    <?php if ($view !== 'profile'): ?>
        <aside class="auth-aside" aria-label="About MEDLOG">
            <!-- REPLACE_IMAGE: Replace the whole <svg class="account-art">…</svg> below with
                 <img class="account-art" src="assets/account-photo.jpg" alt="Describe your photo">.
                 The drawing is a temporary illustration. Keep the heading and text below. -->
            <svg class="account-art" viewBox="0 0 320 236" fill="none" aria-hidden="true" focusable="false">
                <defs>
                    <linearGradient id="cover" x1="0" x2="1" y1="0" y2="1">
                        <stop stop-color="#9978ed"/><stop offset="1" stop-color="#6742c0"/>
                    </linearGradient>
                    <linearGradient id="paper" x1="0" x2=".8" y1="0" y2="1">
                        <stop stop-color="#fff"/><stop offset="1" stop-color="#fbf9ff"/>
                    </linearGradient>
                    <linearGradient id="mint" x1=".1" y1="0" x2=".85" y2="1">
                        <stop stop-color="#a0ead8"/><stop offset="1" stop-color="#45b39f"/>
                    </linearGradient>
                    <linearGradient id="cap" x1="0" y1="0" x2="0" y2="1">
                        <stop stop-color="#b398fa"/><stop offset=".48" stop-color="#9065e5"/><stop offset="1" stop-color="#7047c8"/>
                    </linearGradient>
                    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
                        <stop stop-color="#fff"/><stop offset=".52" stop-color="#f8f5ff"/><stop offset="1" stop-color="#dacdfb"/>
                    </linearGradient>
                    <filter id="soft-shadow" x="-40%" y="-40%" width="190%" height="200%">
                        <feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#5837a7" flood-opacity=".18"/>
                    </filter>
                    <filter id="tiny-shadow" x="-60%" y="-60%" width="230%" height="250%">
                        <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#47238e" flood-opacity=".22"/>
                    </filter>
                    <path id="spark" d="M0-10Q1.3-1.4 10 0 1.3 1.4 0 10-1.3 1.4-10 0-1.3-1.4 0-10Z"/>
                    <rect id="day" width="19" height="16" rx="4"/>
                    <g id="tick"><use href="#day" fill="#ece6fc"/><path d="m5.4 8.2 2.8 2.7 5.3-5.6" stroke="#8059cf" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>
                </defs>
                <circle cx="159" cy="115" r="103" fill="#fff" fill-opacity=".33"/>
                <circle cx="159" cy="115" r="92" stroke="#fff" stroke-width="1.3" stroke-dasharray="3 6"/>
                <ellipse cx="160" cy="118" rx="145" ry="55" transform="rotate(-21 160 118)" stroke="#fff" stroke-width="1.5" opacity=".83"/>
                <g transform="rotate(-7 159 117)" filter="url(#soft-shadow)">
                    <rect x="81" y="49" width="165" height="145" rx="19" fill="#8761d7"/>
                    <rect x="78" y="45" width="165" height="145" rx="19" fill="#d3c2f7"/>
                    <rect x="76" y="41" width="165" height="144" rx="18" fill="url(#paper)"/>
                    <path d="M76 59Q76 41 94 41H223Q241 41 241 59V81H76Z" fill="url(#cover)"/>
                    <path d="M77 62v-3q0-17 17-17h129q12 0 16 11" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>
                    <g stroke-linecap="round">
                        <path d="M113 48v11m94-11v11" stroke="#503591" stroke-width="14"/>
                        <path d="M111 34v23m94-23v23" stroke="#4d328e" stroke-width="10"/>
                        <path d="M109 33v20m94-20v20" stroke="#8062ba" stroke-width="3.7"/>
                    </g>
                    <rect x="139" y="58" width="39" height="6" rx="3" fill="white" fill-opacity=".95"/>
                    <g fill="#eae4f8">
                        <use href="#tick" x="93" y="95"/><use href="#tick" x="121" y="95"/>
                        <use href="#tick" x="149" y="95"/><use href="#day" x="177" y="95" fill="#9069dd"/><use href="#day" x="205" y="95"/>
                        <use href="#day" x="93" y="121"/><use href="#day" x="121" y="121"/><use href="#day" x="149" y="121"/>
                        <use href="#day" x="177" y="121"/><use href="#day" x="205" y="121"/>
                        <use href="#day" x="93" y="147"/><use href="#day" x="121" y="147"/><use href="#day" x="149" y="147"/>
                        <use href="#day" x="177" y="147"/><use href="#day" x="205" y="147"/>
                    </g>
                </g>
                <g filter="url(#tiny-shadow)">
                    <circle cx="231" cy="166" r="34.5" fill="#f9ffff"/>
                    <circle cx="231" cy="166" r="30" fill="url(#mint)"/>
                    <path d="m216.5 166.5 9.8 9.4 18.9-20.2" stroke="white" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
                </g>
                <g filter="url(#tiny-shadow)">
                    <g transform="rotate(-37 76 162)">
                        <rect x="36" y="144" width="81" height="36" rx="18" fill="url(#body)"/>
                        <path d="M77 144H54a18 18 0 0 0 0 36h23Z" fill="url(#cap)"/>
                        <path d="M45 155q3-6 11-6h11" stroke="white" stroke-opacity=".48" stroke-width="3" stroke-linecap="round"/>
                        <path d="M81 149h18" stroke="white" stroke-width="3" stroke-linecap="round"/>
                    </g>
                </g>
                <use href="#spark" transform="translate(49 78) scale(1.22)" fill="#996bdf"/>
                <use href="#spark" transform="translate(260 56) scale(1.24)" fill="#fff"/>
                <use href="#spark" transform="translate(274 117) scale(.8)" fill="#a58be0"/>
                <use href="#spark" transform="translate(124 209) scale(.68)" fill="#fff"/>
                <circle cx="61" cy="59" r="3.5" fill="#fff"/><circle cx="245" cy="28" r="3" fill="#aa8dde"/>
                <circle cx="43" cy="119" r="3" fill="#ac8fe1"/><circle cx="277" cy="82" r="4.5" fill="#fff"/>
            </svg>
            <h2>Your care, organized.</h2>
            <p>Keep your medication list, calendar and patient profile in one place.</p>
        </aside>
    <?php endif; ?>
    <section class="account-card" aria-labelledby="account-title">
        <h1 id="account-title"><?= escape_html($headings[$view]) ?></h1>
        <?php if (isset($descriptions[$view])): ?>
            <p class="account-intro"><?= escape_html($descriptions[$view]) ?></p>
        <?php endif; ?>
        <?php if ($message): ?><p role="status"><?= escape_html($message) ?></p><?php endif; ?>
        <?php if ($error): ?><p class="error" role="alert"><?= escape_html($error) ?></p><?php endif; ?>

        <?php if ($view === 'recovery'): ?>
            <code class="recovery-code"><?= escape_html($codeToShow) ?></code>
            <div class="recovery-actions">
                <button class="compact-action secondary" type="button" data-copy-recovery hidden>Copy code</button>
                <a class="compact-action" href="<?= $user ? 'account.php?view=profile' : 'account.php' ?>">Continue to <?= $user ? 'patient profile' : 'sign in' ?></a>
            </div>
        <?php elseif ($view === 'profile' && $user): ?>
            <form method="post" action="account.php?view=profile" id="profile-form">
                <input type="hidden" name="csrf" value="<?= escape_html($_SESSION['csrf']) ?>">
                <p>Use sample information for this class demo. All fields except name are optional.</p>
                <label>Full name <input name="full_name" maxlength="100" autocomplete="name" required value="<?= escape_html($_SERVER['REQUEST_METHOD'] === 'POST' ? post_value('full_name') : $user['full_name']) ?>"></label>
                <div class="profile-fields">
                    <?php foreach ($groups as $heading => $fields): ?>
                        <fieldset>
                            <legend><?= escape_html($heading) ?></legend>
                            <?php foreach ($fields as $key => [$label, $type]): ?>
                                <label><?= escape_html($label) ?>
                                    <input name="<?= escape_html($key) ?>" type="<?= escape_html($type) ?>" value="<?= escape_html($_SERVER['REQUEST_METHOD'] === 'POST' ? post_value($key) : ($profile[$key] ?? '')) ?>"
                                        <?= $type === 'number' ? 'min="0" max="130"' : 'maxlength="150"' ?>>
                                </label>
                            <?php endforeach; ?>
                        </fieldset>
                    <?php endforeach; ?>
                </div>
            </form>
            <div class="profile-actions">
                <button class="compact-action" type="submit" form="profile-form">Save profile</button>
                <form class="sign-out" method="post" action="account.php?view=profile">
                    <input type="hidden" name="csrf" value="<?= escape_html($_SESSION['csrf']) ?>">
                    <button class="compact-action secondary" name="intent" value="logout" type="submit">Sign out</button>
                </form>
            </div>
        <?php elseif (isset($fields[$view])): ?>
            <form class="auth-form auth-<?= $view ?>" method="post" action="account.php?view=<?= escape_html($view) ?>">
                <input type="hidden" name="csrf" value="<?= escape_html($_SESSION['csrf']) ?>">
                <?php foreach ($fields[$view] as $key): ?>
                    <?php [$caption, $type, $auto, $min, $max, $hint, $icon] = $definitions[$key]; ?>
                    <div class="auth-field field-<?= $key ?>">
                        <label for="field-<?= $key ?>">
                            <span><?= escape_html($caption) ?></span>
                            <svg class="line-icon input-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="<?= $icons[$icon] ?>"/></svg>
                            <input id="field-<?= $key ?>" name="<?= $key ?>" type="<?= $type ?>" autocomplete="<?= $auto ?>"
                                placeholder="<?= escape_html($hint) ?>" required
                                <?php if ($max): ?>maxlength="<?= $max ?>"<?php endif; ?>
                                <?php if ($min): ?>minlength="<?= $min ?>"<?php endif; ?>
                                <?php if (!in_array($key, ['password', 'confirm_password', 'recovery_code'], true)): ?>
                                    value="<?= escape_html(post_value($key)) ?>"
                                <?php endif; ?>
                                <?php if ($key !== 'full_name'): ?>autocapitalize="none" spellcheck="false"<?php endif; ?>>
                        </label>
                        <?php if ($view === 'login' && $key === 'password'): ?>
                            <a class="forgot-link" href="account.php?view=find">Forgot password?</a>
                        <?php endif; ?>
                        <small class="field-error" id="error-<?= $key ?>" hidden></small>
                    </div>
                <?php endforeach; ?>
                <button class="compact-action" type="submit">
                    <?= escape_html($actions[$view]) ?>
                    <svg class="line-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
                </button>
            </form>
            <p class="account-switch">
                <?php if ($view === 'login'): ?>
                    New to MEDLOG? <a href="account.php?view=register">Create an account</a>
                <?php elseif ($view === 'register'): ?>
                    Already have an account? <a href="account.php">Sign in</a>
                <?php else: ?>
                    <a href="account.php">Back to sign in</a>
                <?php endif; ?>
            </p>
        <?php endif; ?>
    </section>
</main>
<script>
// Keep native validation when JavaScript is off. With it on, show errors under their fields.
const authForm = document.querySelector('.auth-form');
if (authForm) {
    const inputs = [...authForm.querySelectorAll('.auth-field input')];
    function showError(input, message) {
        const hint = document.getElementById('error-' + input.name);
        hint.textContent = message;
        hint.hidden = !message;
        if (message) {
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-describedby', hint.id);
        } else {
            input.removeAttribute('aria-invalid');
            input.removeAttribute('aria-describedby');
        }
    }
    function checkField(input) {
        if (input.validity.valueMissing) {
            return input.name === 'identifier' ? 'Enter your email or username.' :
                input.name === 'password' ? 'Enter your password.' :
                input.name === 'confirm_password' ? 'Confirm your password.' : 'Fill in this field.';
        }
        if (!input.validity.valid) return input.validationMessage;
        if (input.name === 'confirm_password' && input.value !== authForm.elements.password.value) {
            return 'The passwords do not match.';
        }
        return '';
    }
    authForm.addEventListener('input', event => {
        const field = event.target;
        if (!inputs.includes(field)) return;
        showError(field, '');
        if (field.name === 'password' && authForm.elements.confirm_password) {
            showError(authForm.elements.confirm_password, '');
        }
    });
    authForm.addEventListener('submit', event => {
        let firstInvalid;
        for (const field of inputs) {
            const error = checkField(field);
            showError(field, error);
            if (error && !firstInvalid) firstInvalid = field;
        }
        if (firstInvalid) {
            event.preventDefault();
            firstInvalid.focus();
        }
    });
    authForm.noValidate = true;
}
</script>
</body>
</html>
