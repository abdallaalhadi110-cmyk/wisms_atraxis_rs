<?php
declare(strict_types=1);
require __DIR__ . '/config/db.php';
require __DIR__ . '/config/auth.php';

$authUser = requirePageAuth();
$csrf = csrfToken();
?>
<!doctype html>
<html lang="en" dir="ltr" data-bs-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="csrf-token" content="<?php echo htmlspecialchars($csrf ?? '', ENT_QUOTES, 'UTF-8'); ?>" />
  <title>Typography Preview | Atraxix Rehabilitation Center</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=Inter:wght@400;500;600;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400&family=Source+Serif+4:opsz,wght@8..60,400;8..60,500;8..60,600;8..60,700&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
  <link rel="stylesheet" href="css/style.css">
  <style>
    :root {
      --dv-font-sans: 'DM Sans', 'Inter', sans-serif;
      --dv-font-serif: 'Newsreader', Georgia, serif;
      --bs-font-sans-serif: var(--dv-font-sans);
      --bs-body-font-family: var(--dv-font-sans);
    }

    html:has(body[data-font-preset="source-serif"]) {
      --dv-font-serif: 'Source Serif 4', Georgia, serif;
    }

    html:has(body[data-font-preset="all-serif"]) {
      --dv-font-sans: 'Newsreader', Georgia, serif;
      --dv-font-serif: 'Newsreader', Georgia, serif;
    }

    html:has(body[data-font-preset="original"]) {
      --dv-font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      --dv-font-serif: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }

    body,
    button,
    input,
    select,
    textarea,
    .btn,
    .form-control,
    .form-select,
    .dv-nav-btn,
    .dv-table,
    .dv-kpi-delta,
    .dv-badge,
    .btn-pink,
    .btn-outline-dv {
      font-family: var(--dv-font-sans) !important;
      -webkit-font-smoothing: antialiased;
    }

    /* Editorial serif headings & primary quote numbers matching reference */
    body:not([data-font-preset="original"]) h1,
    body:not([data-font-preset="original"]) h2,
    body:not([data-font-preset="original"]) h3,
    body:not([data-font-preset="original"]) h4,
    body:not([data-font-preset="original"]) .dv-card-title,
    body:not([data-font-preset="original"]) .dv-kpi-value,
    body:not([data-font-preset="original"]) #mainChartQuote,
    body:not([data-font-preset="original"]) .modal-title,
    body:not([data-font-preset="original"]) #brandTitle,
    body:not([data-font-preset="original"]) .dv-staff-item > div > div:first-child {
      font-family: var(--dv-font-serif) !important;
      font-optical-sizing: auto;
      letter-spacing: -0.02em;
    }

    body:not([data-font-preset="original"]) h1 {
      font-size: 32px !important;
      font-weight: 400 !important;
      line-height: 1.12 !important;
    }

    body:not([data-font-preset="original"]) .dv-card-title {
      font-size: 20px !important;
      font-weight: 500 !important;
      line-height: 1.2 !important;
    }

    body:not([data-font-preset="original"]) .dv-kpi-value {
      font-size: 36px !important;
      font-weight: 400 !important;
      line-height: 1.08 !important;
    }

    body:not([data-font-preset="original"]) #mainChartQuote {
      font-size: 26px !important;
      font-weight: 500 !important;
    }

    body:not([data-font-preset="original"]) #brandTitle {
      font-size: 15px !important;
      font-weight: 600 !important;
    }

    body:not([data-font-preset="original"]) .dv-staff-item > div > div:first-child {
      font-size: 14.5px !important;
      font-weight: 500 !important;
    }

    /* Tracked uppercase kickers / labels like "WHERE IT CAME FROM" */
    body:not([data-font-preset="original"]) #dashboardDateLabel,
    body:not([data-font-preset="original"]) .dv-nav-section,
    body:not([data-font-preset="original"]) .dv-kpi-label,
    body:not([data-font-preset="original"]) .dv-table thead th {
      font-family: 'DM Sans', 'Inter', sans-serif !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      letter-spacing: 0.11em !important;
      text-transform: uppercase !important;
    }

    body:not([data-font-preset="original"]) #dashboardDateLabel {
      color: #9333ea !important;
    }

    [data-bs-theme="dark"] body:not([data-font-preset="original"]) #dashboardDateLabel {
      color: #c084fc !important;
    }

    /* Floating Typography Preview Bar */
    .dv-font-preview-bar {
      position: fixed;
      bottom: 16px;
      right: 16px;
      z-index: 1045;
      background: var(--dv-surface);
      border: 1px solid var(--dv-border);
      border-radius: 999px;
      padding: 6px 10px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.18);
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
      font-size: 12px;
    }

    .dv-font-preview-bar .fp-btn {
      border: 1px solid transparent;
      background: transparent;
      color: var(--dv-muted);
      border-radius: 999px;
      padding: 5px 10px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .dv-font-preview-bar .fp-btn.active {
      background: var(--dv-pink);
      color: #ffffff;
    }
  </style>
</head>
<body data-font-preset="editorial">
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

<div class="dv-font-preview-bar" id="fontPreviewBar" aria-label="Typography preview switcher">
  <span class="fw-bold px-2" style="color:var(--dv-text);">Font:</span>
  <button type="button" class="fp-btn active" data-preset="editorial">Editorial (Newsreader + DM Sans)</button>
  <button type="button" class="fp-btn" data-preset="all-serif">All Serif (Newsreader)</button>
  <button type="button" class="fp-btn" data-preset="source-serif">Source Serif 4</button>
  <button type="button" class="fp-btn" data-preset="original">Original (Inter)</button>
</div>

<script>
  document.querySelectorAll('#fontPreviewBar .fp-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.preset;
      document.body.setAttribute('data-font-preset', preset);
      document.querySelectorAll('#fontPreviewBar .fp-btn').forEach(b => b.classList.toggle('active', b === btn));
    });
  });
</script>
<?php
require __DIR__ . '/includes/modal.php';
require __DIR__ . '/includes/footer.php';