/* ================= NAVIGATION & THEME ================= */
function setMobileSidebarOpen(open) {
  const wrapper = document.getElementById('dvWrapper');
  if (!wrapper) return;
  const shouldOpen = Boolean(open) && window.innerWidth < 992;
  if (shouldOpen) {
    if (!wrapper.classList.contains('mobile-open')) {
      const scrollbarW = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      document.documentElement.classList.add('dv-sidebar-lock');
      document.body.classList.add('dv-sidebar-lock');
      if (scrollbarW > 0) {
        document.body.style.paddingRight = scrollbarW + 'px';
      }
      wrapper.classList.add('mobile-open');
    }
  } else {
    wrapper.classList.remove('mobile-open');
    document.documentElement.classList.remove('dv-sidebar-lock');
    document.body.classList.remove('dv-sidebar-lock');
    document.body.style.paddingRight = '';
  }
}

function switchView(viewId) {
  if (viewId === 'settings' && !canDo('manageFields')) {
    showToast('Admin permission required');
    return;
  }
  const target = document.getElementById(viewId);
  if (!target) return;
  document.querySelectorAll('.dv-view').forEach(v => v.classList.remove('active'));
  target.classList.add('active');
  document.querySelectorAll('.dv-nav-btn[data-view]').forEach(b => {
    b.classList.toggle('active', b.dataset.view === viewId);
  });
  setMobileSidebarOpen(false);
  if (typeof hideGlobalSearchDropdown === 'function') hideGlobalSearchDropdown();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (viewId === 'dashboard' || viewId === 'patients') renderAllTables();
  if (viewId === 'appointments' && typeof renderAppointments === 'function') renderAppointments();
  if (viewId === 'treatment' && typeof renderTreatmentPlans === 'function') renderTreatmentPlans();
  if (viewId === 'settings') renderFieldManagerTable();
}

function syncThemeToggleButton(theme) {
  const btn = document.getElementById('btnThemeToggle');
  if (!btn) return;
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  btn.title = label;
  btn.setAttribute('aria-label', label);
  btn.innerHTML = `<i class="bi ${isDark ? 'bi-sun' : 'bi-moon-stars'}" aria-hidden="true"></i>`;
}

function toggleTheme() {
  const html = document.documentElement;
  const next = html.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-bs-theme', next);
  localStorage.setItem('atraxix_theme', next);
  syncThemeToggleButton(next);
  updateFlowChart();
}

function openModal(title, bodyHtml, footerHtml) {
  document.getElementById('dvModalTitle').textContent = title;
  document.getElementById('dvModalBody').innerHTML = bodyHtml;
  document.getElementById('dvModalFooter').innerHTML = footerHtml;
  if (!dvModalInstance) {
    dvModalInstance = new bootstrap.Modal(document.getElementById('dvAppModal'));
  }
  dvModalInstance.show();
}

function hideModal() {
  if (dvModalInstance) dvModalInstance.hide();
}

/* ================= DYNAMIC FORM RENDERER ================= */
function buildFieldHtml(field, value, prefix, disabled) {
  const fid = prefix + '_' + field.key;
  const val = value == null ? '' : String(value);
  const dis = disabled ? ' disabled' : '';
  const colClass = field.fullWidth ? 'col-12' : 'col-12 col-md-6';
  let control = '';

  if (field.type === 'select') {
    const opts = Array.isArray(field.options) && field.options.length ? field.options : ['Option 1', 'Option 2'];
    const phOpt = field.placeholder && !opts.includes(field.placeholder)
      ? `<option value="">${escapeHtml(field.placeholder)}</option>` : '';
    const optsHtml = opts.map(o => `<option value="${escapeHtml(o)}"${val === o ? ' selected' : ''}>${escapeHtml(o)}</option>`).join('');
    control = `<select id="${escapeHtml(fid)}" data-fkey="${escapeHtml(field.key)}" class="form-select form-select-sm"${dis}>${phOpt}${optsHtml}</select>`;
  } else if (field.type === 'textarea') {
    control = `<textarea id="${escapeHtml(fid)}" data-fkey="${escapeHtml(field.key)}" class="form-control form-control-sm" rows="2" placeholder="${escapeHtml(field.placeholder || '')}"${dis}>${escapeHtml(val)}</textarea>`;
  } else {
    const t = ['text', 'tel', 'email', 'number', 'date'].includes(field.type) ? field.type : 'text';
    control = `<input id="${escapeHtml(fid)}" data-fkey="${escapeHtml(field.key)}" type="${t}" class="form-control form-control-sm" value="${escapeHtml(val)}" placeholder="${escapeHtml(field.placeholder || '')}"${dis} />`;
  }

  return `
    <div class="${colClass}">
      <label for="${escapeHtml(fid)}" class="form-label small fw-semibold mb-1">${escapeHtml(field.label)}${field.required ? ' *' : ''}</label>
      ${control}
    </div>
  `;
}

function buildAttachmentRowHtml(opts) {
  const keyEsc = escapeHtml(opts.key);
  const pidEsc = escapeHtml(opts.pid);
  const prefixEsc = escapeHtml(opts.prefix);
  const isEditing = Boolean(
    editingAttachmentState &&
    editingAttachmentState.key === opts.key &&
    (!editingAttachmentState.prefix || editingAttachmentState.prefix === opts.prefix)
  );
  const inputId = `${prefixEsc}_renameInput_${keyEsc}`;
  const titleHtml = isEditing
    ? `<input type="text" id="${inputId}" class="form-control form-control-sm dv-file-rename-input" dir="auto" maxlength="200" value="${escapeHtml(editingAttachmentState.value ?? opts.name)}" placeholder="Enter document name" aria-label="Document name" onkeydown="onAttachmentRenameKey(event, '${keyEsc}', '${pidEsc}', '${prefixEsc}')" />`
    : `<button type="button" class="dv-file-name-btn fw-semibold small text-truncate" dir="auto" onclick="startAttachmentRename('${keyEsc}', '${pidEsc}', '${prefixEsc}')" title="Click to rename document">${escapeHtml(opts.name)}</button>`;

  const actionsHtml = isEditing
    ? `
      <button type="button" class="btn-save-dv btn-sm py-1 px-2" onclick="saveAttachmentRename('${keyEsc}', '${pidEsc}', '${prefixEsc}')">Save</button>
      <button type="button" class="btn-danger-dv btn-sm py-1 px-2" onclick="cancelAttachmentRename('${pidEsc}')">Cancel</button>
    `
    : `
      <button type="button" class="btn-outline-dv btn-sm py-1 px-2" onclick="startAttachmentRename('${keyEsc}', '${pidEsc}', '${prefixEsc}')" title="Rename document"><i class="bi bi-pencil me-1" aria-hidden="true"></i>Rename</button>
      ${opts.actionsHtml}
    `;

  const rowCls = opts.isPhoto ? 'dv-file-row dv-file-row-photo' : 'dv-file-row';
  const thumbCls = opts.isPhoto ? 'dv-file-thumb dv-file-thumb-photo' : 'dv-file-thumb';
  return `
    <div class="${rowCls}">
      <div class="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
        <div class="${thumbCls}">${opts.thumbHtml}</div>
        <div class="min-w-0 flex-grow-1">
          ${titleHtml}
          <div class="text-muted${isEditing ? ' mt-1' : ''}" style="font-size:11px;">${opts.metaHtml}</div>
        </div>
      </div>
      <div class="dv-file-actions d-flex align-items-center gap-1 flex-shrink-0">
        ${actionsHtml}
      </div>
    </div>
  `;
}

function buildPendingUploadDraftHtml(pid, prefix) {
  if (!pendingUploadDraft) return '';
  if ((pendingUploadDraft.pid || '') !== (pid || '') || pendingUploadDraft.prefix !== prefix) return '';
  const items = Array.isArray(pendingUploadDraft.items) ? pendingUploadDraft.items : [];
  if (!items.length) return '';

  const isPhoto = pendingUploadDraft.category === 'photo';
  const isQueueOnly = !pid;
  const count = items.length;
  const prefixEsc = escapeHtml(prefix);
  const submitting = Boolean(pendingUploadDraft.submitting);
  const disAttr = submitting ? ' disabled' : '';

  const heading = isPhoto
    ? (isQueueOnly ? 'Name photo before adding' : 'Name photo before uploading')
    : (count > 1
        ? (isQueueOnly ? `Name documents before adding (${count})` : `Name documents before uploading (${count})`)
        : (isQueueOnly ? 'Name document before adding' : 'Name document before uploading'));
  const placeholder = isPhoto ? 'Enter photo name (e.g. Patient Photo)' : 'Enter document name (e.g. Medical Report)';
  const submitLabel = submitting
    ? 'Uploading...'
    : (isQueueOnly
        ? (count > 1 ? `Add All (${count})` : 'Add')
        : (count > 1 ? `Upload All (${count})` : 'Upload'));

  const rowsHtml = items.map((item, idx) => {
    const inputId = `${prefixEsc}_uploadDraftName_${idx}`;
    const isImg = isPhoto || (item.file?.type || '').startsWith('image/');
    const thumbHtml = (isImg && item.previewUrl)
      ? `<img src="${escapeHtml(item.previewUrl)}" alt="${escapeHtml(item.name || item.file?.name || 'File')}" />`
      : `<i class="bi ${item.file?.type === 'application/pdf' ? 'bi-file-earmark-pdf' : 'bi-file-earmark-text'}" aria-hidden="true"></i>`;
    const removeBtn = count > 1
      ? `<button type="button" class="btn-outline-dv btn-sm py-1 px-2 flex-shrink-0" onclick="removePendingUploadDraftItem(${idx})" title="Remove from list" aria-label="Remove file"${disAttr}><i class="bi bi-x-lg" aria-hidden="true"></i></button>`
      : '';
    return `
      <div class="dv-upload-draft-row">
        <div class="dv-file-thumb">${thumbHtml}</div>
        <div class="min-w-0 flex-grow-1">
          <input type="text" id="${inputId}" class="form-control form-control-sm dv-upload-name-input" dir="auto" maxlength="200" value="${escapeHtml(item.name)}" placeholder="${placeholder}" aria-label="${isPhoto ? 'Photo name' : 'Document name'}" oninput="updatePendingUploadDraftName(${idx}, this.value)" onkeydown="onPendingUploadDraftKey(event)"${disAttr} />
          <div class="text-muted mt-1 text-truncate" style="font-size:11px;">${escapeHtml(item.file?.name || '')} &bull; ${escapeHtml(formatFileSize(item.file?.size || 0))}</div>
        </div>
        ${removeBtn}
      </div>
    `;
  }).join('');

  return `
    <div class="dv-upload-draft" role="region" aria-label="${escapeHtml(heading)}">
      <div class="dv-upload-draft-title">${escapeHtml(heading)}</div>
      ${rowsHtml}
      <div class="d-flex justify-content-end gap-2 mt-2">
        <button type="button" class="btn-danger-dv btn-sm py-1 px-3" onclick="cancelPendingUploadDraft()"${disAttr}>Cancel</button>
        <button type="button" class="btn-save-dv btn-sm py-1 px-3" onclick="submitPendingUploadDraft()"${disAttr}>${escapeHtml(submitLabel)}</button>
      </div>
    </div>
  `;
}

function buildPatientAttachmentsHtml(patientData, prefix, disabled) {
  const pid = patientData?.id || '';
  const pidEsc = escapeHtml(pid);
  const files = pid ? getPatientFiles(pid) : [];
  const photo = pid ? getPatientPhoto(pid) : null;
  const disAttr = disabled ? ' disabled' : '';

  let hasPhoto = false;
  let photoThumbHtml = escapeHtml(patientData?.initials || 'P');
  const draftPhotoPreview = (
    pendingUploadDraft &&
    pendingUploadDraft.category === 'photo' &&
    pendingUploadDraft.items?.[0]?.previewUrl &&
    (pendingUploadDraft.pid || '') === pid &&
    pendingUploadDraft.prefix === prefix
  ) ? pendingUploadDraft.items[0].previewUrl : '';
  if (draftPhotoPreview) {
    hasPhoto = true;
    photoThumbHtml = `<img src="${escapeHtml(draftPhotoPreview)}" alt="Selected photo preview" />`;
  } else if (photo && photo.url) {
    hasPhoto = true;
    photoThumbHtml = `<img src="${escapeHtml(photo.url)}" alt="${escapeHtml(patientData?.name || 'Patient')}" />`;
  } else if (!pid && pendingNewPatientFiles?.photoPreviewUrl) {
    hasPhoto = true;
    photoThumbHtml = `<img src="${escapeHtml(pendingNewPatientFiles.photoPreviewUrl)}" alt="Selected photo" />`;
  }

  let listHtml = '';
  if (disabled) {
    listHtml = '<div class="small text-muted mt-2">Select or add a patient to upload photos and documents to MySQL.</div>';
  } else if (pid) {
    listHtml = buildSavedAttachmentRowsHtml(pid, prefix);
  } else {
    const queued = [];
    if (pendingNewPatientFiles?.photo) {
      queued.push({
        key: 'queued_photo',
        idx: -1,
        cat: 'photo',
        file: pendingNewPatientFiles.photo,
        name: pendingNewPatientFiles.photoName || pendingNewPatientFiles.photo.name
      });
    }
    (pendingNewPatientFiles?.documents || []).forEach((doc, idx) => {
      const fObj = doc?.file || doc;
      queued.push({
        key: 'queued_doc_' + idx,
        idx,
        cat: 'document',
        file: fObj,
        name: doc?.name || fObj.name
      });
    });
    listHtml = queued.length ? queued.map(item => buildAttachmentRowHtml({
      key: item.key,
      pid: '',
      prefix,
      name: item.name,
      isPhoto: item.cat === 'photo',
      thumbHtml: `<i class="bi ${item.cat === 'photo' ? 'bi-image' : 'bi-file-earmark-text'}" aria-hidden="true"></i>`,
      metaHtml: `${item.cat === 'photo' ? 'Patient Photo' : 'Document'} - ${escapeHtml(formatFileSize(item.file.size))} (Ready on Save)`,
      actionsHtml: `<button type="button" class="btn-danger-dv btn-sm py-1 px-2" onclick="removePendingPatientFile('${item.cat}', ${item.idx}, '${escapeHtml(prefix)}')">Remove</button>`
    })).join('') : '<div class="small text-muted mt-2">Optional: attach patient photo or documents to store in MySQL when saving.</div>';
  }

  return `
    <div class="dv-attach-card" id="${escapeHtml(prefix)}_attachmentsMount">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="dv-photo-preview dv-photo-btn" onclick="document.getElementById('${escapeHtml(prefix)}_photoInput')?.click()" title="${hasPhoto ? 'Change patient photo' : 'Add patient photo'}" aria-label="${hasPhoto ? 'Change patient photo' : 'Add patient photo'}"${disAttr}>
            <span class="dv-photo-inner">${photoThumbHtml}</span>
            ${disabled ? '' : '<span class="dv-photo-hover-overlay" aria-hidden="true"><i class="bi bi-camera-fill"></i></span><span class="dv-photo-cam-badge" aria-hidden="true"><i class="bi bi-camera-fill"></i></span>'}
          </button>
          <div>
            <div class="fw-bold small">Patient Photo &amp; Private Documents</div>
            <div class="text-muted" style="font-size:11.5px;">Stored directly in MySQL database (JPG, PNG, PDF, Word, Excel, TXT - max 8 MB)</div>
          </div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <input type="file" id="${escapeHtml(prefix)}_photoInput" class="d-none" accept="image/jpeg,image/png,image/webp,image/gif" onchange="onPatientFilePicked('${pidEsc}', 'photo', this, '${escapeHtml(prefix)}')"${disAttr} />
          <input type="file" id="${escapeHtml(prefix)}_docsInput" class="d-none" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.csv,.doc,.docx,.xlsx" onchange="onPatientFilePicked('${pidEsc}', 'document', this, '${escapeHtml(prefix)}')"${disAttr} />
          <button type="button" class="btn-outline-dv btn-sm" onclick="document.getElementById('${escapeHtml(prefix)}_photoInput')?.click()"${disAttr}><i class="bi bi-camera me-1" aria-hidden="true"></i>${hasPhoto ? 'Change Photo' : 'Upload Photo'}</button>
          <button type="button" class="btn-outline-dv btn-sm" onclick="document.getElementById('${escapeHtml(prefix)}_docsInput')?.click()"${disAttr}><i class="bi bi-paperclip me-1" aria-hidden="true"></i>Add Documents</button>
        </div>
      </div>
      ${buildPendingUploadDraftHtml(pid, prefix)}
      <div>${listHtml}</div>
    </div>
  `;
}

function buildSavedAttachmentRowsHtml(pid, prefix) {
  const pidEsc = escapeHtml(pid);
  const files = pid ? getPatientFiles(pid) : [];
  if (!files.length) {
    return '<div class="small text-muted mt-2">No photos or private documents uploaded for this patient yet.</div>';
  }
  return files.map(f => {
    const isImg = f.category === 'photo' || (f.mime || '').startsWith('image/');
    const thumbHtml = isImg
      ? `<img src="${escapeHtml(f.url)}" alt="${escapeHtml(f.name)}" />`
      : `<i class="bi ${f.mime === 'application/pdf' ? 'bi-file-earmark-pdf' : 'bi-file-earmark-text'}" aria-hidden="true"></i>`;
    const catBadge = f.category === 'photo'
      ? '<span class="dv-badge dv-badge-complete">Photo</span>'
      : '<span class="dv-badge dv-badge-stable">Document</span>';
    return buildAttachmentRowHtml({
      key: 'saved_' + Number(f.id),
      pid,
      prefix,
      name: f.name,
      isPhoto: f.category === 'photo',
      thumbHtml,
      metaHtml: `${catBadge} <span class="ms-1">${escapeHtml(formatFileSize(f.size))} - ${escapeHtml(f.uploadedAt || '')}</span>`,
      actionsHtml: `
        <a href="${escapeHtml(f.url)}" target="_blank" rel="noopener" class="btn-outline-dv btn-sm py-1 px-2 text-decoration-none">View</a>
        <a href="${escapeHtml(f.url)}&amp;download=1" class="btn-outline-dv btn-sm py-1 px-2 text-decoration-none" title="Download"><i class="bi bi-download" aria-hidden="true"></i></a>
        ${canDo('deleteFiles') ? `<button type="button" class="btn-danger-dv btn-sm py-1 px-2" onclick="removePatientAttachment('${pidEsc}', ${Number(f.id)}, '${escapeHtml(prefix)}')">Delete</button>` : ''}
      `
    });
  }).join('');
}

function buildSectionedFormHtml(patientData, prefix, disabled) {
  const data = patientData || {};
  const quickFields = patientFields.filter(f => f.section === 'quick');
  const statusControlHtml = prefix === 'detailRec' ? `
    <div class="col-12 col-md-6">
      <label for="detailRec_status" class="form-label small fw-semibold mb-1">Status</label>
      <select id="detailRec_status" class="form-select form-select-sm" data-fkey="status"${disabled ? ' disabled' : ''}>
        <option value="Active"${(data.status || 'Active') === 'Active' ? ' selected' : ''}>Active</option>
        <option value="Stable"${data.status === 'Stable' ? ' selected' : ''}>Stable</option>
        <option value="Needs Follow-up"${data.status === 'Needs Follow-up' ? ' selected' : ''}>Needs Follow-up</option>
        <option value="Completed"${data.status === 'Completed' ? ' selected' : ''}>Completed</option>
      </select>
    </div>
  ` : '';
  const quickHtml = `<div class="row g-3 mb-3">${quickFields.map(f => buildFieldHtml(f, data[f.key], prefix, disabled)).join('')}${statusControlHtml}</div>`;

  const otherSecs = FIELD_SECTIONS.filter(s => s.id !== 'quick');
  const accHtml = otherSecs.map((sec, idx) => {
    const secFields = patientFields.filter(f => f.section === sec.id);
    if (!secFields.length) return '';
    const openAttr = (prefix === 'detailRec' && idx === 0 && !disabled) ? ' open' : '';
    return `
      <details${openAttr}>
        <summary>${escapeHtml(sec.title)} (${secFields.length})</summary>
        <div class="dv-acc-body">
          <div class="row g-3">${secFields.map(f => buildFieldHtml(f, data[f.key], prefix, disabled)).join('')}</div>
        </div>
      </details>
    `;
  }).join('');

  return quickHtml + `<div class="dv-accordion">${accHtml}</div>` + buildPatientAttachmentsHtml(data, prefix, disabled);
}

function collectFormValues(containerEl) {
  const out = {};
  if (!containerEl) return out;
  containerEl.querySelectorAll('[data-fkey]').forEach(el => {
    out[el.getAttribute('data-fkey')] = typeof el.value === 'string' ? el.value.trim() : el.value;
  });
  return out;
}
