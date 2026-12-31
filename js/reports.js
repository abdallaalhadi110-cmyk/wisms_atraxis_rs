/* ================= REPORTS & CSV EXPORT ================= */
function getLatestPlanProgress(pid) {
  const plans = sakinaTreatmentPlans.filter(t => t.patientId === pid);
  if (!plans.length) return null;
  return Math.max(0, Math.min(100, Math.round(Number(plans[0].progress) || 0)));
}

function downloadCsvRows(cols, list, filename) {
  const header = cols.map(c => '"' + String(c.label).replaceAll('"', '""') + '"').join(',') + '\n';
  const body = list.map(row =>
    cols.map(c => '"' + String(row[c.key] == null ? '' : row[c.key]).replaceAll('"', '""') + '"').join(',')
  ).join('\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + header + body], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportReport(scope = 'all') {
  if (!canDo('exportCsv')) {
    showToast('Admin permission required');
    return;
  }
  if (scope === 'active') {
    const activeCases = sakinaPatients.filter(p => p.status === 'Active' || p.status === 'Needs Follow-up');
    downloadCsvRows([
      { key: 'id', label: 'File Number' },
      { key: 'name', label: 'Patient' },
      { key: 'program', label: 'Program' },
      { key: 'risk', label: 'Risk Level' },
      { key: 'status', label: 'Status' },
      { key: 'createdAt', label: 'Registered' }
    ], activeCases, 'panti-wisma-ataraxis-active-cases-report.csv');
    showToast('Active cases CSV exported');
    return;
  }

  if (scope === 'recovery') {
    const rows = sakinaPatients.map(p => {
      const prog = getLatestPlanProgress(p.id);
      return {
        id: p.id,
        name: p.name,
        program: p.program || 'Unspecified',
        status: p.status || 'Active',
        planProgress: prog == null ? 'No plan' : (prog + '%'),
        createdAt: p.createdAt || ''
      };
    });
    downloadCsvRows([
      { key: 'id', label: 'File Number' },
      { key: 'name', label: 'Patient' },
      { key: 'program', label: 'Program' },
      { key: 'status', label: 'Status' },
      { key: 'planProgress', label: 'Plan Progress' },
      { key: 'createdAt', label: 'Registered' }
    ], rows, 'panti-wisma-ataraxis-recovery-rates-report.csv');
    showToast('Recovery rates CSV exported');
    return;
  }

  if (DB_MODE === 'mysql') {
    window.open(PHP_API + '?action=export_csv', '_blank');
    showToast('CSV report exported from MySQL');
    return;
  }
  const cols = [
    { key: 'id', label: 'File Number' },
    { key: 'status', label: 'Status' },
    { key: 'lastVisit', label: 'Last Visit' },
    ...patientFields.map(f => ({ key: f.key, label: f.label }))
  ];
  downloadCsvRows(cols, sakinaPatients, 'panti-wisma-ataraxis-patient-records.csv');
  showToast('CSV report exported');
}

function openReportModal(title) {
  const isActiveReport = /active/i.test(title);
  const isRecoveryReport = /recovery/i.test(title);

  if (isActiveReport) {
    const activeCases = sakinaPatients.filter(p => p.status === 'Active' || p.status === 'Needs Follow-up');
    const activeOnly = activeCases.filter(p => p.status === 'Active').length;
    const followUp = activeCases.filter(p => p.status === 'Needs Follow-up').length;
    const highRisk = activeCases.filter(p => p.risk === 'High').length;

    const rows = activeCases.map(p => `
      <tr>
        <td>${escapeHtml(p.id)}</td>
        <td>${escapeHtml(p.name)}</td>
        <td>${escapeHtml(p.program || 'Unspecified')}</td>
        <td><span class="dv-badge ${riskBadgeClass(p.risk)}">${escapeHtml(p.risk || 'Medium')}</span></td>
        <td><span class="dv-badge ${statusBadgeClass(p.status)}">${escapeHtml(p.status || 'Active')}</span></td>
        <td>${escapeHtml(p.createdAt || '-')}</td>
      </tr>
    `).join('') || '<tr><td colspan="6" class="text-center text-muted py-3">No active cases found</td></tr>';

    const body = `
      <div class="row g-2 mb-3">
        <div class="col-6 col-md-3"><div class="p-2 rounded-3 text-center" style="background:var(--dv-bg);border:1px solid var(--dv-border);"><div class="small text-muted">Total Active</div><div class="fw-bold fs-5">${activeCases.length}</div></div></div>
        <div class="col-6 col-md-3"><div class="p-2 rounded-3 text-center" style="background:var(--dv-bg);border:1px solid var(--dv-border);"><div class="small text-muted">Active</div><div class="fw-bold fs-5">${activeOnly}</div></div></div>
        <div class="col-6 col-md-3"><div class="p-2 rounded-3 text-center" style="background:var(--dv-bg);border:1px solid var(--dv-border);"><div class="small text-muted">Needs Follow-up</div><div class="fw-bold fs-5">${followUp}</div></div></div>
        <div class="col-6 col-md-3"><div class="p-2 rounded-3 text-center" style="background:var(--dv-bg);border:1px solid var(--dv-border);"><div class="small text-muted">High Risk</div><div class="fw-bold fs-5">${highRisk}</div></div></div>
      </div>
      <div class="table-responsive">
        <table class="table table-sm dv-table">
          <thead><tr><th>File No.</th><th>Patient</th><th>Program</th><th>Risk</th><th>Status</th><th>Registered</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
    const footer = `
      <button type="button" class="btn-outline-dv" data-bs-dismiss="modal">Close</button>
      ${canDo('exportCsv') ? '<button type="button" class="btn-pink" onclick="exportReport(\'active\')">Export CSV</button>' : ''}
    `;
    openModal('Report: ' + title, body, footer);
    return;
  }

  if (isRecoveryReport) {
    const total = sakinaPatients.length;
    const completed = sakinaPatients.filter(p => p.status === 'Completed').length;
    const stable = sakinaPatients.filter(p => p.status === 'Stable').length;
    const inCare = sakinaPatients.filter(p => p.status === 'Active' || p.status === 'Needs Follow-up').length;
    const recoveryPct = total > 0 ? Math.round(((completed + stable) / total) * 100) : 0;

    const programs = ['Addiction Treatment', 'Mental Health', 'Aftercare'];
    const progRows = programs.map(prog => {
      const list = sakinaPatients.filter(p => p.program === prog);
      const rec = list.filter(p => p.status === 'Completed' || p.status === 'Stable').length;
      const pct = list.length > 0 ? Math.round((rec / list.length) * 100) : 0;
      return `
        <tr>
          <td>${escapeHtml(prog)}</td>
          <td>${list.length}</td>
          <td>${rec}</td>
          <td><strong>${pct}%</strong></td>
        </tr>
      `;
    }).join('');

    const orderRank = { Completed: 1, Stable: 2, 'Needs Follow-up': 3, Active: 4 };
    const sorted = [...sakinaPatients].sort((a, b) => (orderRank[a.status] || 9) - (orderRank[b.status] || 9));
    const rows = sorted.map(p => {
      const planPct = getLatestPlanProgress(p.id);
      return `
        <tr>
          <td>${escapeHtml(p.id)}</td>
          <td>${escapeHtml(p.name)}</td>
          <td>${escapeHtml(p.program || 'Unspecified')}</td>
          <td><span class="dv-badge ${statusBadgeClass(p.status)}">${escapeHtml(p.status || 'Active')}</span></td>
          <td>${planPct == null ? '<span class="text-muted">No plan</span>' : (planPct + '%')}</td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="5" class="text-center text-muted py-3">No records available</td></tr>';

    const body = `
      <div class="row g-2 mb-3">
        <div class="col-6 col-md-3"><div class="p-2 rounded-3 text-center" style="background:var(--dv-bg);border:1px solid var(--dv-border);"><div class="small text-muted">Recovery Rate</div><div class="fw-bold fs-5">${recoveryPct}%</div></div></div>
        <div class="col-6 col-md-3"><div class="p-2 rounded-3 text-center" style="background:var(--dv-bg);border:1px solid var(--dv-border);"><div class="small text-muted">Completed</div><div class="fw-bold fs-5">${completed}</div></div></div>
        <div class="col-6 col-md-3"><div class="p-2 rounded-3 text-center" style="background:var(--dv-bg);border:1px solid var(--dv-border);"><div class="small text-muted">Stable</div><div class="fw-bold fs-5">${stable}</div></div></div>
        <div class="col-6 col-md-3"><div class="p-2 rounded-3 text-center" style="background:var(--dv-bg);border:1px solid var(--dv-border);"><div class="small text-muted">In Care</div><div class="fw-bold fs-5">${inCare}</div></div></div>
      </div>
      <div class="mb-3">
        <div class="fw-bold small mb-2">Recovery Breakdown by Program</div>
        <table class="table table-sm dv-table">
          <thead><tr><th>Program</th><th>Total</th><th>Recovered / Stable</th><th>Rate</th></tr></thead>
          <tbody>${progRows}</tbody>
        </table>
      </div>
      <div class="table-responsive">
        <table class="table table-sm dv-table">
          <thead><tr><th>File No.</th><th>Patient</th><th>Program</th><th>Status</th><th>Plan Progress</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
    const footer = `
      <button type="button" class="btn-outline-dv" data-bs-dismiss="modal">Close</button>
      ${canDo('exportCsv') ? '<button type="button" class="btn-pink" onclick="exportReport(\'recovery\')">Export CSV</button>' : ''}
    `;
    openModal('Report: ' + title, body, footer);
    return;
  }

  const rows = sakinaPatients.map(p => `
    <tr>
      <td>${escapeHtml(p.id)}</td>
      <td>${escapeHtml(p.name)}</td>
      <td>${escapeHtml(p.program || 'Unspecified')}</td>
      <td>${escapeHtml(p.risk || 'Medium')}</td>
      <td>${escapeHtml(p.status || 'Active')}</td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="text-center text-muted py-3">No records available</td></tr>';

  const body = `
    <div class="table-responsive">
      <table class="table table-sm dv-table">
        <thead><tr><th>File No.</th><th>Patient</th><th>Program</th><th>Risk</th><th>Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
  const footer = `
    <button type="button" class="btn-outline-dv" data-bs-dismiss="modal">Close</button>
    ${canDo('exportCsv') ? '<button type="button" class="btn-pink" onclick="exportReport()">Export CSV</button>' : ''}
  `;
  openModal('Report: ' + title, body, footer);
}
