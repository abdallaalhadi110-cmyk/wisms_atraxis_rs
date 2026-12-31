<?php
declare(strict_types=1);
require __DIR__ . '/config/db.php';

$messages = [];
$error = '';
$success = false;

try {
    $dsnNoDb = sprintf('mysql:host=%s;port=%s;charset=utf8mb4', DB_HOST, DB_PORT);
    $pdoServer = new PDO($dsnNoDb, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);
    $messages[] = 'Connected to MySQL server at ' . DB_HOST . ':' . DB_PORT;

    $sqlPath = __DIR__ . '/database.sql';
    if (!file_exists($sqlPath)) {
        throw new RuntimeException('database.sql file not found.');
    }

    $sql = file_get_contents($sqlPath);
    if ($sql === false) {
        throw new RuntimeException('Unable to read database.sql.');
    }

    // Strip SQL single-line comments and execute statements sequentially
    $lines = preg_split('/\R/', $sql);
    $cleanLines = [];
    foreach ($lines as $line) {
        if (preg_match('/^\s*--/', $line)) {
            continue;
        }
        $cleanLines[] = $line;
    }
    $cleanSql = implode("\n", $cleanLines);
    $statements = array_filter(array_map('trim', explode(';', $cleanSql)));

    foreach ($statements as $stmt) {
        if ($stmt !== '') {
            $pdoServer->exec($stmt);
        }
    }
    $messages[] = 'Database "' . DB_NAME . '" and all 7 tables created or verified.';

    $pdo = getDB();
    ensureDefaultAdmin($pdo);
    $messages[] = 'Default accounts verified (admin & dr.andi).';

    $flowCount = (int)$pdo->query('SELECT COUNT(*) FROM flow_history')->fetchColumn();
    if ($flowCount === 0) {
        $insFlow = $pdo->prepare('INSERT INTO flow_history (patient_count) VALUES (0)');
        for ($i = 0; $i < 7; $i++) {
            $insFlow->execute();
        }
        $messages[] = 'Initialized baseline patient flow chart points.';
    }

    $success = true;
} catch (Throwable $e) {
    $error = $e->getMessage();
}
?>
<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Database Setup | PANTI WISMA ATARAXIS</title>
  <link rel="icon" type="image/png" href="images/clinic-logo.png">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css?v=20261226a">
</head>
<body class="d-flex align-items-center justify-content-center min-vh-100 p-3">
  <div class="dv-card" style="max-width:560px;width:100%;">
    <div class="d-flex align-items-center gap-3 mb-3">
      <div class="dv-install-logo"><img src="images/clinic-logo.png" alt="PANTI WISMA ATARAXIS Logo" /></div>
      <div>
        <h1 class="h5 fw-bold mb-0">PANTI WISMA ATARAXIS Installer</h1>
        <div class="small text-muted">Automatic database and table setup</div>
      </div>
    </div>

    <?php if ($error !== ''): ?>
      <div class="alert alert-danger small">
        <strong>Connection / Setup Error:</strong><br>
        <?php echo htmlspecialchars($error, ENT_QUOTES, 'UTF-8'); ?>
      </div>
      <p class="small text-muted">
        Check your MySQL server is running (XAMPP / Laragon) and verify credentials in <code>config/db.php</code>.
      </p>
      <a href="install.php" class="btn btn-pink">Retry Setup</a>
    <?php else: ?>
      <div class="alert alert-success small">
        <strong>MySQL Setup Completed Successfully.</strong>
      </div>
      <ul class="small mb-3">
        <?php foreach ($messages as $m): ?>
          <li><?php echo htmlspecialchars($m, ENT_QUOTES, 'UTF-8'); ?></li>
        <?php endforeach; ?>
      </ul>
      <div class="p-3 rounded-3 mb-3 small" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
        <div class="fw-bold mb-1">Default Accounts:</div>
        <div>Admin (Full): <code>admin</code> / <code>jfifjfbnfi94049</code></div>
        <div>Dr. Andi (Doctor): <code>dr.andi</code> / <code>kfvnjfodjdk</code></div>
      </div>
      <div class="d-flex gap-2">
        <a href="login.php" class="btn btn-pink">Go to Sign In</a>
      </div>
    <?php endif; ?>
  </div>
</body>
</html>
