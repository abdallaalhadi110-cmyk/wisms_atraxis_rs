/* =====================================================================
   ATRAXIX REHABILITATION CENTER - DEVINGINE TEMPLATE + PATIENT ENGINE
   Single-file, 100% English, XSS-safe, Bootstrap 5 + Chart.js
   ===================================================================== */

const DB_API = 'http://localhost:4173';
const PHP_API = 'api.php';
let DB_ONLINE = false;
let DB_MODE = 'local';

const FIELD_SECTIONS = [
  { id: 'quick',      title: 'Basic Information' },
  { id: 'contact',    title: 'Contact & Emergency Information' },
  { id: 'evaluation', title: 'Initial Evaluation' },
  { id: 'history',    title: 'Addiction History & Medications' }
];

const DEFAULT_PATIENT_FIELDS = [
  { key: 'name',               label: 'Full Name',           type: 'text',     section: 'quick',      placeholder: 'e.g., Mohamed Ahmed',       options: [], required: true,  fullWidth: false },
  { key: 'dateOfBirth',        label: 'Date of Birth',       type: 'date',     section: 'quick',      placeholder: '',                          options: [], required: false, fullWidth: false },
  { key: 'phone',              label: 'Phone Number',        type: 'tel',      section: 'quick',      placeholder: '05xxxxxxxx',                options: [], required: false, fullWidth: false },
  { key: 'program',            label: 'Program Type',        type: 'select',   section: 'quick',      placeholder: 'Select Program',            options: ['Addiction Treatment', 'Mental Health', 'Aftercare'], required: false, fullWidth: false },
  { key: 'risk',               label: 'Risk Level',          type: 'select',   section: 'quick',      placeholder: 'Select Risk Level',         options: ['Medium', 'Low', 'High'], required: false, fullWidth: false },

  { key: 'email',              label: 'Email Address',       type: 'email',    section: 'contact',    placeholder: 'name@example.com',          options: [], required: false, fullWidth: false },
  { key: 'emergency',          label: 'Emergency Contact',   type: 'text',     section: 'contact',    placeholder: 'Contact name and phone',    options: [], required: false, fullWidth: false },
  { key: 'address',            label: 'Address',             type: 'text',     section: 'contact',    placeholder: 'Street, City',              options: [], required: false, fullWidth: true  },

  { key: 'visitReason',        label: 'Reason for Visit',    type: 'textarea', section: 'evaluation', placeholder: 'Describe reason for visit', options: [], required: false, fullWidth: true  },
  { key: 'diagnosis',          label: 'Expected Diagnosis',  type: 'text',     section: 'evaluation', placeholder: 'Primary diagnosis',         options: [], required: false, fullWidth: false },
  { key: 'nextAppointment',    label: 'Next Appointment',    type: 'date',     section: 'evaluation', placeholder: '',                          options: [], required: false, fullWidth: false },

  { key: 'substanceUsed',      label: 'Substance Used',      type: 'text',     section: 'history',    placeholder: 'Specify substance if any',  options: [], required: false, fullWidth: false },
  { key: 'currentMedications', label: 'Current Medications', type: 'text',     section: 'history',    placeholder: 'List current medications',  options: [], required: false, fullWidth: false },
  { key: 'notes',              label: 'Notes',               type: 'textarea', section: 'history',    placeholder: 'Additional clinical notes', options: [], required: false, fullWidth: true  }
];

/* ================= STATE ================= */
let sakinaPatients = JSON.parse(localStorage.getItem('sakina-patients') || 'null') || [];
let sakinaAudit = JSON.parse(localStorage.getItem('sakina-audit') || '{}');
let sakinaAppointments = JSON.parse(localStorage.getItem('sakina-appointments') || 'null') || [];
let sakinaTreatmentPlans = JSON.parse(localStorage.getItem('sakina-treatment') || 'null') || [];
let sakinaPatientFiles = {};
let pendingNewPatientFiles = { photo: null, photoName: '', photoPreviewUrl: '', documents: [] };
let pendingUploadDraft = null;
let editingAttachmentState = { key: '', value: '' };
let patientFields = loadFieldSchema();
let selectedPatientId = localStorage.getItem('sakina-selected') || (sakinaPatients[0]?.id || '');

let currentQuery = '';
let currentStatusFilter = '';
let currentProgramFilter = '';
let currentAptDate = new Date();
let currentTimeframe = '1D';

let dvModalInstance = null;
let flowChart = null;
let sparkCharts = {};

/* ================= UTILITIES ================= */
function toLocalDateStr(d = new Date()) {
  const dt = d instanceof Date ? d : new Date(d);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeSearchText(val) {
  return String(val == null ? '' : val)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesSearchQuery(parts, rawQuery) {
  const qNorm = normalizeSearchText(rawQuery);
  if (!qNorm) return true;
  const rawHay = parts
    .filter(v => v != null && (typeof v === 'string' || typeof v === 'number'))
    .join(' ');
  const hayNorm = normalizeSearchText(rawHay);
  const hayCompact = hayNorm.replace(/[^a-z0-9\u0600-\u06ff]+/g, '');
  const tokens = qNorm.split(' ').filter(Boolean);
  return tokens.every(tok => {
    if (hayNorm.includes(tok)) return true;
    const tokCompact = tok.replace(/[^a-z0-9\u0600-\u06ff]+/g, '');
    return tokCompact.length > 0 && hayCompact.includes(tokCompact);
  });
}

function escapeHtml(val) {
  return String(val == null ? '' : val)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function showToast(msg, ms = 3000) {
  const el = document.getElementById('dvToast');
  if (!el) return;
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(el._tid);
  el._tid = setTimeout(() => { el.style.opacity = '0'; }, ms);
}

function persistAll() {
  localStorage.setItem('sakina-patients', JSON.stringify(sakinaPatients));
  localStorage.setItem('sakina-audit', JSON.stringify(sakinaAudit));
  localStorage.setItem('sakina-appointments', JSON.stringify(sakinaAppointments));
  localStorage.setItem('sakina-treatment', JSON.stringify(sakinaTreatmentPlans));
  localStorage.setItem('sakina-selected', selectedPatientId || '');
}

function canDo(perm) {
  if (window.userPermissions && typeof window.userPermissions === 'object') {
    return Boolean(window.userPermissions[perm]);
  }
  return false;
}

function addAudit(pid, action, detail) {
  if (!pid) return;
  if (!sakinaAudit[pid]) sakinaAudit[pid] = [];
  const entry = {
    at: new Date().toLocaleString('en-US'),
    user: window.activeClinicianName || 'Admin',
    action: action,
    detail: detail
  };
  sakinaAudit[pid].unshift(entry);
  persistAll();
  if (typeof dbSaveAudit === 'function') dbSaveAudit(pid, entry);
}

function loadFieldSchema() {
  try {
    const raw = localStorage.getItem('atraxix_devingine_fields');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_PATIENT_FIELDS));
}

function saveFieldSchema(fields) {
  patientFields = fields;
  localStorage.setItem('atraxix_devingine_fields', JSON.stringify(fields));
  if (typeof dbSaveFields === 'function') dbSaveFields(fields);
}

function getPatientFiles(pid) {
  if (!pid || !sakinaPatientFiles || typeof sakinaPatientFiles !== 'object') return [];
  return Array.isArray(sakinaPatientFiles[pid]) ? sakinaPatientFiles[pid] : [];
}

function getPatientPhoto(pid) {
  return getPatientFiles(pid).find(f => f.category === 'photo') || null;
}

function renderAvatarInner(patient) {
  if (!patient) return '-';
  const photo = getPatientPhoto(patient.id);
  if (photo && photo.url) {
    return `<img src="${escapeHtml(photo.url)}" alt="${escapeHtml(patient.name || 'Patient')}" class="dv-avatar-img" />`;
  }
  return escapeHtml(patient.initials || 'P');
}

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' KB';
  return (n / (1024 * 1024)).toFixed(1) + ' MB';
}
