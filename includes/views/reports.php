      <!-- ==================== 5. REPORTS VIEW ==================== -->
      <section id="reports" class="dv-view">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 style="font-size:24px;font-weight:800;margin:0;">Reports</h1>
          </div>
          <?php if (isAdminUser($authUser ?? null)): ?>
          <button type="button" class="btn-pink" onclick="exportReport()">Export CSV Report</button>
          <?php endif; ?>
        </div>

        <div class="row g-3">
          <div class="col-12 col-md-5">
            <div class="dv-card h-100">
              <h2 class="dv-card-title mb-3">Current Month Summary</h2>
              <div class="row g-3">
                <div class="col-6">
                  <div class="p-3 rounded-3" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
                    <div class="small text-muted fw-semibold">Completed Visits</div>
                    <div class="fs-3 fw-bold" id="reportCompletedVisits">0</div>
                  </div>
                </div>
                <div class="col-6">
                  <div class="p-3 rounded-3" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
                    <div class="small text-muted fw-semibold">New Patients</div>
                    <div class="fs-3 fw-bold" id="reportNewPatients">0</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="col-12 col-md-7">
            <div class="dv-card h-100">
              <h2 class="dv-card-title mb-3">Available Reports</h2>
              <div class="d-flex justify-content-between align-items-center p-3 mb-2 rounded-3" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
                <div>
                  <div class="fw-bold small">Active Cases Report</div>
                </div>
                <button type="button" class="btn-outline-dv btn-sm" onclick="openReportModal('Active Cases Report')">View</button>
              </div>
              <div class="d-flex justify-content-between align-items-center p-3 rounded-3" style="background:var(--dv-bg);border:1px solid var(--dv-border);">
                <div>
                  <div class="fw-bold small">Recovery Rates Report</div>
                </div>
                <button type="button" class="btn-outline-dv btn-sm" onclick="openReportModal('Recovery Rates Report')">View</button>
              </div>
            </div>
          </div>
        </div>
      </section>

