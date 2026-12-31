<?php
declare(strict_types=1);

require __DIR__ . '/config/db.php';
require __DIR__ . '/config/auth.php';

$action = isset($_GET['action']) ? (string)$_GET['action'] : 'ping';

if (!in_array($action, ['export_csv', 'get_file'], true)) {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
}

function jsonResponse(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array {
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw ?: '', true);
    if (!is_array($decoded)) {
        jsonResponse(['ok' => false, 'error' => 'Invalid JSON payload'], 400);
    }
    return $decoded;
}

function checkWriteCsrf(): void {
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!verifyCsrf($token)) {
        jsonResponse(['ok' => false, 'error' => 'Invalid CSRF token'], 403);
    }
}

$STANDARD_PATIENT_MAP = [
    'id'                 => 'id',
    'name'               => 'name',
    'initials'           => 'initials',
    'phone'              => 'phone',
    'program'            => 'program',
    'risk'               => 'risk',
    'status'             => 'status',
    'lastVisit'          => 'last_visit',
    'email'              => 'email',
    'emergency'          => 'emergency',
    'address'            => 'address',
    'visitReason'        => 'visit_reason',
    'diagnosis'          => 'diagnosis',
    'nextAppointment'    => 'next_appointment',
    'substanceUsed'      => 'substance_used',
    'currentMedications' => 'current_medications',
    'notes'              => 'notes',
];

function rowToPatient(array $row): array {
    $pt = [
        'id'                 => $row['id'],
        'name'               => $row['name'],
        'initials'           => $row['initials'],
        'phone'              => $row['phone'],
        'program'            => $row['program'],
        'risk'               => $row['risk'],
        'status'             => $row['status'],
        'lastVisit'          => $row['last_visit'],
        'email'              => $row['email'],
        'emergency'          => $row['emergency'],
        'address'            => $row['address'],
        'visitReason'        => $row['visit_reason'] ?? '',
        'diagnosis'          => $row['diagnosis'],
        'nextAppointment'    => $row['next_appointment'],
        'substanceUsed'      => $row['substance_used'],
        'currentMedications' => $row['current_medications'],
        'notes'              => $row['notes'] ?? '',
        'createdAt'          => substr((string)($row['created_at'] ?? ''), 0, 10),
    ];
    if (!empty($row['custom_data'])) {
        $extra = json_decode((string)$row['custom_data'], true);
        if (is_array($extra)) {
            foreach ($extra as $k => $v) {
                if (!array_key_exists($k, $pt)) {
                    $pt[$k] = $v;
                }
            }
        }
    }
    return $pt;
}

try {
    $pdo = getDB();

    $sanitizeAttachmentName = static function (string $raw): string {
        $clean = preg_replace('/[\x00-\x1F\x7F\/\\\\]+/', ' ', $raw);
        $clean = trim((string)preg_replace('/\s+/', ' ', (string)$clean));
        if ($clean === '') {
            return '';
        }
        return function_exists('mb_substr') ? mb_substr($clean, 0, 200, 'UTF-8') : substr($clean, 0, 200);
    };

    $ensureFilesSchema = static function (PDO $db): void {
        static $checked = false;
        if ($checked) {
            return;
        }
        $db->exec(
            'CREATE TABLE IF NOT EXISTS `patient_files` (
               `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
               `patient_id` VARCHAR(32) NOT NULL,
               `file_category` VARCHAR(32) NOT NULL DEFAULT \'document\',
               `file_name` VARCHAR(255) NOT NULL,
               `mime_type` VARCHAR(120) NOT NULL DEFAULT \'application/octet-stream\',
               `file_size` INT UNSIGNED NOT NULL DEFAULT 0,
               `uploaded_by` VARCHAR(120) NOT NULL DEFAULT \'Admin\',
               `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
               PRIMARY KEY (`id`),
               KEY `idx_pf_patient` (`patient_id`),
               KEY `idx_pf_category` (`file_category`),
               CONSTRAINT `fk_patient_files_patient`
                 FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`)
                 ON DELETE CASCADE ON UPDATE CASCADE
             ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
        $db->exec(
            'CREATE TABLE IF NOT EXISTS `patient_file_chunks` (
               `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
               `file_id` INT UNSIGNED NOT NULL,
               `chunk_index` INT UNSIGNED NOT NULL DEFAULT 0,
               `chunk_data` MEDIUMBLOB NOT NULL,
               PRIMARY KEY (`id`),
               KEY `idx_pfc_file` (`file_id`, `chunk_index`),
               CONSTRAINT `fk_patient_file_chunks_file`
                 FOREIGN KEY (`file_id`) REFERENCES `patient_files` (`id`)
                 ON DELETE CASCADE ON UPDATE CASCADE
             ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );
        $checked = true;
    };

    /* ---- PING ---- */
    if ($action === 'ping') {
        $pdo->query('SELECT 1');
        $user = currentUser();
        jsonResponse([
            'ok' => true,
            'mode' => 'mysql',
            'authenticated' => $user !== null,
            'user' => $user,
            'permissions' => currentPermissions(),
        ]);
    }

    // All remaining endpoints require an authenticated session
    $user = requireApiAuth();

    /* ---- LOAD ALL STATE ---- */
    if ($action === 'load') {
        $patients = array_map(
            'rowToPatient',
            $pdo->query('SELECT * FROM patients ORDER BY created_at DESC')->fetchAll()
        );

        $appointments = [];
        foreach ($pdo->query('SELECT * FROM appointments ORDER BY appt_date ASC, appt_time ASC')->fetchAll() as $r) {
            $appointments[] = [
                'id'          => $r['id'],
                'patientId'   => $r['patient_id'],
                'patientName' => $r['patient_name'],
                'type'        => $r['type'],
                'date'        => $r['appt_date'],
                'time'        => $r['appt_time'],
                'provider'    => $r['provider'],
                'status'      => $r['status'],
                'notes'       => $r['notes'] ?? '',
            ];
        }

        $treatmentPlans = [];
        foreach ($pdo->query('SELECT * FROM treatment_plans ORDER BY created_at DESC')->fetchAll() as $r) {
            $treatmentPlans[] = [
                'id'            => $r['id'],
                'patientId'     => $r['patient_id'],
                'patientName'   => $r['patient_name'],
                'program'       => $r['program'],
                'startDate'     => $r['start_date'],
                'reviewDate'    => $r['review_date'],
                'goals'         => $r['goals'] ?? '',
                'interventions' => $r['interventions'] ?? '',
                'progress'      => (int)$r['progress'],
            ];
        }

        $audit = [];
        foreach ($pdo->query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 300')->fetchAll() as $r) {
            $pid = (string)$r['patient_id'];
            if (!isset($audit[$pid])) {
                $audit[$pid] = [];
            }
            $audit[$pid][] = [
                'at'     => $r['created_at_label'] ?: $r['created_at'],
                'user'   => $r['performed_by'],
                'action' => $r['action_name'],
                'detail' => $r['detail'],
            ];
        }

        $fields = [];
        foreach ($pdo->query('SELECT * FROM custom_fields ORDER BY sort_order ASC')->fetchAll() as $r) {
            $opts = json_decode((string)($r['options_json'] ?? '[]'), true);
            $fields[] = [
                'key'         => $r['field_key'],
                'label'       => $r['label'],
                'type'        => $r['field_type'],
                'section'     => $r['section_id'],
                'placeholder' => $r['placeholder'],
                'options'     => is_array($opts) ? $opts : [],
                'required'    => (bool)$r['is_required'],
                'fullWidth'   => (bool)$r['full_width'],
            ];
        }

        $flowRows = $pdo->query('SELECT patient_count FROM flow_history ORDER BY id DESC LIMIT 30')->fetchAll();
        $flowHistory = array_reverse(array_map(static fn($r) => (int)$r['patient_count'], $flowRows));
        if (count($flowHistory) < 2) {
            $flowHistory = [0, 0, 0, 0, 0, 0, count($patients)];
        }

        $ensureFilesSchema($pdo);
        $filesByPatient = [];
        $fileRows = $pdo->query(
            'SELECT id, patient_id, file_category, file_name, mime_type, file_size, uploaded_by, created_at
             FROM patient_files ORDER BY id DESC'
        )->fetchAll();
        foreach ($fileRows as $fr) {
            $pid = (string)$fr['patient_id'];
            if (!isset($filesByPatient[$pid])) {
                $filesByPatient[$pid] = [];
            }
            $filesByPatient[$pid][] = [
                'id'         => (int)$fr['id'],
                'patientId'  => $pid,
                'category'   => (string)$fr['file_category'],
                'name'       => (string)$fr['file_name'],
                'mime'       => (string)$fr['mime_type'],
                'size'       => (int)$fr['file_size'],
                'uploadedBy' => (string)$fr['uploaded_by'],
                'uploadedAt' => substr((string)$fr['created_at'], 0, 16),
                'url'        => 'api.php?action=get_file&id=' . (int)$fr['id'],
            ];
        }

        jsonResponse([
            'ok' => true,
            'data' => [
                'patients'       => $patients,
                'appointments'   => $appointments,
                'treatmentPlans' => $treatmentPlans,
                'audit'          => (object)$audit,
                'fields'         => $fields,
                'flowHistory'    => $flowHistory,
                'patientFiles'   => (object)$filesByPatient,
            ],
        ]);
    }

    /* ---- SAVE (INSERT OR UPDATE) PATIENT ---- */
    if ($action === 'save_patient' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        checkWriteCsrf();
        $body = readJsonBody();
        $name = trim((string)($body['name'] ?? ''));
        if ($name === '') {
            jsonResponse(['ok' => false, 'error' => 'Patient name is required'], 400);
        }

        $id = trim((string)($body['id'] ?? ''));
        if ($id === '') {
            $id = '#SK-' . random_int(10000, 99999);
        }

        $parts = preg_split('/\s+/', $name);
        $initials = '';
        foreach (array_slice($parts ?: [], 0, 2) as $part) {
            $initials .= strtoupper(substr($part, 0, 1));
        }
        if ($initials === '') {
            $initials = 'P';
        }

        $customData = [];
        $ignoredMetaKeys = ['createdAt' => true, 'photoUrl' => true];
        foreach ($body as $k => $v) {
            if (!isset($STANDARD_PATIENT_MAP[$k]) && !isset($ignoredMetaKeys[$k])) {
                $customData[$k] = $v;
            }
        }

        $stmt = $pdo->prepare(
            'INSERT INTO patients
              (id, name, initials, phone, program, risk, status, last_visit, email, emergency,
               address, visit_reason, diagnosis, next_appointment, substance_used, current_medications, notes, custom_data)
             VALUES
              (:id, :name, :initials, :phone, :program, :risk, :status, :last_visit, :email, :emergency,
               :address, :visit_reason, :diagnosis, :next_appointment, :substance_used, :current_medications, :notes, :custom_data)
             ON DUPLICATE KEY UPDATE
              name = VALUES(name),
              initials = VALUES(initials),
              phone = VALUES(phone),
              program = VALUES(program),
              risk = VALUES(risk),
              status = VALUES(status),
              last_visit = VALUES(last_visit),
              email = VALUES(email),
              emergency = VALUES(emergency),
              address = VALUES(address),
              visit_reason = VALUES(visit_reason),
              diagnosis = VALUES(diagnosis),
              next_appointment = VALUES(next_appointment),
              substance_used = VALUES(substance_used),
              current_medications = VALUES(current_medications),
              notes = VALUES(notes),
              custom_data = VALUES(custom_data)'
        );

        $stmt->execute([
            ':id'                  => $id,
            ':name'                => $name,
            ':initials'            => $initials,
            ':phone'               => (string)($body['phone'] ?? ''),
            ':program'             => (string)($body['program'] ?? 'Mental Health'),
            ':risk'                => (string)($body['risk'] ?? 'Medium'),
            ':status'              => (string)($body['status'] ?? 'Active'),
            ':last_visit'          => (string)($body['lastVisit'] ?? 'Today'),
            ':email'               => (string)($body['email'] ?? ''),
            ':emergency'           => (string)($body['emergency'] ?? ''),
            ':address'             => (string)($body['address'] ?? ''),
            ':visit_reason'        => (string)($body['visitReason'] ?? ''),
            ':diagnosis'           => (string)($body['diagnosis'] ?? 'Unspecified'),
            ':next_appointment'    => (string)($body['nextAppointment'] ?? ''),
            ':substance_used'      => (string)($body['substanceUsed'] ?? ''),
            ':current_medications' => (string)($body['currentMedications'] ?? ''),
            ':notes'               => (string)($body['notes'] ?? ''),
            ':custom_data'         => json_encode($customData, JSON_UNESCAPED_SLASHES),
        ]);

        $sel = $pdo->prepare('SELECT * FROM patients WHERE id = ?');
        $sel->execute([$id]);
        $saved = $sel->fetch();
        jsonResponse(['ok' => true, 'data' => $saved ? rowToPatient($saved) : $body]);
    }

    /* ---- DELETE PATIENT ---- */
    if ($action === 'delete_patient' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireAdminApi();
        checkWriteCsrf();
        $body = readJsonBody();
        $id = trim((string)($body['id'] ?? ''));
        if ($id === '') {
            jsonResponse(['ok' => false, 'error' => 'Patient ID required'], 400);
        }
        $stmt = $pdo->prepare('DELETE FROM patients WHERE id = ?');
        $stmt->execute([$id]);
        jsonResponse(['ok' => true]);
    }

    /* ---- SAVE APPOINTMENT ---- */
    if ($action === 'save_appointment' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        checkWriteCsrf();
        $body = readJsonBody();
        $id = trim((string)($body['id'] ?? ('APT-' . time())));
        $stmt = $pdo->prepare(
            'INSERT INTO appointments (id, patient_id, patient_name, type, appt_date, appt_time, provider, status, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               type = VALUES(type), appt_date = VALUES(appt_date), appt_time = VALUES(appt_time),
               provider = VALUES(provider), status = VALUES(status), notes = VALUES(notes)'
        );
        $stmt->execute([
            $id,
            (string)($body['patientId'] ?? ''),
            (string)($body['patientName'] ?? ''),
            (string)($body['type'] ?? 'Follow-up Session'),
            (string)($body['date'] ?? date('Y-m-d')),
            (string)($body['time'] ?? '09:00'),
            (string)($body['provider'] ?? $user['full_name']),
            (string)($body['status'] ?? 'Confirmed'),
            (string)($body['notes'] ?? ''),
        ]);
        jsonResponse(['ok' => true, 'id' => $id]);
    }

    /* ---- DELETE APPOINTMENT ---- */
    if ($action === 'delete_appointment' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireAdminApi();
        checkWriteCsrf();
        $body = readJsonBody();
        $id = trim((string)($body['id'] ?? ''));
        $stmt = $pdo->prepare('DELETE FROM appointments WHERE id = ?');
        $stmt->execute([$id]);
        jsonResponse(['ok' => true]);
    }

    /* ---- SAVE TREATMENT PLAN ---- */
    if ($action === 'save_treatment' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        checkWriteCsrf();
        $body = readJsonBody();
        $id = trim((string)($body['id'] ?? ('TP-' . time())));
        $stmt = $pdo->prepare(
            'INSERT INTO treatment_plans (id, patient_id, patient_name, program, start_date, review_date, goals, interventions, progress)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               patient_id = VALUES(patient_id), patient_name = VALUES(patient_name),
               program = VALUES(program), start_date = VALUES(start_date), review_date = VALUES(review_date),
               goals = VALUES(goals), interventions = VALUES(interventions), progress = VALUES(progress)'
        );
        $progress = max(0, min(100, (int)($body['progress'] ?? 35)));
        $stmt->execute([
            $id,
            (string)($body['patientId'] ?? ''),
            (string)($body['patientName'] ?? ''),
            (string)($body['program'] ?? 'Addiction Treatment'),
            (string)($body['startDate'] ?? ''),
            (string)($body['reviewDate'] ?? ''),
            (string)($body['goals'] ?? ''),
            (string)($body['interventions'] ?? ''),
            $progress,
        ]);
        jsonResponse(['ok' => true, 'id' => $id, 'progress' => $progress]);
    }

    /* ---- DELETE TREATMENT PLAN ---- */
    if ($action === 'delete_treatment' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireAdminApi();
        checkWriteCsrf();
        $body = readJsonBody();
        $id = trim((string)($body['id'] ?? ''));
        if ($id === '') {
            jsonResponse(['ok' => false, 'error' => 'Treatment plan ID required'], 400);
        }
        $stmt = $pdo->prepare('DELETE FROM treatment_plans WHERE id = ?');
        $stmt->execute([$id]);
        jsonResponse(['ok' => true]);
    }

    /* ---- SAVE AUDIT LOG ---- */
    if ($action === 'save_audit' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        checkWriteCsrf();
        $body = readJsonBody();
        $stmt = $pdo->prepare(
            'INSERT INTO audit_logs (patient_id, action_name, detail, performed_by, created_at_label)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            (string)($body['patientId'] ?? ''),
            (string)($body['action'] ?? ''),
            (string)($body['detail'] ?? ''),
            (string)($body['user'] ?? $user['full_name']),
            (string)($body['at'] ?? date('Y-m-d H:i')),
        ]);
        jsonResponse(['ok' => true]);
    }

    /* ---- SAVE CUSTOM FIELDS SCHEMA ---- */
    if ($action === 'save_fields' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireAdminApi();
        checkWriteCsrf();
        $body = readJsonBody();
        $fields = $body['fields'] ?? null;
        if (!is_array($fields) || empty($fields)) {
            jsonResponse(['ok' => false, 'error' => 'Fields array required'], 400);
        }

        $pdo->beginTransaction();
        try {
            $pdo->exec('DELETE FROM custom_fields');
            $ins = $pdo->prepare(
                'INSERT INTO custom_fields
                  (field_key, label, field_type, section_id, placeholder, options_json, is_required, full_width, sort_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $order = 1;
            foreach ($fields as $f) {
                $ins->execute([
                    (string)($f['key'] ?? ('field_' . $order)),
                    (string)($f['label'] ?? 'Field'),
                    (string)($f['type'] ?? 'text'),
                    (string)($f['section'] ?? 'quick'),
                    (string)($f['placeholder'] ?? ''),
                    json_encode(is_array($f['options'] ?? null) ? $f['options'] : [], JSON_UNESCAPED_SLASHES),
                    !empty($f['required']) ? 1 : 0,
                    !empty($f['fullWidth']) ? 1 : 0,
                    $order++,
                ]);
            }
            $pdo->commit();
            jsonResponse(['ok' => true]);
        } catch (Throwable $txErr) {
            $pdo->rollBack();
            throw $txErr;
        }
    }

    /* ---- UPLOAD PATIENT FILE (PHOTO OR DOCUMENT) TO MYSQL ---- */
    if ($action === 'upload_file' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        checkWriteCsrf();
        $ensureFilesSchema($pdo);

        $pid = trim((string)($_POST['patientId'] ?? ''));
        $category = trim((string)($_POST['category'] ?? 'document')) === 'photo' ? 'photo' : 'document';
        if ($pid === '') {
            jsonResponse(['ok' => false, 'error' => 'Patient ID is required'], 400);
        }

        $chk = $pdo->prepare('SELECT id FROM patients WHERE id = ? LIMIT 1');
        $chk->execute([$pid]);
        if (!$chk->fetch()) {
            jsonResponse(['ok' => false, 'error' => 'Patient not found'], 404);
        }

        if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
            jsonResponse(['ok' => false, 'error' => 'No file received'], 400);
        }

        $f = $_FILES['file'];
        if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            jsonResponse(['ok' => false, 'error' => 'File upload failed (code ' . (int)$f['error'] . ')'], 400);
        }

        $tmpPath = (string)($f['tmp_name'] ?? '');
        $size = (int)($f['size'] ?? 0);
        if ($tmpPath === '' || !is_uploaded_file($tmpPath) || $size <= 0) {
            jsonResponse(['ok' => false, 'error' => 'Invalid uploaded file'], 400);
        }
        if ($size > 8 * 1024 * 1024) {
            jsonResponse(['ok' => false, 'error' => 'File exceeds 8 MB limit'], 400);
        }

        $origName = basename((string)($f['name'] ?? 'file'));
        $customName = $sanitizeAttachmentName((string)($_POST['fileName'] ?? ''));
        $fallbackName = $sanitizeAttachmentName($origName) ?: 'attachment';
        $fileName = $customName !== '' ? $customName : $fallbackName;
        $ext = strtolower((string)pathinfo($origName, PATHINFO_EXTENSION));

        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime = $finfo ? (string)finfo_file($finfo, $tmpPath) : 'application/octet-stream';
        if ($finfo) {
            finfo_close($finfo);
        }

        $photoMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        $docMimes = [
            'application/pdf',
            'image/jpeg', 'image/png', 'image/webp', 'image/gif',
            'text/plain', 'text/csv',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ];
        if ($mime === 'application/zip' && in_array($ext, ['docx', 'xlsx'], true)) {
            $mime = $ext === 'docx'
                ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        }

        if ($category === 'photo' && !in_array($mime, $photoMimes, true)) {
            jsonResponse(['ok' => false, 'error' => 'Patient photo must be JPG, PNG, WEBP, or GIF'], 400);
        }
        if ($category === 'document' && !in_array($mime, $docMimes, true)) {
            jsonResponse(['ok' => false, 'error' => 'Unsupported document type: ' . $mime], 400);
        }

        $bytes = file_get_contents($tmpPath);
        if ($bytes === false) {
            jsonResponse(['ok' => false, 'error' => 'Could not read uploaded file'], 500);
        }

        $pdo->beginTransaction();
        try {
            $replacedPhotoIds = [];
            $replacePhoto = ($category === 'photo' && !empty($_POST['replaceExistingPhoto']));
            if ($replacePhoto) {
                $oldStmt = $pdo->prepare('SELECT id FROM patient_files WHERE patient_id = ? AND file_category = ?');
                $oldStmt->execute([$pid, 'photo']);
                $replacedPhotoIds = array_map('intval', $oldStmt->fetchAll(PDO::FETCH_COLUMN));
            }

            $insMeta = $pdo->prepare(
                'INSERT INTO patient_files (patient_id, file_category, file_name, mime_type, file_size, uploaded_by)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $insMeta->execute([$pid, $category, $fileName, $mime, $size, $user['full_name']]);
            $fileId = (int)$pdo->lastInsertId();

            $chunkSize = 524288;
            $insChunk = $pdo->prepare(
                'INSERT INTO patient_file_chunks (file_id, chunk_index, chunk_data) VALUES (?, ?, ?)'
            );
            $len = strlen($bytes);
            $chunkIdx = 0;
            for ($offset = 0; $offset < $len; $offset += $chunkSize) {
                $part = substr($bytes, $offset, $chunkSize);
                $insChunk->bindValue(1, $fileId, PDO::PARAM_INT);
                $insChunk->bindValue(2, $chunkIdx++, PDO::PARAM_INT);
                $insChunk->bindValue(3, $part, PDO::PARAM_LOB);
                $insChunk->execute();
            }

            if ($replacedPhotoIds) {
                $delPlaceholders = implode(',', array_fill(0, count($replacedPhotoIds), '?'));
                $delOld = $pdo->prepare("DELETE FROM patient_files WHERE id IN ($delPlaceholders) AND patient_id = ? AND file_category = 'photo'");
                $delOld->execute([...$replacedPhotoIds, $pid]);
            }

            $pdo->commit();
            jsonResponse([
                'ok' => true,
                'replacedPhotoIds' => $replacedPhotoIds,
                'file' => [
                    'id'         => $fileId,
                    'patientId'  => $pid,
                    'category'   => $category,
                    'name'       => $fileName,
                    'mime'       => $mime,
                    'size'       => $size,
                    'uploadedBy' => (string)$user['full_name'],
                    'uploadedAt' => date('Y-m-d H:i'),
                    'url'        => 'api.php?action=get_file&id=' . $fileId,
                ],
            ]);
        } catch (Throwable $upErr) {
            $pdo->rollBack();
            throw $upErr;
        }
    }

    /* ---- GET / STREAM PATIENT FILE FROM MYSQL ---- */
    if ($action === 'get_file') {
        $ensureFilesSchema($pdo);
        $fileId = (int)($_GET['id'] ?? 0);
        if ($fileId <= 0) {
            http_response_code(400);
            exit('Invalid file ID');
        }
        $metaStmt = $pdo->prepare('SELECT file_name, mime_type, file_size FROM patient_files WHERE id = ? LIMIT 1');
        $metaStmt->execute([$fileId]);
        $meta = $metaStmt->fetch();
        if (!$meta) {
            http_response_code(404);
            exit('File not found');
        }

        $inlineTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf', 'text/plain'];
        $forceDownload = !empty($_GET['download']);
        $mime = (string)$meta['mime_type'];
        $disp = ($forceDownload || !in_array($mime, $inlineTypes, true)) ? 'attachment' : 'inline';
        $mimeExts = [
            'application/pdf' => 'pdf',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
            'text/plain' => 'txt',
            'text/csv' => 'csv',
            'application/msword' => 'doc',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
            'application/vnd.ms-excel' => 'xls',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => 'xlsx',
        ];
        $downloadName = trim((string)$meta['file_name']) ?: ('document_' . $fileId);
        if (pathinfo($downloadName, PATHINFO_EXTENSION) === '' && isset($mimeExts[$mime])) {
            $downloadName .= '.' . $mimeExts[$mime];
        }
        $asciiName = preg_replace('/[^A-Za-z0-9._-]/', '_', $downloadName);
        if (!preg_match('/[A-Za-z0-9]/', (string)$asciiName)) {
            $asciiName = 'document_' . $fileId . (isset($mimeExts[$mime]) ? '.' . $mimeExts[$mime] : '');
        }

        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, max-age=3600');
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . (string)$meta['file_size']);
        header('Content-Disposition: ' . $disp . '; filename="' . $asciiName . '"; filename*=UTF-8\'\'' . rawurlencode($downloadName));

        $chunkStmt = $pdo->prepare('SELECT chunk_data FROM patient_file_chunks WHERE file_id = ? ORDER BY chunk_index ASC');
        $chunkStmt->execute([$fileId]);
        while ($row = $chunkStmt->fetch()) {
            echo $row['chunk_data'];
        }
        exit;
    }

    /* ---- RENAME PATIENT FILE IN MYSQL ---- */
    if ($action === 'rename_file' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        checkWriteCsrf();
        $ensureFilesSchema($pdo);
        $body = readJsonBody();
        $fileId = (int)($body['id'] ?? 0);
        $newName = $sanitizeAttachmentName((string)($body['name'] ?? ''));
        if ($fileId <= 0 || $newName === '') {
            jsonResponse(['ok' => false, 'error' => 'Valid file ID and document name are required'], 400);
        }
        $chk = $pdo->prepare('SELECT id, patient_id FROM patient_files WHERE id = ? LIMIT 1');
        $chk->execute([$fileId]);
        $existing = $chk->fetch();
        if (!$existing) {
            jsonResponse(['ok' => false, 'error' => 'File not found'], 404);
        }
        $stmt = $pdo->prepare('UPDATE patient_files SET file_name = ? WHERE id = ?');
        $stmt->execute([$newName, $fileId]);
        jsonResponse([
            'ok' => true,
            'id' => $fileId,
            'patientId' => (string)$existing['patient_id'],
            'name' => $newName,
        ]);
    }

    /* ---- DELETE PATIENT FILE FROM MYSQL ---- */
    if ($action === 'delete_file' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        requireAdminApi();
        checkWriteCsrf();
        $ensureFilesSchema($pdo);
        $body = readJsonBody();
        $fileId = (int)($body['id'] ?? 0);
        if ($fileId <= 0) {
            jsonResponse(['ok' => false, 'error' => 'File ID required'], 400);
        }
        $stmt = $pdo->prepare('DELETE FROM patient_files WHERE id = ?');
        $stmt->execute([$fileId]);
        jsonResponse(['ok' => true]);
    }

    /* ---- RECORD FLOW HISTORY POINT ---- */
    if ($action === 'record_flow' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        checkWriteCsrf();
        $body = readJsonBody();
        $count = max(0, (int)($body['count'] ?? 0));
        $stmt = $pdo->prepare('INSERT INTO flow_history (patient_count) VALUES (?)');
        $stmt->execute([$count]);
        jsonResponse(['ok' => true]);
    }

    /* ---- EXPORT CSV FROM MYSQL ---- */
    if ($action === 'export_csv') {
        requireAdminApi();
        $patients = array_map(
            'rowToPatient',
            $pdo->query('SELECT * FROM patients ORDER BY created_at DESC')->fetchAll()
        );
        $fields = $pdo->query('SELECT field_key, label FROM custom_fields ORDER BY sort_order ASC')->fetchAll();

        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="panti-wisma-ataraxis-patient-records.csv"');

        $out = fopen('php://output', 'w');
        fwrite($out, "\xEF\xBB\xBF");

        $cols = [
            ['key' => 'id', 'label' => 'File Number'],
            ['key' => 'status', 'label' => 'Status'],
            ['key' => 'lastVisit', 'label' => 'Last Visit'],
        ];
        foreach ($fields as $f) {
            $cols[] = ['key' => (string)$f['field_key'], 'label' => (string)$f['label']];
        }

        fputcsv($out, array_map(static fn($c) => $c['label'], $cols));
        foreach ($patients as $p) {
            $row = [];
            foreach ($cols as $c) {
                $val = $p[$c['key']] ?? '';
                $row[] = is_scalar($val) ? (string)$val : json_encode($val);
            }
            fputcsv($out, $row);
        }
        fclose($out);
        exit;
    }

    jsonResponse(['ok' => false, 'error' => 'Unsupported action'], 400);
} catch (Throwable $e) {
    jsonResponse(['ok' => false, 'error' => 'Database error: ' . $e->getMessage()], 500);
}
