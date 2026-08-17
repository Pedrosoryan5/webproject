<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/includes/auth.php';

if (is_logged_in()) {
    header('Location: editor.php');
    exit;
}

$error = '';
$identifier = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $identifier = trim((string)($_POST['identifier'] ?? ''));
    $password = (string)($_POST['password'] ?? '');
    $token = $_POST['csrf_token'] ?? null;

    if (!verify_csrf(is_string($token) ? $token : null)) {
        $error = 'Your session expired. Please try again.';
    } elseif ($identifier === '' || $password === '') {
        $error = 'Enter your username/email and password.';
    } else {
       $stmt = db()->prepare(
    'SELECT id, username, email, password_hash, full_name, role, is_active
     FROM users
     WHERE username = :username OR email = :email
     LIMIT 1'
);

$stmt->execute([
    'username' => $identifier,
    'email' => $identifier
]);
        $user = $stmt->fetch();

        if ($user && (int)$user['is_active'] === 1 && password_verify($password, $user['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int)$user['id'];
            $_SESSION['full_name'] = $user['full_name'];
            $_SESSION['role'] = $user['role'];
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

            header('Location: editor.php');
            exit;
        }

        $error = 'Invalid username/email or password.';
    }
}
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Login | Certificate Management System</title>
    <link rel="stylesheet" href="assets/style.css">
</head>
<body class="login-body">
    <main class="login-shell">
        <section class="login-brand" aria-label="System introduction">
            <div class="brand-mark">ISAT U</div>
            <h1>Certificate Management System</h1>
    
            <div class="brand-rule"></div>
        
        
        </section>

        <section class="login-panel">
            <form class="login-card" method="post" action="login.php" novalidate>
                <input type="hidden" name="csrf_token" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES) ?>">
                <div class="eyebrow">AUTHORIZED USER</div>
                <h2>Sign in</h2>
                

                <?php if ($error !== ''): ?>
                    <div class="alert" role="alert"><?= htmlspecialchars($error) ?></div>
                <?php endif; ?>

                <label for="identifier">Username or email</label>
                <input
                    id="identifier"
                    name="identifier"
                    type="text"
                    autocomplete="username"
                    value="<?= htmlspecialchars($identifier, ENT_QUOTES) ?>"
                    required
                >

                <label for="password">Password</label>
                <div class="password-row">
                    <input id="password" name="password" type="password" autocomplete="current-password" required>
                    <button class="text-button" type="button" id="togglePassword">Show</button>
                </div>

                <button class="primary-button full" type="submit">Sign In</button>
                    <!--
                <div class="demo-note">
                    Demo: <strong>office_staff</strong> / <strong>Capstone123!</strong>
                </div>
                -->
            </form>
        </section>
    </main>

    <script>
        const passwordInput = document.getElementById('password');
        const togglePassword = document.getElementById('togglePassword');
        togglePassword.addEventListener('click', () => {
            const showing = passwordInput.type === 'text';
            passwordInput.type = showing ? 'password' : 'text';
            togglePassword.textContent = showing ? 'Show' : 'Hide';
        });
    </script>
</body>
</html>
