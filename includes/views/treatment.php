      <!-- ==================== 4. TREATMENT PLANS VIEW ==================== -->
      <section id="treatment" class="dv-view">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 style="font-size:24px;font-weight:800;margin:0;">Treatment Plans</h1>
          </div>
          <button type="button" class="btn-pink" onclick="openTreatmentModal()">+ Create Treatment Plan</button>
        </div>

        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3"><div class="dv-card"><div class="small text-muted fw-semibold">Active Plans</div><div class="fs-3 fw-bold" id="statActivePlans">0</div></div></div>
          <div class="col-6 col-md-3"><div class="dv-card"><div class="small text-muted fw-semibold">Needs Review</div><div class="fs-3 fw-bold" id="statReviewPlans">0</div></div></div>
          <div class="col-6 col-md-3"><div class="dv-card"><div class="small text-muted fw-semibold">Completed This Month</div><div class="fs-3 fw-bold" id="statCompletedPlans">0</div></div></div>
          <div class="col-6 col-md-3"><div class="dv-card"><div class="small text-muted fw-semibold">Average Compliance</div><div class="fs-3 fw-bold" id="statAvgCompliance">0%</div></div></div>
        </div>

        <div class="dv-card">
          <h2 class="dv-card-title mb-3">Treatment Program Indicators</h2>
          <div id="treatmentPlansList"></div>
        </div>
      </section>

