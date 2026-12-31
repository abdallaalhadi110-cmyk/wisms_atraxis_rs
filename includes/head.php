<!doctype html>
<html lang="en" dir="ltr" data-bs-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="csrf-token" content="<?php echo htmlspecialchars($csrf ?? '', ENT_QUOTES, 'UTF-8'); ?>" />
  <title>PANTI WISMA ATARAXIS | Patient Records Dashboard</title>
  <link rel="icon" type="image/png" href="images/clinic-logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
  <link rel="stylesheet" href="css/style.css?v=20261226e">
  <?php if (!empty($authUser)): ?>
  <script>
    window.activeClinicianName = <?php echo json_encode((string)($authUser['full_name'] ?? 'Admin'), JSON_UNESCAPED_UNICODE); ?>;
    window.activeUserRole = <?php echo json_encode((string)($authUser['role'] ?? 'Doctor'), JSON_UNESCAPED_UNICODE); ?>;
    window.userPermissions = <?php echo json_encode(currentPermissions(), JSON_UNESCAPED_UNICODE); ?>;
  </script>
  <?php endif; ?>
</head>
<body>
