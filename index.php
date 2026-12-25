<?php
declare(strict_types=1);
require __DIR__ . '/config/db.php';
require __DIR__ . '/config/auth.php';

$authUser = requirePageAuth();
$csrf = csrfToken();

require __DIR__ . '/includes/head.php';
?>
<div class="dv-wrapper" id="dvWrapper">
<?php require __DIR__ . '/includes/sidebar.php'; ?>
  <div class="dv-sidebar-backdrop" id="dvSidebarBackdrop" aria-hidden="true"></div>
  <div class="dv-main">
<?php require __DIR__ . '/includes/topbar.php'; ?>
    <main class="dv-content">
<?php
require __DIR__ . '/includes/views/dashboard.php';
require __DIR__ . '/includes/views/patients.php';
require __DIR__ . '/includes/views/appointments.php';
require __DIR__ . '/includes/views/treatment.php';
require __DIR__ . '/includes/views/reports.php';
require __DIR__ . '/includes/views/settings.php';
?>
    </main>
  </div>
</div>
<?php
require __DIR__ . '/includes/modal.php';
require __DIR__ . '/includes/footer.php';
