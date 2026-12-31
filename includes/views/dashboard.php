      <!-- ==================== 1. DASHBOARD VIEW ==================== -->
      <section id="dashboard" class="dv-view active">
        <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
          <div>
            <div style="font-size:12px;font-weight:600;color:var(--dv-muted);" id="dashboardDateLabel">Today</div>
            <h1 style="font-size:24px;font-weight:800;margin:2px 0 0;">Good morning, <?php echo htmlspecialchars((string)($authUser['full_name'] ?? 'Admin'), ENT_QUOTES, 'UTF-8'); ?></h1>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn-outline-dv" onclick="openNewPatientModal()">+ Admission (+1)</button>
            <button type="button" class="btn-outline-dv" onclick="simulateDischarge()">- Discharge (-1)</button>
          </div>
        </div>

        <!-- 4 Gradient Sparkline Metric Cards -->
        <div class="row g-3 mb-4">
          <div class="col-12 col-sm-6 col-xl-3">
            <div class="dv-kpi-card dv-kpi-1">
              <div class="dv-kpi-label">Total Patients</div>
              <div class="dv-kpi-value" id="statValPatients">0</div>
              <div class="dv-kpi-delta" id="statDeltaPatients">Up +0 (Admission)</div>
              <div class="dv-spark-box"><canvas id="sparkPatientsCanvas"></canvas></div>
            </div>
          </div>
          <div class="col-12 col-sm-6 col-xl-3">
            <div class="dv-kpi-card dv-kpi-2">
              <div class="dv-kpi-label" id="labelSessions">Today's Sessions</div>
              <div class="dv-kpi-value" id="statValSessions">0</div>
              <div class="dv-kpi-delta" id="statDeltaSessions">Up +0 (Active)</div>
              <div class="dv-spark-box"><canvas id="sparkSessionsCanvas"></canvas></div>
            </div>
          </div>
          <div class="col-12 col-sm-6 col-xl-3">
            <div class="dv-kpi-card dv-kpi-3">
              <div class="dv-kpi-label">Active Cases</div>
              <div class="dv-kpi-value" id="statValActive">0</div>
              <div class="dv-kpi-delta" id="statDeltaActive">Up +0 (In Care)</div>
              <div class="dv-spark-box"><canvas id="sparkActiveCanvas"></canvas></div>
            </div>
          </div>
          <div class="col-12 col-sm-6 col-xl-3">
            <div class="dv-kpi-card dv-kpi-4">
              <div class="dv-kpi-label">Recovery Rate</div>
              <div class="dv-kpi-value" id="statValRecovery">0%</div>
              <div class="dv-kpi-delta" id="statDeltaRecovery">Up +0% (Upward)</div>
              <div class="dv-spark-box"><canvas id="sparkRecoveryCanvas"></canvas></div>
            </div>
          </div>
        </div>

        <!-- Analytics Chart + Clinical Staff Widget -->
        <div class="row g-3 mb-4">
          <div class="col-12 col-lg-8">
            <div class="dv-card h-100">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 class="dv-card-title">Patient Flow Index</h2>
                </div>
                <div class="d-flex align-items-center gap-3 flex-wrap">
                  <div class="btn-group dv-tf-group" id="timeframeGroup">
                    <button type="button" class="btn active" onclick="switchTimeframe('1D')">Daily</button>
                    <button type="button" class="btn" onclick="switchTimeframe('1W')">Weekly</button>
                    <button type="button" class="btn" onclick="switchTimeframe('1M')">Monthly</button>
                    <button type="button" class="btn" onclick="switchTimeframe('1Y')">Yearly</button>
                  </div>
                  <div class="text-end">
                    <span style="font-size:20px;font-weight:800;" id="mainChartQuote">0</span>
                    <span style="font-size:11.5px;font-weight:600;color:var(--dv-pink);margin-left:6px;" id="liveQuoteChange">Up +0 (0.00%)</span>
                  </div>
                </div>
              </div>
              <div style="height:245px;position:relative;">
                <canvas id="patientFlowCanvas"></canvas>
              </div>
            </div>
          </div>

          <div class="col-12 col-lg-4">
            <div class="dv-card h-100 d-flex flex-column justify-content-between">
              <div>
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <h2 class="dv-card-title">Clinical Team</h2>
                  <span style="font-size:11px;font-weight:700;color:var(--dv-pink);">3 Active</span>
                </div>
                <div class="dv-staff-item">
                  <div class="dv-avatar">AD</div>
                  <div>
                    <div style="font-size:13px;font-weight:700;">Admin</div>
                  </div>
                  <span class="dv-status-dot dot-online" title="Online"></span>
                </div>
                <div class="dv-staff-item">
                  <div class="dv-avatar" style="background:var(--dv-grad-2);">DA</div>
                  <div>
                    <div style="font-size:13px;font-weight:700;">Dr. Andi</div>
                  </div>
                  <span class="dv-status-dot dot-online" title="Online"></span>
                </div>
                <div class="dv-staff-item">
                  <div class="dv-avatar" style="background:var(--dv-grad-3);">NS</div>
                  <div>
                    <div style="font-size:13px;font-weight:700;">Ms. Noura Salem</div>
                  </div>
                  <span class="dv-status-dot dot-busy" title="In Session"></span>
                </div>
              </div>

              <div class="mt-3 pt-3" style="border-top:1px solid var(--dv-border);">
                <div style="font-size:12px;font-weight:700;margin-bottom:8px;">Quick Actions</div>
                <div class="d-grid gap-2" style="grid-template-columns:1fr 1fr;">
                  <button type="button" class="btn-outline-dv" onclick="openNewPatientModal()">Add Patient</button>
                  <button type="button" class="btn-outline-dv" onclick="openAppointmentModal()">Book Appt</button>
                  <button type="button" class="btn-outline-dv" onclick="openTreatmentModal()">New Plan</button>
                  <?php if (isAdminUser($authUser ?? null)): ?>
                  <button type="button" class="btn-outline-dv" onclick="exportReport()">Export CSV</button>
                  <?php endif; ?>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Searchable Patient Status Table + Today's Schedule & Distribution -->
        <div class="row g-3">
          <div class="col-12 col-xl-8">
            <div class="dv-card">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h2 class="dv-card-title">Recently Added Patients</h2>
                <div class="d-flex gap-2 flex-wrap">
                  <input id="dashSearch" type="search" class="form-control form-control-sm" style="width:210px;" placeholder="Search name, file no, or phone..." oninput="filterPatientsGlobal(this.value)" onsearch="filterPatientsGlobal(this.value)" />
                  <select id="dashStatusFilter" class="form-select form-select-sm" style="width:145px;" onchange="filterByStatus(this.value)">
                    <option value="">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Stable">Stable</option>
                    <option value="Needs Follow-up">Needs Follow-up</option>
                    <option value="Completed">Completed</option>
                  </select>
                  <button type="button" class="btn-outline-dv btn-sm" onclick="switchView('patients')">View All</button>
                </div>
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
                  <tbody id="dashPatientRows"></tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="col-12 col-xl-4">
            <div class="dv-card mb-3">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="dv-card-title">Treatment Plan Distribution</h2>
                <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" style="color:var(--dv-pink);font-weight:600;" onclick="switchView('treatment')">Details</button>
              </div>
              <div class="mb-3">
                <div class="d-flex justify-content-between small fw-semibold mb-1">
                  <span>Addiction Treatment</span>
                  <span id="distAddictionLabel" class="text-muted">0 patients - 0%</span>
                </div>
                <div class="dv-progress"><div id="distAddictionBar" class="dv-progress-fill" style="width:0%;background:#e91e63;"></div></div>
              </div>
              <div class="mb-3">
                <div class="d-flex justify-content-between small fw-semibold mb-1">
                  <span>Mental Health</span>
                  <span id="distMentalLabel" class="text-muted">0 patients - 0%</span>
                </div>
                <div class="dv-progress"><div id="distMentalBar" class="dv-progress-fill" style="width:0%;background:#6366f1;"></div></div>
              </div>
              <div>
                <div class="d-flex justify-content-between small fw-semibold mb-1">
                  <span>Aftercare</span>
                  <span id="distAftercareLabel" class="text-muted">0 patients - 0%</span>
                </div>
                <div class="dv-progress"><div id="distAftercareBar" class="dv-progress-fill" style="width:0%;background:#0ea5e9;"></div></div>
              </div>
            </div>

            <div class="dv-card">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="dv-card-title">Today's Appointments</h2>
                <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" style="color:var(--dv-pink);font-weight:600;" onclick="switchView('appointments')">Full Schedule</button>
              </div>
              <div id="dashScheduleList" class="small text-muted">No appointments recorded</div>
            </div>
          </div>
        </div>
      </section>

