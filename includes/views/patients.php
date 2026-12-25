      <!-- ==================== 2. PATIENT RECORDS VIEW ==================== -->
      <section id="patients" class="dv-view">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 style="font-size:24px;font-weight:800;margin:0;">Patient Records <span id="patientsTotalCount" style="font-size:15px;font-weight:600;color:var(--dv-muted);">(0)</span></h1>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn-outline-dv" onclick="switchView('settings')">Manage Fields</button>
            <button type="button" class="btn-pink" onclick="openNewPatientModal()">+ Add Patient</button>
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-12 col-lg-8">
            <div class="dv-card">
              <div class="d-flex flex-wrap gap-2 mb-3">
                <input id="patientsSearch" type="search" class="form-control flex-grow-1" style="min-width:220px;" placeholder="Search by patient name, file number, diagnosis, or file..." oninput="filterPatientsGlobal(this.value)" onsearch="filterPatientsGlobal(this.value)" />
                <select id="patientsProgramFilter" class="form-select" style="width:200px;" onchange="filterByProgram(this.value)">
                  <option value="">All Programs</option>
                  <option value="Addiction Treatment">Addiction Treatment</option>
                  <option value="Mental Health">Mental Health</option>
                  <option value="Aftercare">Aftercare</option>
                </select>
              </div>
              <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
                <span class="small fw-semibold text-muted">Keywords:</span>
                <button type="button" class="dv-chip" onclick="setPatientKeyword('Addiction Treatment')">Addiction Treatment</button>
                <button type="button" class="dv-chip" onclick="setPatientKeyword('Mental Health')">Mental Health</button>
                <button type="button" class="dv-chip" onclick="setPatientKeyword('Active')">Active Cases</button>
                <button type="button" class="dv-chip" onclick="setPatientKeyword('Needs Follow-up')">Needs Follow-up</button>
                <button type="button" class="dv-chip" onclick="setPatientKeyword('')">View All</button>
              </div>
              <div class="table-responsive">
                <table class="table dv-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>File Number</th>
                      <th>Program</th>
                      <th>Last Visit</th>
                      <th>Status</th>
                      <th class="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody id="fullPatientRows"></tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="col-12 col-lg-4">
            <div class="dv-card text-center">
              <div class="dv-avatar dv-detail-avatar mx-auto mb-2" id="detailAvatar">-</div>
              <h2 style="font-size:17px;font-weight:700;margin-bottom:2px;" id="detailName">No patient selected</h2>
              <div class="small text-muted mb-3" id="detailFileNo">File No. -</div>

              <div class="text-start small border-top pt-2">
                <div class="d-flex justify-content-between py-2 border-bottom">
                  <span class="text-muted">Program</span><strong id="detailProgram">-</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                  <span class="text-muted">Risk Level</span><strong id="detailRisk">-</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                  <span class="text-muted">Clinician</span><strong id="detailClinician">-</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                  <span class="text-muted">Registered</span><strong id="detailRegistered">-</strong>
                </div>
                <div class="d-flex justify-content-between py-2 border-bottom">
                  <span class="text-muted">Attachments</span><strong id="detailAttachmentsCount">-</strong>
                </div>
                <div class="d-flex justify-content-between py-2">
                  <span class="text-muted">Next Session</span><strong id="detailNextSession">-</strong>
                </div>
              </div>

              <div class="d-flex gap-2 mt-3">
                <button type="button" class="btn-outline-dv flex-fill" onclick="openEditPatientModal(selectedPatientId)">Edit</button>
                <button type="button" class="btn-outline-dv flex-fill" onclick="openPreviewPatientModal(selectedPatientId)">Summary</button>
                <button type="button" class="btn-danger-dv flex-fill" onclick="deletePatient(selectedPatientId)">Delete</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Detailed Medical Record Editor (Dynamic Fields) -->
        <div class="dv-card mb-3" id="detailedMedicalRecordCard">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div class="d-flex align-items-center gap-2">
              <h2 class="dv-card-title">Detailed Medical Record</h2>
              <span id="detailedRecordBadge" class="dv-badge dv-badge-stable">No patient selected</span>
            </div>
            <button type="button" id="btnSaveDetailedRecord" class="btn-save-dv" style="display:none;" onclick="saveDetailedRecord()">Save Record Changes</button>
          </div>
          <p id="detailedRecordEmptyNote" class="small text-muted mb-3">
            Select a patient from the table above or add a new patient to edit their complete medical record.
          </p>
          <div id="detailedRecordFormMount"></div>
        </div>

        <!-- Audit Log -->
        <div class="dv-card">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h2 class="dv-card-title">Patient Edit Log</h2>
          </div>
          <div id="patientAuditList" class="small text-muted">No edits recorded yet</div>
        </div>
      </section>

