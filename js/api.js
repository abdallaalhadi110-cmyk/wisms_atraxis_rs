/* ================= MYSQL PDO API LAYER (WITH LOCALSTORAGE FALLBACK) ================= */
function getCsrfToken() {
  return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

async function apiPost(action, payload) {
  const res = await fetch(PHP_API + '?action=' + encodeURIComponent(action), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': getCsrfToken()
    },
    body: JSON.stringify(payload)
  });
  if (res.status === 401) {
    window.location.href = 'login.php';
    return { ok: false };
  }
  return res.json();
}

async function dbReady() {
  DB_ONLINE = false;
  DB_MODE = 'local';

  if (window.location.protocol !== 'file:') {
    try {
      const r = await fetch(PHP_API + '?action=ping', { signal: AbortSignal.timeout(1500) });
      if (r.ok) {
        const text = await r.text();
        if (text.trim().startsWith('{')) {
          const j = JSON.parse(text);
          if (j.ok && j.mode === 'mysql') {
            DB_ONLINE = true;
            DB_MODE = 'mysql';
            if (j.user && j.user.full_name) {
              window.activeClinicianName = j.user.full_name;
              window.activeUserRole = j.user.role || window.activeUserRole || 'Doctor';
            }
            if (j.permissions && typeof j.permissions === 'object') {
              window.userPermissions = j.permissions;
            }
          }
        }
      }
    } catch (e) {}
  }

  const badge = document.getElementById('dbStatusBadge');
  if (badge) {
    const label = DB_MODE === 'mysql' ? 'Online: MySQL DB' : 'Offline: localStorage';
    badge.classList.remove('is-connecting', 'is-online', 'is-offline');
    badge.classList.add(DB_MODE === 'mysql' ? 'is-online' : 'is-offline');
    badge.title = label;
    badge.setAttribute('aria-label', label);
    const labelEl = badge.querySelector('.dv-db-label');
    if (labelEl) labelEl.textContent = label;
  }
}

function notifyDbStatus() {
  if (DB_MODE === 'mysql') {
    showToast('Connected to MySQL database (atraxix_rehab via PDO)');
  } else {
    showToast('Offline mode - data saved in browser localStorage');
  }
}

async function dbGetPatients() {
  if (DB_MODE === 'mysql') {
    try {
      const r = await fetch(PHP_API + '?action=load');
      if (r.status === 401) {
        window.location.href = 'login.php';
        return [];
      }
      const j = await r.json();
      if (j.ok && j.data) {
        if (Array.isArray(j.data.patients)) sakinaPatients = j.data.patients;
        if (Array.isArray(j.data.appointments)) sakinaAppointments = j.data.appointments;
        if (Array.isArray(j.data.treatmentPlans)) sakinaTreatmentPlans = j.data.treatmentPlans;
        if (j.data.audit && typeof j.data.audit === 'object') sakinaAudit = j.data.audit;
        if (Array.isArray(j.data.fields) && j.data.fields.length) patientFields = j.data.fields;
        if (j.data.patientFiles && typeof j.data.patientFiles === 'object') sakinaPatientFiles = j.data.patientFiles;
        if (Array.isArray(j.data.flowHistory) && j.data.flowHistory.length >= 2) {
          localStorage.setItem('sakina_stock_pts', JSON.stringify(j.data.flowHistory));
        }
        return sakinaPatients;
      }
    } catch (e) {
      showToast('Failed to load records from MySQL');
    }
  }
  return sakinaPatients;
}

async function dbSavePatient(data) {
  const name = (data.name || '').trim();
  const id = data.id || ('#SK-' + String(Math.floor(10000 + Math.random() * 89999)));
  const initials = name.split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'P';
  const pt = { id, initials, lastVisit: 'Today', status: 'Active', ...data, name };

  if (DB_MODE === 'mysql') {
    const j = await apiPost('save_patient', pt);
    if (j.ok && j.data) {
      sakinaPatients.unshift(j.data);
      persistAll();
      return j.data;
    }
  }
  sakinaPatients.unshift(pt);
  persistAll();
  return pt;
}

async function dbUpdatePatient(pid, data) {
  const p = sakinaPatients.find(x => x.id === pid);
  if (!p) return null;
  Object.assign(p, data);
  if (data.name) {
    p.initials = data.name.split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'P';
  }
  if (DB_MODE === 'mysql') {
    await apiPost('save_patient', p);
  }
  persistAll();
  return p;
}

async function dbDeletePatient(pid) {
  if (DB_MODE === 'mysql') {
    await apiPost('delete_patient', { id: pid });
  }
  sakinaPatients = sakinaPatients.filter(x => x.id !== pid);
  sakinaAppointments = sakinaAppointments.filter(a => a.patientId !== pid);
  sakinaTreatmentPlans = sakinaTreatmentPlans.filter(t => t.patientId !== pid);
  delete sakinaPatientFiles[pid];
  persistAll();
}

async function dbUploadPatientFile(pid, file, category = 'document', customName = '', replaceExistingPhoto = false) {
  if (DB_MODE !== 'mysql') {
    return { ok: false, error: 'MySQL database must be online to store files' };
  }
  const fd = new FormData();
  fd.append('patientId', pid);
  fd.append('category', category);
  if (replaceExistingPhoto && category === 'photo') {
    fd.append('replaceExistingPhoto', '1');
  }
  const cleanCustomName = String(customName || '').trim();
  if (cleanCustomName) {
    fd.append('fileName', cleanCustomName);
  }
  fd.append('file', file);

  const res = await fetch(PHP_API + '?action=upload_file', {
    method: 'POST',
    headers: { 'X-CSRF-Token': getCsrfToken() },
    body: fd
  });
  if (res.status === 401) {
    window.location.href = 'login.php';
    return { ok: false, error: 'Authentication required' };
  }
  const j = await res.json();
  if (j.ok && j.file) {
    if (!Array.isArray(sakinaPatientFiles[pid])) sakinaPatientFiles[pid] = [];
    if (Array.isArray(j.replacedPhotoIds) && j.replacedPhotoIds.length) {
      const removedSet = new Set(j.replacedPhotoIds.map(Number));
      sakinaPatientFiles[pid] = sakinaPatientFiles[pid].filter(f => !removedSet.has(Number(f.id)));
    }
    sakinaPatientFiles[pid].unshift(j.file);
  }
  return j;
}

async function dbRenamePatientFile(pid, fileId, newName) {
  const clean = String(newName || '').trim();
  if (!clean) return { ok: false, error: 'Document name cannot be empty' };
  if (DB_MODE === 'mysql') {
    const j = await apiPost('rename_file', { id: fileId, name: clean });
    if (!j.ok) return j;
  }
  if (Array.isArray(sakinaPatientFiles[pid])) {
    const item = sakinaPatientFiles[pid].find(f => Number(f.id) === Number(fileId));
    if (item) item.name = clean;
  }
  return { ok: true, name: clean };
}

async function dbDeletePatientFile(pid, fileId) {
  if (DB_MODE === 'mysql') {
    const j = await apiPost('delete_file', { id: fileId });
    if (!j.ok) return j;
  }
  if (Array.isArray(sakinaPatientFiles[pid])) {
    sakinaPatientFiles[pid] = sakinaPatientFiles[pid].filter(f => Number(f.id) !== Number(fileId));
  }
  return { ok: true };
}

async function dbSaveAppointment(apt) {
  if (DB_MODE === 'mysql') {
    return apiPost('save_appointment', apt);
  }
  return { ok: true, id: apt.id };
}

async function dbDeleteAppointment(aid) {
  if (DB_MODE === 'mysql') {
    return apiPost('delete_appointment', { id: aid });
  }
  return { ok: true };
}

async function dbSaveTreatment(tp) {
  if (DB_MODE === 'mysql') {
    return apiPost('save_treatment', tp);
  }
  return { ok: true, id: tp.id };
}

async function dbDeleteTreatment(tid) {
  if (DB_MODE === 'mysql') {
    return apiPost('delete_treatment', { id: tid });
  }
  return { ok: true };
}

async function dbSaveAudit(pid, entry) {
  if (DB_MODE === 'mysql') {
    try {
      await apiPost('save_audit', { patientId: pid, ...entry });
    } catch (e) {}
  }
}

async function dbSaveFields(fields) {
  if (DB_MODE === 'mysql') {
    try {
      await apiPost('save_fields', { fields: fields });
    } catch (e) {}
  }
}

async function dbRecordFlow(count) {
  if (DB_MODE === 'mysql') {
    try {
      await apiPost('record_flow', { count: count });
    } catch (e) {}
  }
}
