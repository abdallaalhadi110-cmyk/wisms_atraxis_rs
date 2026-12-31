/* ================= PATIENT CRUD & RENDERING ================= */
function statusBadgeClass(status) {
  if (status === 'Stable') return 'dv-badge-stable';
  if (status === 'Needs Follow-up') return 'dv-badge-followup';
  if (status === 'Completed') return 'dv-badge-complete';
  return 'dv-badge-active';
}

function riskBadgeClass(risk) {
  if (risk === 'High') return 'dv-badge-high';
  if (risk === 'Low') return 'dv-badge-low';
  return 'dv-badge-medium';
}

function getPatientSearchParts(p) {
  const parts = [
    p.id, p.name, p.program, p.risk, p.status, p.diagnosis,
    p.phone, p.email, p.createdAt, p.lastVisit, p.notes,
    p.emergency, p.address, p.visitReason, p.substanceUsed, p.currentMedications
  ];
  patientFields.forEach(f => {
    if (p[f.key] != null) parts.push(p[f.key]);
  });
  getPatientFiles(p.id).forEach(f => {
    if (f && f.name) parts.push(f.name);
  });
  return parts;
}

function getFilteredPatients() {
  return sakinaPatients.filter(p => {
    const matchStatus = !currentStatusFilter || p.status === currentStatusFilter;
    const matchProg = !currentProgramFilter || p.program === currentProgramFilter;
    const matchText = matchesSearchQuery(getPatientSearchParts(p), currentQuery);
    return matchStatus && matchProg && matchText;
  });
}

function renderSearchBannerHtml(shownCount, totalCount, itemLabel, extraNote = '') {
  const q = currentQuery.trim();
  if (!q) return '';
  return `
    <div class="dv-search-banner">
      <span>Showing <strong>${shownCount}</strong> of ${totalCount} ${escapeHtml(itemLabel)} matching "<strong>${escapeHtml(q)}</strong>"${extraNote ? ' ' + escapeHtml(extraNote) : ''}</span>
      <button type="button" class="dv-chip" onclick="filterPatientsGlobal('')">Clear Search</button>
    </div>
  `;
}

function hasActivePatientFilters() {
  return Boolean(currentQuery.trim() || currentStatusFilter || currentProgramFilter);
}

function togglePatientsFilters() {
  const row = document.getElementById('patientsKeywordChips');
  const btn = document.getElementById('btnTogglePatientsFilters');
  if (!row || !btn) return;
  const isHidden = row.classList.contains('d-none');
  row.classList.toggle('d-none', !isHidden);
  row.classList.toggle('d-flex', isHidden);
  btn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
}

function renderAllTables() {
  const filtered = getFilteredPatients();
  const dashList = hasActivePatientFilters() ? filtered : filtered.slice(0, 5);

  const dashBody = document.getElementById('dashPatientRows');
  if (dashBody) {
    dashBody.innerHTML = dashList.map(p => {
      const pidEsc = escapeHtml(p.id);
      return `
      <tr class="dv-patient-row" onclick="openPreviewPatientModal('${pidEsc}')">
        <td>
          <div class="d-flex align-items-center gap-2 min-w-0">
            <div class="dv-avatar" style="width:32px;height:32px;font-size:11px;flex-shrink:0;">${renderAvatarInner(p)}</div>
            <span class="fw-bold text-truncate">${escapeHtml(p.name)}</span>
          </div>
        </td>
        <td class="text-nowrap"><span class="dv-badge ${statusBadgeClass(p.status)}">${escapeHtml(p.status || 'Active')}</span></td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn-outline-dv btn-sm" onclick="event.stopPropagation();openPreviewPatientModal('${pidEsc}')">View</button>
        </td>
      </tr>`;
    }).join('') || '<tr><td colspan="3" class="text-center text-muted py-4">No matching patient records</td></tr>';
  }

  const fullBody = document.getElementById('fullPatientRows');
  if (fullBody) {
    fullBody.innerHTML = filtered.map(p => {
      const pidEsc = escapeHtml(p.id);
      return `
      <tr class="dv-patient-row${p.id === selectedPatientId ? ' table-active' : ''}" onclick="openPreviewPatientModal('${pidEsc}')">
        <td>
          <div class="d-flex align-items-center gap-2 min-w-0">
            <div class="dv-avatar" style="width:34px;height:34px;font-size:12px;flex-shrink:0;">${renderAvatarInner(p)}</div>
            <span class="fw-bold text-truncate">${escapeHtml(p.name)}</span>
          </div>
        </td>
        <td class="text-nowrap"><span class="dv-badge ${statusBadgeClass(p.status)}">${escapeHtml(p.status || 'Active')}</span></td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn-outline-dv btn-sm" onclick="event.stopPropagation();openPreviewPatientModal('${pidEsc}')">View</button>
        </td>
      </tr>`;
    }).join('') || '<tr><td colspan="3" class="text-center text-muted py-4">No matching patient records</td></tr>';
  }

  updateDashboardMetrics();
}

function getGlobalSearchMatches(rawQuery) {
  const q = String(rawQuery || '').trim();
  if (!q) return { patients: [], appointments: [], plans: [], fields: [] };
  const patients = sakinaPatients.filter(p => matchesSearchQuery(getPatientSearchParts(p), q));
  const appointments = sakinaAppointments.filter(a =>
    matchesSearchQuery([a.id, a.patientId, a.patientName, a.type, a.date, a.time, a.provider, a.status, a.notes], q)
  );
  const plans = sakinaTreatmentPlans.filter(tp => {
    const st = typeof getTreatmentStatus === 'function' ? getTreatmentStatus(tp).label : '';
    return matchesSearchQuery([tp.id, tp.patientId, tp.patientName, tp.program, tp.goals, tp.interventions, tp.startDate, tp.reviewDate, st], q);
  });
  const fields = canDo('manageFields') ? patientFields.filter(f => {
    const secTitle = (FIELD_SECTIONS.find(s => s.id === f.section) || {}).title || '';
    return matchesSearchQuery([f.key, f.label, f.type, secTitle, f.placeholder, ...(f.options || [])], q);
  }) : [];
  return { patients, appointments, plans, fields };
}

function hideGlobalSearchDropdown() {
  ['globalSearchResults', 'mobileSearchResults'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('d-none');
      el.innerHTML = '';
    }
  });
}

function openSearchPatient(pid) {
  hideGlobalSearchDropdown();
  selectPatient(pid, true);
}

function openSearchAppointment(aid) {
  const apt = sakinaAppointments.find(a => a.id === aid);
  hideGlobalSearchDropdown();
  if (apt && apt.date) {
    const parsed = new Date(apt.date + 'T12:00:00');
    if (!Number.isNaN(parsed.getTime())) currentAptDate = parsed;
  }
  switchView('appointments');
}

function openSearchView(viewId) {
  hideGlobalSearchDropdown();
  switchView(viewId);
}

function renderGlobalSearchDropdown(inputEl) {
  const targetId = inputEl && inputEl.id === 'mobileTopSearch' ? 'mobileSearchResults' : 'globalSearchResults';
  const box = document.getElementById(targetId);
  if (!box) return;
  const q = currentQuery.trim();
  if (!q) {
    box.classList.add('d-none');
    box.innerHTML = '';
    return;
  }

  const m = getGlobalSearchMatches(q);
  const totalMatches = m.patients.length + m.appointments.length + m.plans.length + m.fields.length;
  if (!totalMatches) {
    box.innerHTML = `<div class="dv-search-empty">No results found for "<strong>${escapeHtml(q)}</strong>"</div>`;
    box.classList.remove('d-none');
    return;
  }

  const sections = [];
  if (m.patients.length) {
    sections.push(`
      <div class="dv-search-group-title">Patients (${m.patients.length})</div>
      ${m.patients.slice(0, 5).map(p => `
        <button type="button" class="dv-search-item" onclick="openSearchPatient('${escapeHtml(p.id)}')">
          <div class="min-w-0">
            <div class="fw-semibold small text-truncate">${escapeHtml(p.name)}</div>
            <div class="text-muted" style="font-size:11px;">${escapeHtml(p.id)} &bull; ${escapeHtml(p.program || 'Unspecified')}</div>
          </div>
          <span class="dv-badge ${statusBadgeClass(p.status)} flex-shrink-0">${escapeHtml(p.status || 'Active')}</span>
        </button>
      `).join('')}
    `);
  }
  if (m.appointments.length) {
    sections.push(`
      <div class="dv-search-group-title">Appointments (${m.appointments.length})</div>
      ${m.appointments.slice(0, 4).map(a => `
        <button type="button" class="dv-search-item" onclick="openSearchAppointment('${escapeHtml(a.id)}')">
          <div class="min-w-0">
            <div class="fw-semibold small text-truncate">${escapeHtml(a.patientName)} - ${escapeHtml(a.type)}</div>
            <div class="text-muted" style="font-size:11px;">${escapeHtml(a.date)} ${escapeHtml(a.time || '')}</div>
          </div>
          <span class="dv-badge ${typeof appointmentBadgeClass === 'function' ? appointmentBadgeClass(a.status) : 'dv-badge-active'} flex-shrink-0">${escapeHtml(a.status)}</span>
        </button>
      `).join('')}
    `);
  }
  if (m.plans.length) {
    sections.push(`
      <div class="dv-search-group-title">Treatment Plans (${m.plans.length})</div>
      ${m.plans.slice(0, 4).map(tp => `
        <button type="button" class="dv-search-item" onclick="openSearchView('treatment')">
          <div class="min-w-0">
            <div class="fw-semibold small text-truncate">${escapeHtml(tp.patientName)} - ${escapeHtml(tp.program)}</div>
            <div class="text-muted" style="font-size:11px;">${escapeHtml(tp.goals || 'Treatment plan')}</div>
          </div>
          <span class="fw-bold small flex-shrink-0">${Math.max(0, Math.min(100, Math.round(Number(tp.progress) || 0)))}%</span>
        </button>
      `).join('')}
    `);
  }
  if (m.fields.length) {
    sections.push(`
      <div class="dv-search-group-title">Form Fields (${m.fields.length})</div>
      ${m.fields.slice(0, 3).map(f => `
        <button type="button" class="dv-search-item" onclick="openSearchView('settings')">
          <div class="min-w-0">
            <div class="fw-semibold small text-truncate">${escapeHtml(f.label)}</div>
            <div class="text-muted" style="font-size:11px;">${escapeHtml(f.key)} &bull; ${escapeHtml(f.type)}</div>
          </div>
        </button>
      `).join('')}
    `);
  }

  box.innerHTML = sections.join('') + `
    <div class="dv-search-footer">
      <button type="button" class="dv-chip" onclick="filterPatientsGlobal('')">Clear Search</button>
    </div>
  `;
  box.classList.remove('d-none');
}

function onGlobalSearchKey(event, inputEl) {
  if (event.key === 'Escape') {
    const boxId = inputEl && inputEl.id === 'mobileTopSearch' ? 'mobileSearchResults' : 'globalSearchResults';
    const box = document.getElementById(boxId);
    if (box && !box.classList.contains('d-none')) {
      hideGlobalSearchDropdown();
    } else if (currentQuery) {
      filterPatientsGlobal('');
    }
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    const q = currentQuery.trim();
    if (!q) return;
    const m = getGlobalSearchMatches(q);
    if (m.patients.length) openSearchPatient(m.patients[0].id);
    else if (m.appointments.length) openSearchAppointment(m.appointments[0].id);
    else if (m.plans.length) openSearchView('treatment');
    else if (m.fields.length) openSearchView('settings');
    else showToast('No results found for "' + q + '"');
  }
}

function filterPatientsGlobal(q, sourceInput = null) {
  currentQuery = q || '';
  ['globalTopSearch', 'mobileTopSearch', 'dashSearch', 'patientsSearch'].forEach(id => {
    const el = document.getElementById(id);
    if (el && el.value !== currentQuery) el.value = currentQuery;
  });
  renderAllTables();
  if (typeof renderAppointments === 'function') renderAppointments();
  if (typeof renderTreatmentPlans === 'function') renderTreatmentPlans();
  if (typeof renderFieldManagerTable === 'function') renderFieldManagerTable();
  if (sourceInput) {
    renderGlobalSearchDropdown(sourceInput);
  } else if (!currentQuery.trim()) {
    hideGlobalSearchDropdown();
  }
}

function filterByStatus(val) {
  currentStatusFilter = val || '';
  renderAllTables();
}

function filterByProgram(val) {
  currentProgramFilter = val || '';
  renderAllTables();
}

function setPatientKeyword(kw) {
  currentStatusFilter = '';
  currentProgramFilter = '';
  const sf = document.getElementById('dashStatusFilter');
  const pf = document.getElementById('patientsProgramFilter');
  if (sf) sf.value = '';
  if (pf) pf.value = '';
  filterPatientsGlobal(kw);
}

function selectPatient(pid, navigateToRecords) {
  const p = sakinaPatients.find(x => x.id === pid);
  if (navigateToRecords) switchView('patients');

  const setTxt = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  const mount = document.getElementById('detailedRecordFormMount');
  const badge = document.getElementById('detailedRecordBadge');
  const emptyNote = document.getElementById('detailedRecordEmptyNote');
  const saveBtn = document.getElementById('btnSaveDetailedRecord');

  if (!p) {
    editingAttachmentState = { key: '', value: '' };
    if (pendingUploadDraft && pendingUploadDraft.pid) clearPendingUploadDraft();
    selectedPatientId = '';
    setTxt('detailAvatar', '-');
    setTxt('detailName', 'No patient selected');
    setTxt('detailFileNo', 'File No. -');
    setTxt('detailProgram', '-');
    setTxt('detailRisk', '-');
    setTxt('detailClinician', '-');
    setTxt('detailRegistered', '-');
    setTxt('detailAttachmentsCount', '-');
    setTxt('detailNextSession', '-');
    if (badge) badge.textContent = 'No patient selected';
    if (emptyNote) emptyNote.style.display = 'block';
    if (saveBtn) saveBtn.style.display = 'none';
    if (mount) mount.innerHTML = buildSectionedFormHtml({}, 'detailRec', true);
    renderAuditList('');
    return;
  }

  if (selectedPatientId !== pid) {
    editingAttachmentState = { key: '', value: '' };
    if (pendingUploadDraft && pendingUploadDraft.pid !== pid) clearPendingUploadDraft();
  }
  selectedPatientId = pid;
  persistAll();

  const av = document.getElementById('detailAvatar');
  if (av) av.innerHTML = renderAvatarInner(p);
  setTxt('detailName', p.name);
  setTxt('detailFileNo', 'File No. ' + p.id);
  setTxt('detailProgram', p.program || 'Unspecified');
  setTxt('detailRisk', p.risk || 'Medium');
  setTxt('detailClinician', window.activeClinicianName || 'Admin');
  setTxt('detailRegistered', p.createdAt || 'Today');
  const cnt = getPatientFiles(p.id).length;
  setTxt('detailAttachmentsCount', cnt === 1 ? '1 file' : cnt + ' files');
  setTxt('detailNextSession', p.nextAppointment || 'Upcoming follow-up');

  if (badge) badge.textContent = p.name + ' (' + p.id + ')';
  if (emptyNote) emptyNote.style.display = 'none';
  if (saveBtn) saveBtn.style.display = 'inline-block';
  if (mount) mount.innerHTML = buildSectionedFormHtml(p, 'detailRec', false);

  renderAuditList(pid);
  renderAllTables();
  if (navigateToRecords) {
    openPreviewPatientModal(pid);
  }
}

async function saveDetailedRecord() {
  const p = sakinaPatients.find(x => x.id === selectedPatientId);
  if (!p) return;
  const updates = collectFormValues(document.getElementById('detailedRecordFormMount'));
  if (!updates.name) updates.name = p.name;
  await dbUpdatePatient(p.id, updates);
  addAudit(p.id, 'Edit Record', 'Updated fields in Detailed Medical Record');
  selectPatient(p.id, false);
  showToast('Medical record saved for ' + updates.name);
}

function buildAuditRowsHtml(pid) {
  const logs = sakinaAudit[pid] || [];
  if (!logs.length) {
    return '<div class="text-muted small py-2">No edits recorded yet</div>';
  }
  return logs.slice(0, 20).map(x => `
    <div class="d-flex justify-content-between align-items-center gap-2 p-2 mb-2 rounded-3" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
      <div class="min-w-0">
        <div class="fw-bold small">${escapeHtml(x.action)}</div>
        <div class="text-muted text-truncate" style="font-size:11.5px;">${escapeHtml(x.detail)} - ${escapeHtml(x.user)}</div>
      </div>
      <span class="badge text-bg-light border flex-shrink-0">${escapeHtml(x.at)}</span>
    </div>
  `).join('');
}

function renderAuditList(pid) {
  const html = buildAuditRowsHtml(pid);
  const wrap = document.getElementById('patientAuditList');
  if (wrap) wrap.innerHTML = html;

  const modalAudit = document.getElementById('patientPreview_auditMount');
  if (modalAudit && modalAudit.getAttribute('data-pid') === pid) {
    modalAudit.innerHTML = html;
    const tabCnt = document.getElementById('patientPreview_auditTabCount');
    if (tabCnt) tabCnt.textContent = String((sakinaAudit[pid] || []).length);
  }
}

function revokeUploadDraftPreviews(draft) {
  if (!draft || !Array.isArray(draft.items)) return;
  draft.items.forEach(item => {
    if (item && item.previewUrl) {
      try { URL.revokeObjectURL(item.previewUrl); } catch (_) {}
    }
  });
}

function clearPendingUploadDraft() {
  revokeUploadDraftPreviews(pendingUploadDraft);
  pendingUploadDraft = null;
}

function sanitizeDraftFileName(raw) {
  return String(raw || '').replace(/[\x00-\x1F\x7F\\/]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
}

function updatePendingUploadDraftName(idx, value) {
  if (!pendingUploadDraft || !pendingUploadDraft.items?.[idx]) return;
  pendingUploadDraft.items[idx].name = String(value ?? '');
}

function removePendingUploadDraftItem(idx) {
  if (!pendingUploadDraft || pendingUploadDraft.submitting) return;
  const item = pendingUploadDraft.items?.[idx];
  if (item?.previewUrl) {
    try { URL.revokeObjectURL(item.previewUrl); } catch (_) {}
  }
  const pid = pendingUploadDraft.pid || '';
  pendingUploadDraft.items.splice(idx, 1);
  if (!pendingUploadDraft.items.length) {
    pendingUploadDraft = null;
  }
  refreshAttachmentMounts(pid);
}

function onPendingUploadDraftKey(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    submitPendingUploadDraft();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    cancelPendingUploadDraft();
  }
}

function cancelPendingUploadDraft() {
  if (!pendingUploadDraft || pendingUploadDraft.submitting) return;
  const pid = pendingUploadDraft.pid || '';
  clearPendingUploadDraft();
  refreshAttachmentMounts(pid);
}

function commitPendingDraftToNewPatientQueue() {
  if (!pendingUploadDraft || pendingUploadDraft.pid) return false;
  const draft = pendingUploadDraft;
  const items = Array.isArray(draft.items) ? draft.items : [];
  if (!items.length) return false;

  if (draft.category === 'photo') {
    const item = items[0];
    const finalName = sanitizeDraftFileName(item.name) || sanitizeDraftFileName(item.file.name) || 'photo';
    if (pendingNewPatientFiles.photoPreviewUrl && pendingNewPatientFiles.photoPreviewUrl !== item.previewUrl) {
      try { URL.revokeObjectURL(pendingNewPatientFiles.photoPreviewUrl); } catch (_) {}
    }
    pendingNewPatientFiles.photo = item.file;
    pendingNewPatientFiles.photoName = finalName;
    pendingNewPatientFiles.photoPreviewUrl = item.previewUrl || URL.createObjectURL(item.file);
    pendingUploadDraft = null;
  } else {
    items.forEach(item => {
      const finalName = sanitizeDraftFileName(item.name) || sanitizeDraftFileName(item.file.name) || 'document';
      pendingNewPatientFiles.documents.push({ file: item.file, name: finalName });
    });
    clearPendingUploadDraft();
  }
  return true;
}

async function submitPendingUploadDraft() {
  if (!pendingUploadDraft || pendingUploadDraft.submitting) return;
  const draft = pendingUploadDraft;
  const pid = draft.pid || '';
  const prefix = draft.prefix || '';
  const category = draft.category === 'photo' ? 'photo' : 'document';
  const items = Array.isArray(draft.items) ? draft.items : [];
  if (!items.length) return;

  for (let i = 0; i < items.length; i++) {
    const inp = document.getElementById(`${prefix}_uploadDraftName_${i}`);
    const rawVal = inp ? inp.value : items[i].name;
    const cleaned = sanitizeDraftFileName(rawVal);
    items[i].name = cleaned;
    if (!cleaned) {
      showToast(category === 'photo' ? 'Please enter a photo name' : 'Please enter a document name');
      inp?.focus();
      return;
    }
  }

  if (!pid) {
    commitPendingDraftToNewPatientQueue();
    refreshAttachmentMounts('');
    showToast(category === 'photo' ? 'Photo ready to save' : (items.length === 1 ? 'Document ready to save' : items.length + ' documents ready to save'));
    return;
  }

  draft.submitting = true;
  refreshAttachmentMounts(pid);

  let uploaded = 0;
  const failedItems = [];
  const previousPhotoIds = category === 'photo'
    ? getPatientFiles(pid).filter(f => f.category === 'photo').map(f => Number(f.id))
    : [];
  for (const item of items) {
    const cleanName = sanitizeDraftFileName(item.name);
    const shouldReplace = category === 'photo' && previousPhotoIds.length > 0;
    let res = null;
    try {
      res = await dbUploadPatientFile(pid, item.file, category, cleanName, shouldReplace);
    } catch (err) {
      res = { ok: false, error: err?.message || ('Failed to upload ' + cleanName) };
    }
    if (res && res.ok) {
      uploaded++;
      if (shouldReplace) {
        addAudit(pid, 'Replace Photo', res.file?.name || cleanName);
      } else {
        addAudit(pid, category === 'photo' ? 'Upload Photo' : 'Upload Document', res.file?.name || cleanName);
      }
      if (item.previewUrl) {
        try { URL.revokeObjectURL(item.previewUrl); } catch (_) {}
      }
    } else {
      failedItems.push(item);
      showToast(res?.error || ('Failed to upload ' + cleanName));
    }
  }

  if (failedItems.length) {
    draft.items = failedItems;
    draft.submitting = false;
  } else {
    pendingUploadDraft = null;
  }

  refreshAttachmentMounts(pid);
  if (uploaded > 0) {
    renderAllTables();
    renderAuditList(pid);
    showToast(uploaded === 1 ? 'File saved to MySQL database' : uploaded + ' files saved to MySQL database');
  }
}

function resetPendingNewPatientFiles() {
  if (pendingNewPatientFiles?.photoPreviewUrl) {
    try { URL.revokeObjectURL(pendingNewPatientFiles.photoPreviewUrl); } catch (_) {}
  }
  pendingNewPatientFiles = { photo: null, photoName: '', photoPreviewUrl: '', documents: [] };
  if (pendingUploadDraft && !pendingUploadDraft.pid) {
    clearPendingUploadDraft();
  }
  editingAttachmentState = { key: '', value: '' };
}

function getAttachmentCurrentName(rowKey, pid) {
  if (rowKey.startsWith('saved_')) {
    const fileId = Number(rowKey.slice(6));
    const f = getPatientFiles(pid).find(x => Number(x.id) === fileId);
    return f ? f.name : '';
  }
  if (rowKey === 'queued_photo') {
    return pendingNewPatientFiles?.photoName || pendingNewPatientFiles?.photo?.name || '';
  }
  if (rowKey.startsWith('queued_doc_')) {
    const idx = Number(rowKey.slice(11));
    const doc = pendingNewPatientFiles?.documents?.[idx];
    return doc?.name || doc?.file?.name || '';
  }
  return '';
}

function startAttachmentRename(rowKey, pid, prefix) {
  editingAttachmentState = { key: rowKey, value: getAttachmentCurrentName(rowKey, pid), prefix: prefix || '' };
  refreshAttachmentMounts(pid);
  const inp = document.getElementById(prefix + '_renameInput_' + rowKey);
  if (inp) {
    inp.focus();
    inp.select();
  }
}

function cancelAttachmentRename(pid) {
  editingAttachmentState = { key: '', value: '', prefix: '' };
  refreshAttachmentMounts(pid);
}

function onAttachmentRenameKey(event, rowKey, pid, prefix) {
  if (event.key === 'Enter') {
    event.preventDefault();
    saveAttachmentRename(rowKey, pid, prefix);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    cancelAttachmentRename(pid);
  }
}

async function saveAttachmentRename(rowKey, pid, prefix) {
  const inp = document.getElementById(prefix + '_renameInput_' + rowKey);
  const cleaned = String(inp?.value || '').replace(/[\\/]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    showToast('Please enter a document name');
    inp?.focus();
    return;
  }

  if (!pid) {
    if (rowKey === 'queued_photo' && pendingNewPatientFiles?.photo) {
      pendingNewPatientFiles.photoName = cleaned;
    } else if (rowKey.startsWith('queued_doc_')) {
      const idx = Number(rowKey.slice(11));
      if (pendingNewPatientFiles?.documents?.[idx]) {
        pendingNewPatientFiles.documents[idx].name = cleaned;
      }
    }
    editingAttachmentState = { key: '', value: '' };
    refreshAttachmentMounts('');
    showToast('Document name updated');
    return;
  }

  if (!rowKey.startsWith('saved_')) return;
  const fileId = Number(rowKey.slice(6));
  const oldName = getAttachmentCurrentName(rowKey, pid);
  if (oldName === cleaned) {
    cancelAttachmentRename(pid);
    return;
  }

  const res = await dbRenamePatientFile(pid, fileId, cleaned);
  if (res && res.ok) {
    editingAttachmentState = { key: '', value: '' };
    addAudit(pid, 'Rename File', (oldName || 'Document') + ' -> ' + res.name);
    refreshAttachmentMounts(pid);
    renderAuditList(pid);
    showToast('Document renamed');
  } else {
    showToast(res?.error || 'Could not rename document');
  }
}

function refreshAttachmentMounts(pid) {
  const p = pid ? sakinaPatients.find(x => x.id === pid) : {};
  ['detailRec', 'editPt', 'newPt'].forEach(prefix => {
    const mount = document.getElementById(prefix + '_attachmentsMount');
    if (!mount) return;
    if (prefix === 'newPt' && pid) return;
    if (prefix !== 'newPt' && pid !== selectedPatientId && prefix === 'detailRec') return;
    mount.outerHTML = buildPatientAttachmentsHtml(p || {}, prefix, !pid && prefix !== 'newPt');
  });

  const previewWrap = document.getElementById('patientPreview_attachmentsWrap');
  if (previewWrap && (previewWrap.getAttribute('data-pid') || '') === pid) {
    previewWrap.innerHTML = buildPatientAttachmentsHtml(p || {}, 'patientPreview', false);
    const filesCnt = getPatientFiles(pid).length;
    const filesTabCnt = document.getElementById('patientPreview_filesTabCount');
    if (filesTabCnt) filesTabCnt.textContent = String(filesCnt);
    const avEl = document.getElementById('patientPreview_avatar');
    if (avEl && p) avEl.innerHTML = renderAvatarInner(p);
  }

  if (pid && pid === selectedPatientId) {
    const av = document.getElementById('detailAvatar');
    if (av && p) av.innerHTML = renderAvatarInner(p);
    const attEl = document.getElementById('detailAttachmentsCount');
    if (attEl) {
      const cnt = getPatientFiles(pid).length;
      attEl.textContent = cnt === 1 ? '1 file' : cnt + ' files';
    }
  }
}

async function onPatientFilePicked(pid, category, inputEl, prefix) {
  const rawFiles = Array.from(inputEl?.files || []);
  if (!rawFiles.length) return;

  const chosen = category === 'photo' ? rawFiles.slice(0, 1) : rawFiles;
  clearPendingUploadDraft();
  editingAttachmentState = { key: '', value: '' };
  pendingUploadDraft = {
    pid: pid || '',
    prefix: prefix || '',
    category: category === 'photo' ? 'photo' : 'document',
    submitting: false,
    items: chosen.map(file => {
      const isImg = category === 'photo' || (file.type || '').startsWith('image/');
      return {
        file,
        name: file.name,
        previewUrl: isImg ? URL.createObjectURL(file) : ''
      };
    })
  };
  inputEl.value = '';
  refreshAttachmentMounts(pid || '');
  const firstInp = document.getElementById(`${prefix}_uploadDraftName_0`);
  if (firstInp) {
    firstInp.focus();
    firstInp.select();
  }
}

async function removePatientAttachment(pid, fileId, prefix) {
  if (!canDo('deleteFiles')) {
    showToast('Admin permission required');
    return;
  }
  if (!confirm('Delete this file from the database?')) return;
  const target = getPatientFiles(pid).find(f => Number(f.id) === Number(fileId));
  const res = await dbDeletePatientFile(pid, fileId);
  if (res && res.ok) {
    if (target) addAudit(pid, 'Delete File', target.name);
    refreshAttachmentMounts(pid);
    renderAllTables();
    renderAuditList(pid);
    showToast('File removed from MySQL database');
  } else {
    showToast(res?.error || 'Could not delete file');
  }
}

function removePendingPatientFile(category, idx, prefix) {
  if (category === 'photo') {
    if (editingAttachmentState.key === 'queued_photo') {
      editingAttachmentState = { key: '', value: '' };
    }
    if (pendingNewPatientFiles.photoPreviewUrl) {
      try { URL.revokeObjectURL(pendingNewPatientFiles.photoPreviewUrl); } catch (_) {}
    }
    pendingNewPatientFiles.photo = null;
    pendingNewPatientFiles.photoName = '';
    pendingNewPatientFiles.photoPreviewUrl = '';
  } else if (idx >= 0) {
    if (editingAttachmentState.key && editingAttachmentState.key.startsWith('queued_doc_')) {
      editingAttachmentState = { key: '', value: '' };
    }
    pendingNewPatientFiles.documents.splice(idx, 1);
  }
  refreshAttachmentMounts('');
}

function openNewPatientModal() {
  resetPendingNewPatientFiles();
  const body = `
    <p class="small text-muted mb-3">Enter basic patient information first, then expand additional sections or attach photo &amp; documents.</p>
    <div id="newPatientModalForm">${buildSectionedFormHtml({}, 'newPt', false)}</div>
  `;
  const footer = `
    <button type="button" class="btn-danger-dv" data-bs-dismiss="modal">Cancel</button>
    <button type="button" class="btn-save-dv" onclick="submitNewPatient()">Save Patient Data</button>
  `;
  openModal('Add New Patient', body, footer);
}

async function submitNewPatient() {
  const values = collectFormValues(document.getElementById('newPatientModalForm'));
  if (!values.name) {
    showToast('Please enter patient full name');
    return;
  }
  const payload = {
    ...values,
    program: values.program || 'Mental Health',
    risk: values.risk || 'Medium',
    diagnosis: values.diagnosis || 'Unspecified'
  };
  if (pendingUploadDraft && !pendingUploadDraft.pid && pendingUploadDraft.prefix === 'newPt') {
    commitPendingDraftToNewPatientQueue();
  }
  const pt = await dbSavePatient(payload);
  addAudit(pt.id, 'Create Record', 'New patient file created');

  const queuedPhoto = pendingNewPatientFiles?.photo;
  const queuedPhotoName = pendingNewPatientFiles?.photoName || '';
  const queuedDocs = Array.isArray(pendingNewPatientFiles?.documents) ? [...pendingNewPatientFiles.documents] : [];
  if (queuedPhoto) {
    const r = await dbUploadPatientFile(pt.id, queuedPhoto, 'photo', queuedPhotoName);
    if (r?.ok) addAudit(pt.id, 'Upload Photo', r.file?.name || queuedPhotoName || queuedPhoto.name);
  }
  for (const doc of queuedDocs) {
    const docFile = doc?.file || doc;
    const docName = doc?.name || docFile.name;
    const r = await dbUploadPatientFile(pt.id, docFile, 'document', docName);
    if (r?.ok) addAudit(pt.id, 'Upload Document', r.file?.name || docName);
  }
  resetPendingNewPatientFiles();

  recordFlowPoint('add');
  hideModal();
  selectPatient(pt.id, false);
  renderAllTables();
  showToast('Patient added: ' + pt.name + ' (' + pt.id + ')');
}

function switchPreviewTab(tab) {
  ['details', 'files', 'audit'].forEach(key => {
    const panel = document.getElementById('patientPreview_panel_' + key);
    const btn = document.getElementById('patientPreview_tab_' + key);
    const isActive = key === tab;
    if (panel) panel.classList.toggle('d-none', !isActive);
    if (btn) {
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    }
  });
}

async function confirmPreviewDelete(pid) {
  hideModal();
  await deletePatient(pid);
}

function openPreviewPatientModal(pid, initialTab = 'details') {
  const p = sakinaPatients.find(x => x.id === pid);
  if (!p) { showToast('Select a patient first'); return; }
  if (selectedPatientId !== pid) {
    editingAttachmentState = { key: '', value: '' };
    if (pendingUploadDraft && pendingUploadDraft.pid !== pid) clearPendingUploadDraft();
    selectedPatientId = pid;
    persistAll();
    renderAllTables();
  }
  const pidEsc = escapeHtml(p.id);
  const logs = sakinaAudit[p.id] || [];
  const files = getPatientFiles(p.id);
  const rows = patientFields.map(f => `
    <tr>
      <td class="text-muted fw-semibold" style="width:38%;">${escapeHtml(f.label)}</td>
      <td>${escapeHtml(p[f.key] || 'Not recorded')}</td>
    </tr>
  `).join('');

  const body = `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 p-3 rounded-3" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
      <div class="d-flex align-items-center gap-3 min-w-0">
        <div class="dv-avatar dv-preview-avatar" id="patientPreview_avatar">${renderAvatarInner(p)}</div>
        <div class="min-w-0">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="fw-bold fs-5 text-truncate">${escapeHtml(p.name)}</span>
            <span class="dv-badge ${statusBadgeClass(p.status)}">${escapeHtml(p.status || 'Active')}</span>
          </div>
          <div class="small text-muted mt-1">${pidEsc} &bull; ${escapeHtml(p.program || 'Unspecified')} &bull; Registered ${escapeHtml(p.createdAt || 'Today')}</div>
        </div>
      </div>
    </div>

    <div class="dv-preview-tabs mb-3" role="tablist" aria-label="Patient record sections">
      <button type="button" id="patientPreview_tab_details" class="dv-preview-tab${initialTab === 'details' ? ' active' : ''}" role="tab" aria-selected="${initialTab === 'details' ? 'true' : 'false'}" onclick="switchPreviewTab('details')">Details</button>
      <button type="button" id="patientPreview_tab_files" class="dv-preview-tab${initialTab === 'files' ? ' active' : ''}" role="tab" aria-selected="${initialTab === 'files' ? 'true' : 'false'}" onclick="switchPreviewTab('files')">Files (<span id="patientPreview_filesTabCount">${files.length}</span>)</button>
      <button type="button" id="patientPreview_tab_audit" class="dv-preview-tab${initialTab === 'audit' ? ' active' : ''}" role="tab" aria-selected="${initialTab === 'audit' ? 'true' : 'false'}" onclick="switchPreviewTab('audit')">Edit Log (<span id="patientPreview_auditTabCount">${logs.length}</span>)</button>
    </div>

    <div id="patientPreview_panel_details"${initialTab === 'details' ? '' : ' class="d-none"'}>
      <div class="table-responsive">
        <table class="table table-sm dv-table mb-0">
          <tbody>
            <tr><td class="text-muted fw-semibold">File Number</td><td><span class="dv-file-id-inline">${pidEsc}</span></td></tr>
            <tr><td class="text-muted fw-semibold">Registered Date</td><td>${escapeHtml(p.createdAt || 'Today')}</td></tr>
            <tr><td class="text-muted fw-semibold">Status</td><td><span class="dv-badge ${statusBadgeClass(p.status)}">${escapeHtml(p.status || 'Active')}</span></td></tr>
            ${rows}
          </tbody>
        </table>
      </div>
    </div>

    <div id="patientPreview_panel_files"${initialTab === 'files' ? '' : ' class="d-none"'}>
      <div id="patientPreview_attachmentsWrap" data-pid="${pidEsc}">${buildPatientAttachmentsHtml(p, 'patientPreview', false)}</div>
    </div>

    <div id="patientPreview_panel_audit"${initialTab === 'audit' ? '' : ' class="d-none"'}>
      <div id="patientPreview_auditMount" data-pid="${pidEsc}">${buildAuditRowsHtml(p.id)}</div>
    </div>
  `;
  const footer = `
    <button type="button" class="btn-outline-dv" data-bs-dismiss="modal">Close</button>
    ${canDo('deletePatients') ? `<button type="button" class="btn-danger-dv" onclick="confirmPreviewDelete('${pidEsc}')">Delete</button>` : ''}
    <button type="button" class="btn-pink" onclick="openEditPatientModal('${pidEsc}')">Edit</button>
  `;
  openModal('Patient Details', body, footer);
}

function openEditPatientModal(pid) {
  const p = sakinaPatients.find(x => x.id === pid);
  if (!p) { showToast('Select a patient first'); return; }
  const statusSelect = `
    <div class="col-12 col-md-6">
      <label for="editPt_status" class="form-label small fw-semibold mb-1">Status</label>
      <select id="editPt_status" class="form-select form-select-sm">
        <option value="Active"${p.status === 'Active' ? ' selected' : ''}>Active</option>
        <option value="Stable"${p.status === 'Stable' ? ' selected' : ''}>Stable</option>
        <option value="Needs Follow-up"${p.status === 'Needs Follow-up' ? ' selected' : ''}>Needs Follow-up</option>
        <option value="Completed"${p.status === 'Completed' ? ' selected' : ''}>Completed</option>
      </select>
    </div>
  `;
  const body = `
    <div id="editPatientModalForm">
      <div class="row g-3">
        ${patientFields.map(f => buildFieldHtml(f, p[f.key], 'editPt', false)).join('')}
        ${statusSelect}
      </div>
    </div>
  `;
  const footer = `
    <button type="button" class="btn-danger-dv" data-bs-dismiss="modal">Cancel</button>
    <button type="button" class="btn-save-dv" onclick="submitEditPatient('${escapeHtml(p.id)}')">Save Changes</button>
  `;
  openModal('Edit Patient Data', body, footer);
}

async function submitEditPatient(pid) {
  const p = sakinaPatients.find(x => x.id === pid);
  if (!p) return;
  const updates = collectFormValues(document.getElementById('editPatientModalForm'));
  if (!updates.name) updates.name = p.name;
  updates.status = document.getElementById('editPt_status')?.value || p.status || 'Active';
  await dbUpdatePatient(pid, updates);
  addAudit(pid, 'Edit Data', 'Patient data updated');
  hideModal();
  selectPatient(pid, false);
  renderAllTables();
  openPreviewPatientModal(pid, 'details');
  showToast('Patient changes saved');
}

async function deletePatient(pid) {
  if (!canDo('deletePatients')) {
    showToast('Admin permission required');
    return;
  }
  const p = sakinaPatients.find(x => x.id === pid);
  if (!p) { showToast('No patient selected'); return; }
  if (!confirm('Confirm discharge / deletion of record for ' + p.name + '?')) return;
  const res = await dbDeletePatient(pid);
  if (res && res.ok === false) {
    showToast(res.error || 'Could not delete patient');
    return;
  }
  recordFlowPoint('remove');
  selectedPatientId = sakinaPatients[0]?.id || '';
  selectPatient(selectedPatientId, false);
  renderAllTables();
  if (typeof renderAppointments === 'function') renderAppointments();
  if (typeof renderTreatmentPlans === 'function') renderTreatmentPlans();
  showToast('Patient discharged (-1)');
}

function simulateDischarge() {
  if (!sakinaPatients.length) {
    showToast('No patients available to discharge');
    return;
  }
  const activeFirst = [...sakinaPatients].sort((a, b) => {
    const aAct = (a.status === 'Active' || a.status === 'Needs Follow-up') ? 0 : 1;
    const bAct = (b.status === 'Active' || b.status === 'Needs Follow-up') ? 0 : 1;
    return aAct - bAct;
  });
  const defaultPid = (selectedPatientId && sakinaPatients.some(p => p.id === selectedPatientId))
    ? selectedPatientId
    : activeFirst[0].id;
  const opts = activeFirst.map(p =>
    `<option value="${escapeHtml(p.id)}"${p.id === defaultPid ? ' selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.id)}) - ${escapeHtml(p.status || 'Active')}</option>`
  ).join('');
  const body = `
    <div class="mb-3">
      <label class="form-label small fw-semibold" for="dischargePatientSelect">Select Patient</label>
      <select id="dischargePatientSelect" class="form-select form-select-sm">${opts}</select>
    </div>
    <div class="small text-muted">Choose <strong>Mark Completed</strong> to preserve the medical record and update recovery stats, or <strong>Delete Record</strong> to remove it permanently.</div>
  `;
  const footer = `
    <button type="button" class="btn-outline-dv" data-bs-dismiss="modal">Cancel</button>
    ${canDo('deletePatients') ? '<button type="button" class="btn-danger-dv" onclick="confirmDischargeDelete()">Delete Record</button>' : ''}
    <button type="button" class="btn-save-dv" onclick="confirmDischargeMarkCompleted()">Mark Completed</button>
  `;
  openModal('Discharge Patient', body, footer);
}

async function confirmDischargeMarkCompleted() {
  const pid = document.getElementById('dischargePatientSelect')?.value || '';
  const p = sakinaPatients.find(x => x.id === pid);
  if (!p) return;
  await dbUpdatePatient(pid, { status: 'Completed' });
  addAudit(pid, 'Discharge', 'Marked patient status as Completed');
  hideModal();
  selectPatient(pid, false);
  renderAllTables();
  showToast('Patient marked as completed: ' + p.name);
}

async function confirmDischargeDelete() {
  const pid = document.getElementById('dischargePatientSelect')?.value || '';
  if (!pid) return;
  hideModal();
  await deletePatient(pid);
}
