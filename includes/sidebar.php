<?php
$userName = $authUser['full_name'] ?? 'Admin';
$userRole = $authUser['role'] ?? 'Admin';
$userParts = preg_split('/\s+/', trim($userName));
$userInitials = strtoupper(substr($userParts[0] ?? 'D', 0, 1) . substr($userParts[1] ?? '', 0, 1));
?>
  <!-- ================= COLLAPSIBLE SIDEBAR (DEVINGINE THEME) ================= -->
  <aside class="dv-sidebar" id="dvSidebar">
    <div class="dv-brand">
      <div class="dv-brand-mark dv-logo-badge"><img src="images/clinic-logo.png" alt="PANTI WISMA ATARAXIS Logo" /></div>
      <div class="dv-brand-text">
        <strong id="brandTitle">PANTI WISMA ATARAXIS</strong>
      </div>
    </div>

    <div class="dv-sidebar-body">
      <div class="dv-nav-section">Main Menu</div>
      <button type="button" class="dv-nav-btn active" data-view="dashboard">
        <span class="dv-nav-code"><i class="bi bi-house-door" aria-hidden="true"></i></span>
        <span class="dv-nav-text">Dashboard</span>
      </button>
      <button type="button" class="dv-nav-btn" data-view="patients">
        <span class="dv-nav-code"><i class="bi bi-folder2-open" aria-hidden="true"></i></span>
        <span class="dv-nav-text">Patient Records</span>
      </button>
      <button type="button" class="dv-nav-btn" data-view="appointments">
        <span class="dv-nav-code"><i class="bi bi-calendar-date" aria-hidden="true"></i></span>
        <span class="dv-nav-text">Appointments</span>
      </button>
      <button type="button" class="dv-nav-btn" data-view="treatment">
        <span class="dv-nav-code"><i class="bi bi-capsule" aria-hidden="true"></i></span>
        <span class="dv-nav-text">Treatment Plans</span>
      </button>
      <button type="button" class="dv-nav-btn" data-view="reports">
        <span class="dv-nav-code"><i class="bi bi-graph-up-arrow" aria-hidden="true"></i></span>
        <span class="dv-nav-text">Reports</span>
      </button>

      <div class="dv-nav-section">Administration</div>
      <?php if (isAdminUser($authUser ?? null)): ?>
      <button type="button" class="dv-nav-btn" data-view="settings">
        <span class="dv-nav-code"><i class="bi bi-gear" aria-hidden="true"></i></span>
        <span class="dv-nav-text">Settings &amp; Fields</span>
      </button>
      <?php endif; ?>
      <a href="https://wa.me/249909302576" target="_blank" rel="noopener noreferrer" class="dv-nav-btn text-decoration-none" id="btnSidebarHelp" title="WhatsApp Support (+249909302576)">
        <span class="dv-nav-code"><i class="bi bi-question-circle" aria-hidden="true"></i></span>
        <span class="dv-nav-text">Help</span>
      </a>
      <a href="logout.php" class="dv-nav-btn text-decoration-none">
        <span class="dv-nav-code"><i class="bi bi-door-open" aria-hidden="true"></i></span>
        <span class="dv-nav-text">Sign Out</span>
      </a>
    </div>

    <div class="dv-sidebar-footer">
      <div class="dv-profile-box" id="sidebarProfileBox">
        <div class="dv-avatar"><?php echo htmlspecialchars($userInitials, ENT_QUOTES, 'UTF-8'); ?></div>
        <div class="dv-profile-meta">
          <div style="font-size:13px;font-weight:700;line-height:1.2;"><?php echo htmlspecialchars($userName, ENT_QUOTES, 'UTF-8'); ?></div>
        </div>
      </div>
    </div>
  </aside>
