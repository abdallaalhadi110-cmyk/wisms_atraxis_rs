      <!-- ==================== 2. PATIENT RECORDS VIEW ==================== -->
      <section id="patients" class="dv-view">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 style="font-size:24px;font-weight:800;margin:0;">Patient Records <span id="patientsTotalCount" style="font-size:15px;font-weight:600;color:var(--dv-muted);">(0)</span></h1>
          </div>
          <div class="d-flex gap-2">
            <?php if (isAdminUser($authUser ?? null)): ?>
            <button type="button" class="btn-outline-dv" onclick="switchView('settings')">Manage Fields</button>
            <?php endif; ?>
            <button type="button" class="btn-pink" onclick="openNewPatientModal()">+ Add Patient</button>
          </div>
        </div>

        <div class="dv-card">
          <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
            <input id="patientsSearch" type="search" class="form-control flex-grow-1" style="min-width:200px;" placeholder="Search name, file number, diagnosis, or file..." oninput="filterPatientsGlobal(this.value)" onsearch="filterPatientsGlobal(this.value)" />
            <select id="patientsProgramFilter" class="form-select" style="width:190px;" onchange="filterByProgram(this.value)">
              <option value="">All Programs</option>
              <option value="Addiction Treatment">Addiction Treatment</option>
              <option value="Mental Health">Mental Health</option>
              <option value="Aftercare">Aftercare</option>
            </select>
            <button type="button" id="btnTogglePatientsFilters" class="btn-outline-dv" aria-expanded="false" aria-controls="patientsKeywordChips" onclick="togglePatientsFilters()">
              <i class="bi bi-funnel me-1" aria-hidden="true"></i>Filters
            </button>
          </div>

          <div id="patientsKeywordChips" class="d-none flex-wrap align-items-center gap-2 mb-3">
            <span class="small fw-semibold text-muted">Quick Filters:</span>
            <button type="button" class="dv-chip" onclick="setPatientKeyword('Addiction Treatment')">Addiction Treatment</button>
            <button type="button" class="dv-chip" onclick="setPatientKeyword('Mental Health')">Mental Health</button>
            <button type="button" class="dv-chip" onclick="setPatientKeyword('Active')">Active Cases</button>
            <button type="button" class="dv-chip" onclick="setPatientKeyword('Needs Follow-up')">Needs Follow-up</button>
            <button type="button" class="dv-chip" onclick="setPatientKeyword('')">View All</button>
          </div>

          <div class="table-responsive">
            <table class="table dv-table dv-clean-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Status</th>
                  <th class="text-end">Action</th>
                </tr>
              </thead>
              <tbody id="fullPatientRows"></tbody>
            </table>
          </div>
        </div>
      </section>

