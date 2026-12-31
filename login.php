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
    $loginId = trim((string)($_POST['email'] ?? ''));
    $password = (string)($_POST['password'] ?? '');

    if (!verifyCsrf($token)) {
        $error = 'Session expired. Please try again.';
    } elseif ($loginId === '' || $password === '') {
        $error = 'Please enter both username and password.';
    } else {
        $stmt = $pdo->prepare('SELECT id, full_name, role, email, password_hash FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(full_name) = LOWER(?) LIMIT 1');
        $stmt->execute([$loginId, $loginId]);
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
        $error = 'Invalid username or password.';
    }
}
?>
<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sign In | PANTI WISMA ATARAXIS</title>
  <link rel="icon" type="image/png" href="images/clinic-logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css?v=20261226a">
</head>
<body class="d-flex align-items-center justify-content-center min-vh-100 p-3">
  <div class="dv-card" style="max-width:420px;width:100%;padding:28px;">
    <div class="text-center mb-4">
      <div class="dv-login-logo mx-auto mb-2"><img src="images/clinic-logo.png" alt="PANTI WISMA ATARAXIS Logo" /></div>
      <h1 class="h4 fw-bold mb-0">PANTI WISMA ATARAXIS</h1>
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
        <label class="form-label small fw-semibold" for="loginEmail">Username</label>
        <input id="loginEmail" name="email" type="text" class="form-control" required value="<?php echo htmlspecialchars((string)($_POST['email'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" placeholder="Enter username" />
      </div>
      <div class="mb-3">
        <label class="form-label small fw-semibold" for="loginPassword">Password</label>
        <input id="loginPassword" name="password" type="password" class="form-control" required placeholder="Enter your password" />
      </div>
      <button type="submit" class="btn btn-pink w-100 py-2">Sign In</button>
    </form>

    <div class="mt-3 p-3 rounded-3 small" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
      <div class="fw-bold mb-2">Demo Accounts</div>
      <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
        <div>
          <div class="fw-semibold">Admin <span class="text-muted">(Full)</span></div>
          <div><code>admin</code> / <code>jfifjfbnfi94049</code></div>
        </div>
        <button type="button" class="btn-outline-dv btn-sm py-1 px-2" onclick="document.getElementById('loginEmail').value='admin';document.getElementById('loginPassword').value='jfifjfbnfi94049';">Fill</button>
      </div>
      <div class="d-flex justify-content-between align-items-center gap-2 pt-2" style="border-top:1px solid var(--dv-border);">
        <div>
          <div class="fw-semibold">Dr. Andi <span class="text-muted">(Doctor)</span></div>
          <div><code>dr.andi</code> / <code>kfvnjfodjdk</code></div>
        </div>
        <button type="button" class="btn-outline-dv btn-sm py-1 px-2" onclick="document.getElementById('loginEmail').value='dr.andi';document.getElementById('loginPassword').value='kfvnjfodjdk';">Fill</button>
      </div>
    </div>
  </div>
</body>
</html>
