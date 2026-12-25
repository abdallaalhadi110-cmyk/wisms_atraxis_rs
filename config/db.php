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
 * Ensures at least one clinician account exists in the users table.
 * Default credentials: dr.layan@atraxix.local / Admin@1234
 */
function ensureDefaultAdmin(PDO $pdo): void {
    $count = (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    if ($count === 0) {
        $stmt = $pdo->prepare(
            'INSERT INTO users (full_name, role, email, password_hash) VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([
            'Dr. Layan Ahmed',
            'Clinic Director',
            'dr.layan@atraxix.local',
            password_hash('Admin@1234', PASSWORD_DEFAULT),
        ]);
    }
}
