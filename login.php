<?php
declare(strict_types=1);
require __DIR__ . '/config/db.php';
require __DIR__ . '/config/auth.php';

if (currentUser()) {
    header('Location: index.php');
    exit;
}

$error = '';
$dbMissing = false;

try {
    $pdo = getDB();
    ensureDefaultAdmin($pdo);
} catch (Throwable $e) {
    $dbMissing = true;
    $error = 'MySQL database is not initialized yet. Run install.php first.';
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !$dbMissing) {
    $token = $_POST['csrf_token'] ?? '';
    $email = trim((string)($_POST['email'] ?? ''));
    $password = (string)($_POST['password'] ?? '');

    if (!verifyCsrf($token)) {
        $error = 'Session expired. Please try again.';
    } elseif ($email === '' || $password === '') {
        $error = 'Please enter both email and password.';
    } else {
        $stmt = $pdo->prepare('SELECT id, full_name, role, email, password_hash FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, (string)$user['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['user'] = [
                'id' => (int)$user['id'],
                'full_name' => (string)$user['full_name'],
                'role' => (string)$user['role'],
                'email' => (string)$user['email'],
            ];
            header('Location: index.php');
            exit;
        }
        $error = 'Invalid email or password.';
    }
}
?>
<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sign In | Atraxix Rehabilitation Center</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css?v=20261225c">
</head>
<body class="d-flex align-items-center justify-content-center min-vh-100 p-3">
  <div class="dv-card" style="max-width:420px;width:100%;padding:28px;">
    <div class="text-center mb-4">
      <div class="dv-avatar mx-auto mb-3" style="width:52px;height:52px;font-size:20px;">A</div>
      <h1 class="h4 fw-bold mb-0">Atraxix Rehabilitation Center</h1>
    </div>

    <?php if ($error !== ''): ?>
      <div class="alert alert-danger py-2 small">
        <?php echo htmlspecialchars($error, ENT_QUOTES, 'UTF-8'); ?>
        <?php if ($dbMissing): ?>
          <div class="mt-2"><a href="install.php" class="fw-bold">Open install.php now</a></div>
        <?php endif; ?>
      </div>
    <?php endif; ?>

    <form method="post" action="login.php" autocomplete="on">
      <input type="hidden" name="csrf_token" value="<?php echo htmlspecialchars(csrfToken(), ENT_QUOTES, 'UTF-8'); ?>" />
      <div class="mb-3">
        <label class="form-label small fw-semibold" for="loginEmail">Email</label>
        <input id="loginEmail" name="email" type="email" class="form-control" required value="<?php echo htmlspecialchars((string)($_POST['email'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" placeholder="Enter your email" />
      </div>
      <div class="mb-3">
        <label class="form-label small fw-semibold" for="loginPassword">Password</label>
        <input id="loginPassword" name="password" type="password" class="form-control" required placeholder="Enter your password" />
      </div>
      <button type="submit" class="btn btn-pink w-100 py-2">Sign In</button>
    </form>
  </div>
</body>
</html>
