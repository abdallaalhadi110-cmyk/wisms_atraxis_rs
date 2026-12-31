/* ================= APPOINTMENTS ================= */
function openAppointmentModal() {
  if (!sakinaPatients.length) {
    showToast('Add a patient first before booking an appointment');
    openNewPatientModal();
    return;
  }
  const opts = sakinaPatients.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (${escapeHtml(p.id)})</option>`).join('');
  const body = `
    <div class="row g-3">
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold">Patient</label>
        <select id="aptPatient" class="form-select form-select-sm">${opts}</select>
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold">Appointment Type</label>
        <select id="aptType" class="form-select form-select-sm">
          <option>Follow-up Session</option>
          <option>Initial Assessment</option>
          <option>Group Session</option>
          <option>Emergency</option>
        </select>
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold">Date</label>
        <input type="date" id="aptDate" class="form-control form-control-sm" value="${toLocalDateStr()}" />
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold">Time</label>
        <input type="time" id="aptTime" class="form-control form-control-sm" value="09:00" />
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold">Provider</label>
        <input type="text" id="aptProvider" class="form-control form-control-sm" value="${escapeHtml(window.activeClinicianName || 'Admin')}" />
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold">Appointment Status</label>
        <select id="aptStatus" class="form-select form-select-sm">
          <option>Confirmed</option>
          <option>Pending Confirmation</option>
          <option>Completed</option>
          <option>Cancelled</option>
        </select>
      </div>
      <div class="col-12">
        <label class="form-label small fw-semibold">Notes</label>
        <textarea id="aptNotes" class="form-control form-control-sm" rows="2" placeholder="Add appointment notes"></textarea>
      </div>
    </div>
  `;
  const footer = `
    <button type="button" class="btn-danger-dv" data-bs-dismiss="modal">Cancel</button>
    <button type="button" class="btn-save-dv" onclick="submitAppointment()">Save Appointment</button>
  `;
  openModal('Book New Appointment', body, footer);
}

async function submitAppointment() {
  const pid = document.getElementById('aptPatient').value;
  const pt = sakinaPatients.find(x => x.id === pid);
  const apt = {
    id: 'APT-' + Date.now(),
    patientId: pid,
    patientName: pt ? pt.name : 'Patient',
    type: document.getElementById('aptType').value,
    date: document.getElementById('aptDate').value,
    time: document.getElementById('aptTime').value,
    provider: document.getElementById('aptProvider').value,
    status: document.getElementById('aptStatus').value,
    notes: document.getElementById('aptNotes').value
  };
  sakinaAppointments.push(apt);
  if (typeof dbSaveAppointment === 'function') {
    const res = await dbSaveAppointment(apt);
    if (res && res.ok === false) {
      sakinaAppointments = sakinaAppointments.filter(x => x.id !== apt.id);
      showToast(res.error || 'Could not save appointment');
      return;
    }
  }
  addAudit(pid, 'Add Appointment', apt.type + ' on ' + apt.date);
  persistAll();
  hideModal();
  renderAppointments();
  showToast('Appointment booked for ' + apt.patientName);
}

function appointmentBadgeClass(status) {
  if (status === 'Completed') return 'dv-badge-complete';
  if (status === 'Pending Confirmation') return 'dv-badge-followup';
  if (status === 'Cancelled') return 'dv-badge-high';
  return 'dv-badge-active';
}

async function markAppointmentCompleted(aid) {
  const apt = sakinaAppointments.find(x => x.id === aid);
  if (!apt || apt.status === 'Completed') return;
  const prevStatus = apt.status;
  apt.status = 'Completed';
  if (typeof dbSaveAppointment === 'function') {
    const res = await dbSaveAppointment(apt);
    if (res && res.ok === false) {
      apt.status = prevStatus;
      showToast(res.error || 'Could not update appointment');
      return;
    }
  }
  addAudit(apt.patientId, 'Complete Appointment', apt.type + ' on ' + apt.date);
  persistAll();
  renderAppointments();
  showToast('Appointment marked as completed');
}

function renderAppointments() {
  const dateStr = toLocalDateStr(currentAptDate);
  const q = currentQuery.trim();
  const heading = document.getElementById('appointmentsDateHeading');
  if (heading) {
    heading.textContent = q
      ? 'Search Results (All Dates)'
      : currentAptDate.toLocaleDateString('en-US', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
  }

  const renderList = (list, showDate, emptyMsg) => {
    if (!list.length) return `<div class="text-center text-muted py-3 small">${escapeHtml(emptyMsg)}</div>`;
    return list.map(a => {
      const canComplete = a.status !== 'Completed' && a.status !== 'Cancelled';
      const dateTag = showDate ? `<div class="text-muted" style="font-size:10px;">${escapeHtml(a.date || '')}</div>` : '';
      return `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 mb-2 rounded-3" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
        <div class="d-flex align-items-center gap-3">
          <div class="text-center px-2 py-1 rounded-2" style="background:var(--dv-surface);border:1px solid var(--dv-border);min-width:74px;">
            <div class="fw-bold small">${escapeHtml(a.time || '--')}</div>
            ${dateTag}
          </div>
          <div>
            <div class="fw-bold small">${escapeHtml(a.patientName)}</div>
            <div class="text-muted" style="font-size:11.5px;">${escapeHtml(a.type)} - ${escapeHtml(a.provider)}</div>
          </div>
        </div>
        <div class="d-flex align-items-center gap-2">
          <span class="dv-badge ${appointmentBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
          ${canComplete ? `<button type="button" class="btn-outline-dv btn-sm py-1 px-2" onclick="markAppointmentCompleted('${escapeHtml(a.id)}')" title="Mark Completed"><i class="bi bi-check2" aria-hidden="true"></i></button>` : ''}
          ${canDo('deleteAppointments') ? `<button type="button" class="btn-danger-dv btn-sm py-1 px-2" onclick="deleteAppointment('${escapeHtml(a.id)}')" title="Delete Appointment">x</button>` : ''}
        </div>
      </div>`;
    }).join('');
  };

  const matchApt = a => matchesSearchQuery(
    [a.id, a.patientId, a.patientName, a.type, a.date, a.time, a.provider, a.status, a.notes],
    q
  );
  const mainList = q
    ? sakinaAppointments.filter(matchApt).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    : sakinaAppointments.filter(a => a.date === dateStr);
  const mainWrap = document.getElementById('appointmentsList');
  if (mainWrap) {
    const banner = typeof renderSearchBannerHtml === 'function'
      ? renderSearchBannerHtml(mainList.length, sakinaAppointments.length, 'appointments', 'across all dates')
      : '';
    mainWrap.innerHTML = banner + renderList(mainList, Boolean(q), q ? 'No matching appointments found' : 'No appointments scheduled for this day');
  }

  const todayStr = toLocalDateStr();
  const todayList = sakinaAppointments.filter(a => a.date === todayStr && (!q || matchApt(a)));
  const dashWrap = document.getElementById('dashScheduleList');
  if (dashWrap) {
    dashWrap.innerHTML = renderList(todayList, false, q ? 'No matching appointments today' : 'No appointments scheduled for this day');
  }

  if (typeof updateDashboardMetrics === 'function') updateDashboardMetrics();
}

function deleteAppointment(aid) {
  if (!canDo('deleteAppointments')) {
    showToast('Admin permission required');
    return;
  }
  if (!confirm('Delete this appointment?')) return;
  sakinaAppointments = sakinaAppointments.filter(x => x.id !== aid);
  if (typeof dbDeleteAppointment === 'function') dbDeleteAppointment(aid);
  persistAll();
  renderAppointments();
  showToast('Appointment deleted');
}

function shiftAppointmentDay(delta) {
  if (delta === 0) currentAptDate = new Date();
  else currentAptDate.setDate(currentAptDate.getDate() + delta);
  renderAppointments();
}

/* ================= TREATMENT PLANS ================= */
function clampProgress(val) {
  const n = Math.round(Number(val) || 0);
  return Math.max(0, Math.min(100, n));
}

function getTreatmentStatus(tp, todayStr = toLocalDateStr()) {
  const progress = clampProgress(tp.progress);
  if (progress >= 100) return { label: 'Completed', badge: 'dv-badge-complete', color: '#1d4ed8' };
  if (tp.reviewDate && tp.reviewDate <= todayStr) return { label: 'Needs Review', badge: 'dv-badge-followup', color: '#991b1b' };
  return { label: 'Active', badge: 'dv-badge-active', color: '#ea580c' };
}

function openTreatmentModal(editId = '') {
  const existing = editId ? sakinaTreatmentPlans.find(x => x.id === editId) : null;
  if (!existing && !sakinaPatients.length) {
    showToast('Add a patient first before creating a treatment plan');
    openNewPatientModal();
    return;
  }

  const selPid = existing ? existing.patientId : (selectedPatientId || sakinaPatients[0]?.id || '');
  const opts = sakinaPatients.map(p =>
    `<option value="${escapeHtml(p.id)}"${p.id === selPid ? ' selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.id)})</option>`
  ).join('');
  const prog = existing ? existing.program : 'Addiction Treatment';
  const startDate = existing ? (existing.startDate || toLocalDateStr()) : toLocalDateStr();
  const reviewDate = existing ? (existing.reviewDate || '') : '';
  const goals = existing ? (existing.goals || '') : '';
  const interventions = existing ? (existing.interventions || '') : '';
  const progress = existing ? clampProgress(existing.progress) : 35;
  const editArg = existing ? `'${escapeHtml(existing.id)}'` : `''`;

  const body = `
    <div class="row g-3">
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold" for="tpPatient">Patient</label>
        <select id="tpPatient" class="form-select form-select-sm"${existing ? ' disabled' : ''}>${opts}</select>
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold" for="tpProgram">Program Type</label>
        <select id="tpProgram" class="form-select form-select-sm">
          <option${prog === 'Addiction Treatment' ? ' selected' : ''}>Addiction Treatment</option>
          <option${prog === 'Mental Health' ? ' selected' : ''}>Mental Health</option>
          <option${prog === 'Aftercare' ? ' selected' : ''}>Aftercare</option>
        </select>
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold" for="tpStart">Start Date</label>
        <input type="date" id="tpStart" class="form-control form-control-sm" value="${escapeHtml(startDate)}" />
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label small fw-semibold" for="tpReview">Review Date</label>
        <input type="date" id="tpReview" class="form-control form-control-sm" value="${escapeHtml(reviewDate)}" />
      </div>
      <div class="col-12">
        <label class="form-label small fw-semibold d-flex justify-content-between" for="tpProgress">
          <span>Progress / Compliance</span>
          <span id="tpProgressReadout">${progress}%</span>
        </label>
        <div class="d-flex align-items-center gap-2">
          <input type="range" id="tpProgressRange" class="form-range flex-grow-1" min="0" max="100" step="5" value="${progress}" oninput="document.getElementById('tpProgress').value=this.value;document.getElementById('tpProgressReadout').textContent=this.value+'%';" />
          <input type="number" id="tpProgress" class="form-control form-control-sm" style="width:78px;" min="0" max="100" value="${progress}" oninput="const v=Math.max(0,Math.min(100,Math.round(Number(this.value)||0)));document.getElementById('tpProgressRange').value=v;document.getElementById('tpProgressReadout').textContent=v+'%';" />
        </div>
      </div>
      <div class="col-12">
        <label class="form-label small fw-semibold" for="tpGoals">Treatment Goals</label>
        <textarea id="tpGoals" class="form-control form-control-sm" rows="2" placeholder="Short-term and long-term goals">${escapeHtml(goals)}</textarea>
      </div>
      <div class="col-12">
        <label class="form-label small fw-semibold" for="tpInterventions">Proposed Interventions</label>
        <textarea id="tpInterventions" class="form-control form-control-sm" rows="2" placeholder="Sessions, medications, family support...">${escapeHtml(interventions)}</textarea>
      </div>
    </div>
  `;
  const footer = `
    <button type="button" class="btn-danger-dv" data-bs-dismiss="modal">Cancel</button>
    <button type="button" class="btn-save-dv" onclick="submitTreatmentPlan(${editArg})">${existing ? 'Save Changes' : 'Save Treatment Plan'}</button>
  `;
  openModal(existing ? 'Edit Treatment Plan' : 'Create Treatment Plan', body, footer);
}

async function submitTreatmentPlan(editId = '') {
  const existing = editId ? sakinaTreatmentPlans.find(x => x.id === editId) : null;
  const pid = existing ? existing.patientId : document.getElementById('tpPatient').value;
  const pt = sakinaPatients.find(x => x.id === pid);
  const progress = clampProgress(document.getElementById('tpProgress')?.value);
  const tp = {
    id: existing ? existing.id : ('TP-' + Date.now()),
    patientId: pid,
    patientName: existing ? (existing.patientName || pt?.name || 'Patient') : (pt ? pt.name : 'Patient'),
    program: document.getElementById('tpProgram').value,
    startDate: document.getElementById('tpStart').value,
    reviewDate: document.getElementById('tpReview').value,
    goals: document.getElementById('tpGoals').value,
    interventions: document.getElementById('tpInterventions').value,
    progress
  };

  if (typeof dbSaveTreatment === 'function') {
    const res = await dbSaveTreatment(tp);
    if (res && res.ok === false) {
      showToast(res.error || 'Could not save treatment plan');
      return;
    }
  }

  if (existing) {
    Object.assign(existing, tp);
    addAudit(pid, 'Update Treatment Plan', tp.program + ' (' + tp.progress + '%)');
  } else {
    sakinaTreatmentPlans.unshift(tp);
    addAudit(pid, 'Create Treatment Plan', tp.program + ' (' + tp.progress + '%)');
  }
  persistAll();
  hideModal();
  renderTreatmentPlans();
  showToast(existing ? 'Treatment plan updated' : 'Treatment plan created');
}

async function quickAdjustTreatmentProgress(tid, delta) {
  const tp = sakinaTreatmentPlans.find(x => x.id === tid);
  if (!tp) return;
  const prev = clampProgress(tp.progress);
  const next = clampProgress(prev + delta);
  if (next === prev) return;
  tp.progress = next;
  if (typeof dbSaveTreatment === 'function') {
    const res = await dbSaveTreatment(tp);
    if (res && res.ok === false) {
      tp.progress = prev;
      showToast(res.error || 'Could not update progress');
      return;
    }
  }
  addAudit(tp.patientId, 'Update Treatment Progress', tp.program + ': ' + prev + '% -> ' + next + '%');
  persistAll();
  renderTreatmentPlans();
  showToast('Progress updated to ' + next + '%');
}

async function deleteTreatmentPlan(tid) {
  if (!canDo('deleteTreatments')) {
    showToast('Admin permission required');
    return;
  }
  const tp = sakinaTreatmentPlans.find(x => x.id === tid);
  if (!tp) return;
  if (!confirm('Delete treatment plan for ' + tp.patientName + ' (' + tp.program + ')?')) return;
  if (typeof dbDeleteTreatment === 'function') {
    const res = await dbDeleteTreatment(tid);
    if (res && res.ok === false) {
      showToast(res.error || 'Could not delete treatment plan');
      return;
    }
  }
  sakinaTreatmentPlans = sakinaTreatmentPlans.filter(x => x.id !== tid);
  addAudit(tp.patientId, 'Delete Treatment Plan', tp.program);
  persistAll();
  renderTreatmentPlans();
  showToast('Treatment plan deleted');
}

function renderTreatmentPlans() {
  const todayStr = toLocalDateStr();
  const monthPrefix = todayStr.slice(0, 7);
  const totalPlans = sakinaTreatmentPlans.length;
  const activeCount = sakinaTreatmentPlans.filter(tp => clampProgress(tp.progress) < 100).length;
  const reviewCount = sakinaTreatmentPlans.filter(tp => clampProgress(tp.progress) < 100 && tp.reviewDate && tp.reviewDate <= todayStr).length;
  const completedCount = sakinaTreatmentPlans.filter(tp => {
    if (clampProgress(tp.progress) < 100) return false;
    return !tp.reviewDate || tp.reviewDate.startsWith(monthPrefix) || (tp.startDate || '').startsWith(monthPrefix);
  }).length;
  const avgCompliance = totalPlans > 0
    ? Math.round(sakinaTreatmentPlans.reduce((sum, tp) => sum + clampProgress(tp.progress), 0) / totalPlans)
    : 0;

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
  setTxt('statActivePlans', activeCount);
  setTxt('statReviewPlans', reviewCount);
  setTxt('statCompletedPlans', completedCount);
  setTxt('statAvgCompliance', avgCompliance + '%');

  const wrap = document.getElementById('treatmentPlansList');
  if (!wrap) return;
  if (!totalPlans) {
    wrap.innerHTML = '<div class="text-center text-muted py-3 small">No treatment plans recorded yet</div>';
    return;
  }
  const q = currentQuery.trim();
  const visiblePlans = q
    ? sakinaTreatmentPlans.filter(tp => {
        const stLabel = getTreatmentStatus(tp, todayStr).label;
        return matchesSearchQuery([tp.id, tp.patientId, tp.patientName, tp.program, tp.goals, tp.interventions, tp.startDate, tp.reviewDate, stLabel], q);
      })
    : sakinaTreatmentPlans;
  const banner = typeof renderSearchBannerHtml === 'function'
    ? renderSearchBannerHtml(visiblePlans.length, totalPlans, 'treatment plans')
    : '';
  if (!visiblePlans.length) {
    wrap.innerHTML = banner + '<div class="text-center text-muted py-3 small">No matching treatment plans found</div>';
    return;
  }
  wrap.innerHTML = banner + visiblePlans.map(tp => {
    const progress = clampProgress(tp.progress);
    const st = getTreatmentStatus(tp, todayStr);
    const tidEsc = escapeHtml(tp.id);
    const datesMeta = [
      tp.startDate ? 'Start: ' + escapeHtml(tp.startDate) : '',
      tp.reviewDate ? 'Review: ' + escapeHtml(tp.reviewDate) : ''
    ].filter(Boolean).join(' &bull; ');

    return `
      <div class="p-3 mb-2 rounded-3" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div class="min-w-0">
            <div class="d-flex flex-wrap align-items-center gap-2">
              <span class="fw-bold small">${escapeHtml(tp.patientName)} - ${escapeHtml(tp.program)}</span>
              <span class="dv-badge ${st.badge}">${st.label}</span>
            </div>
            ${datesMeta ? `<div class="text-muted" style="font-size:11.5px;">${datesMeta}</div>` : ''}
            ${tp.goals ? `<div class="small mt-1" style="color:var(--dv-text);">${escapeHtml(tp.goals)}</div>` : ''}
          </div>
          <div class="d-flex align-items-center gap-1 flex-shrink-0">
            <span class="fw-bold small me-2">${progress}%</span>
            <button type="button" class="btn-outline-dv btn-sm py-1 px-2" onclick="quickAdjustTreatmentProgress('${tidEsc}', 10)"${progress >= 100 ? ' disabled' : ''} title="Increase progress by 10%">+10%</button>
            <button type="button" class="btn-outline-dv btn-sm py-1 px-2" onclick="openTreatmentModal('${tidEsc}')">Edit</button>
            ${canDo('deleteTreatments') ? `<button type="button" class="btn-danger-dv btn-sm py-1 px-2" onclick="deleteTreatmentPlan('${tidEsc}')">Delete</button>` : ''}
          </div>
        </div>
        <div class="dv-progress"><div class="dv-progress-fill" style="width:${progress}%;background:${st.color};"></div></div>
      </div>
    `;
  }).join('');
}
