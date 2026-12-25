/* ================= FIELD MANAGER (ADD / RENAME / DELETE) ================= */
function toggleFmOptions() {
  const t = document.getElementById('fmNewType').value;
  document.getElementById('fmOptCol').classList.toggle('d-none', t !== 'select');
  document.getElementById('fmPhCol').classList.toggle('d-none', t === 'select');
}

function renderFieldManagerTable() {
  const tbody = document.getElementById('fieldManagerRows');
  if (!tbody) return;
  const q = typeof currentQuery === 'string' ? currentQuery.trim() : '';
  const filteredFields = q
    ? patientFields.filter(f => {
        const secTitle = (FIELD_SECTIONS.find(s => s.id === f.section) || {}).title || '';
        return matchesSearchQuery([f.key, f.label, f.type, secTitle, f.placeholder, ...(f.options || [])], q);
      })
    : patientFields;

  const tableWrap = tbody.closest('.table-responsive');
  if (tableWrap && tableWrap.parentNode) {
    let bannerEl = document.getElementById('fieldFilterBanner');
    if (q) {
      if (!bannerEl) {
        bannerEl = document.createElement('div');
        bannerEl.id = 'fieldFilterBanner';
        tableWrap.parentNode.insertBefore(bannerEl, tableWrap);
      }
      bannerEl.innerHTML = typeof renderSearchBannerHtml === 'function'
        ? renderSearchBannerHtml(filteredFields.length, patientFields.length, 'form fields')
        : '';
    } else if (bannerEl) {
      bannerEl.remove();
    }
  }

  if (!filteredFields.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No matching form fields</td></tr>';
    return;
  }

  tbody.innerHTML = filteredFields.map(f => {
    const secOpts = FIELD_SECTIONS.map(s => `<option value="${s.id}"${f.section === s.id ? ' selected' : ''}>${escapeHtml(s.title)}</option>`).join('');
    const optsPh = (f.options || []).join(', ') || 'Opt 1, Opt 2';
    const textPh = f.placeholder || 'Enter placeholder...';
    const thirdCol = f.type === 'select'
      ? `<input type="text" class="form-control form-control-sm fm-opts" value="" placeholder="${escapeHtml(optsPh)}" />`
      : `<input type="text" class="form-control form-control-sm fm-ph" value="" placeholder="${escapeHtml(textPh)}" />`;
    return `
      <tr data-fm-key="${escapeHtml(f.key)}">
        <td><code style="font-size:11.5px;">${escapeHtml(f.key)}</code><div class="text-muted" style="font-size:10px;">${escapeHtml(f.type)}</div></td>
        <td><input type="text" class="form-control form-control-sm fm-label" value="" placeholder="${escapeHtml(f.label)}" /></td>
        <td><select class="form-select form-select-sm fm-sec">${secOpts}</select></td>
        <td>${thirdCol}</td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn-save-dv btn-sm py-1 px-2 me-1" onclick="saveFieldRow('${escapeHtml(f.key)}')">Save</button>
          <button type="button" class="btn-danger-dv btn-sm py-1 px-2" ${f.required ? 'disabled' : ''} onclick="removeFieldRow('${escapeHtml(f.key)}')">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

function addCustomField() {
  const label = document.getElementById('fmNewLabel').value.trim();
  if (!label) { showToast('Enter a field label'); return; }
  const type = document.getElementById('fmNewType').value;
  const section = document.getElementById('fmNewSection').value;
  const placeholder = document.getElementById('fmNewPlaceholder').value.trim();
  const options = type === 'select'
    ? document.getElementById('fmNewOptions').value.split(',').map(x => x.trim()).filter(Boolean)
    : [];

  let baseKey = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'custom_field';
  let key = baseKey;
  let i = 2;
  while (patientFields.some(f => f.key === key)) { key = baseKey + '_' + i++; }

  const next = [...patientFields, {
    key, label, type, section, placeholder,
    options: options.length ? options : (type === 'select' ? ['Option 1', 'Option 2'] : []),
    required: false,
    fullWidth: type === 'textarea'
  }];
  saveFieldSchema(next);
  document.getElementById('fmNewLabel').value = '';
  document.getElementById('fmNewPlaceholder').value = '';
  document.getElementById('fmNewOptions').value = '';
  renderFieldManagerTable();
  selectPatient(selectedPatientId, false);
  showToast('Added field: ' + label);
}

function saveFieldRow(key) {
  const row = document.querySelector(`tr[data-fm-key="${key}"]`);
  if (!row) return;
  const typedLabel = row.querySelector('.fm-label').value.trim();
  const section = row.querySelector('.fm-sec').value;
  const phEl = row.querySelector('.fm-ph');
  const optsEl = row.querySelector('.fm-opts');

  const next = patientFields.map(f => {
    if (f.key !== key) return f;
    const label = typedLabel || f.label;
    const typedPh = phEl ? phEl.value.trim() : '';
    const typedOpts = optsEl ? optsEl.value.trim() : '';
    return {
      ...f,
      label,
      section,
      placeholder: phEl ? (typedPh || f.placeholder) : f.placeholder,
      options: optsEl ? (typedOpts ? typedOpts.split(',').map(x => x.trim()).filter(Boolean) : f.options) : f.options
    };
  });
  const savedField = next.find(f => f.key === key);
  saveFieldSchema(next);
  renderFieldManagerTable();
  selectPatient(selectedPatientId, false);
  showToast('Updated field: ' + (savedField?.label || key));
}

function removeFieldRow(key) {
  const f = patientFields.find(x => x.key === key);
  if (!f || f.required) return;
  if (!confirm('Delete field "' + f.label + '"?')) return;
  saveFieldSchema(patientFields.filter(x => x.key !== key));
  renderFieldManagerTable();
  selectPatient(selectedPatientId, false);
  showToast('Deleted field: ' + f.label);
}

function resetFieldSchema() {
  if (!confirm('Reset patient form fields to defaults?')) return;
  saveFieldSchema(JSON.parse(JSON.stringify(DEFAULT_PATIENT_FIELDS)));
  renderFieldManagerTable();
  selectPatient(selectedPatientId, false);
  showToast('Default fields restored');
}
