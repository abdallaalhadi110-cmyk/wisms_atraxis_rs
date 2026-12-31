<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function csrfToken(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return (string)$_SESSION['csrf_token'];
}

function verifyCsrf(?string $token): bool {
    if (empty($_SESSION['csrf_token']) || !$token) {
        return false;
    }
    return hash_equals((string)$_SESSION['csrf_token'], $token);
}

function currentUser(): ?array {
    return isset($_SESSION['user']) && is_array($_SESSION['user']) ? $_SESSION['user'] : null;
}

function isAdminUser(?array $user = null): bool {
    $u = $user ?? currentUser();
    if (!$u) {
        return false;
    }
    $role = strtolower(trim((string)($u['role'] ?? '')));
    return in_array($role, ['admin', 'clinic director'], true);
}

function getRolePermissions(string $role): array {
    $admin = in_array(strtolower(trim($role)), ['admin', 'clinic director'], true);
    return [
        'isAdmin'            => $admin,
        'deletePatients'     => $admin,
        'deleteFiles'        => $admin,
        'deleteAppointments' => $admin,
        'deleteTreatments'   => $admin,
        'manageFields'       => $admin,
        'exportCsv'          => $admin,
    ];
}

function currentPermissions(): array {
    $u = currentUser();
    return $u ? getRolePermissions((string)($u['role'] ?? '')) : getRolePermissions('');
}

function requirePageAuth(): array {
    $user = currentUser();
    if (!$user) {
        header('Location: login.php');
        exit;
    }
    return $user;
}

function requireApiAuth(): array {
    $user = currentUser();
    if (!$user) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Authentication required']);
        exit;
    }
    return $user;
}

function requireAdminApi(): array {
    $user = requireApiAuth();
    if (!isAdminUser($user)) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Admin permission required']);
        exit;
    }
    return $user;
}
