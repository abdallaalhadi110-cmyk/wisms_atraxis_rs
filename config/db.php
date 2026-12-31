<?php
declare(strict_types=1);

/* =====================================================================
   MYSQL DATABASE CONFIGURATION (PDO)
   Update credentials below to match your XAMPP / Laragon / Server setup
   ===================================================================== */

define('DB_HOST', getenv('ATRAXIX_DB_HOST') ?: '127.0.0.1');
define('DB_PORT', getenv('ATRAXIX_DB_PORT') ?: '3306');
define('DB_NAME', getenv('ATRAXIX_DB_NAME') ?: 'atraxix_rehab');
define('DB_USER', getenv('ATRAXIX_DB_USER') ?: 'root');
define('DB_PASS', getenv('ATRAXIX_DB_PASS') ?: '');

function getDB(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        DB_HOST,
        DB_PORT,
        DB_NAME
    );

    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}

/**
 * Ensures the default Admin and Doctor accounts exist in the users table.
 */
function ensureDefaultAdmin(PDO $pdo): void {
    $upsertAccount = static function (string $fullName, string $role, string $loginId, string $password) use ($pdo): void {
        $chk = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
        $chk->execute([$loginId]);
        if (!$chk->fetch()) {
            $ins = $pdo->prepare(
                'INSERT INTO users (full_name, role, email, password_hash) VALUES (?, ?, ?, ?)'
            );
            $ins->execute([
                $fullName,
                $role,
                $loginId,
                password_hash($password, PASSWORD_DEFAULT),
            ]);
        }
    };

    $count = (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    if ($count === 0) {
        $upsertAccount('Admin', 'Admin', 'admin', 'jfifjfbnfi94049');
        $upsertAccount('Dr. Andi', 'Doctor', 'dr.andi', 'kfvnjfodjdk');
    } else {
        $upsertAccount('Dr. Andi', 'Doctor', 'dr.andi', 'kfvnjfodjdk');
    }
}
