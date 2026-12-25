      <!-- ==================== 6. SETTINGS & FIELD MANAGER VIEW ==================== -->
      <section id="settings" class="dv-view">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 style="font-size:24px;font-weight:800;margin:0;">Settings &amp; Patient Field Manager</h1>
          </div>
          <button type="button" class="btn-outline-dv" onclick="resetFieldSchema()">Reset Default Fields</button>
        </div>

        <div class="dv-card mb-3">
          <h2 class="dv-card-title mb-3">Add New Patient Form Field</h2>
          <div class="row g-2 align-items-end">
            <div class="col-12 col-md-3">
              <label class="form-label small fw-semibold" for="fmNewLabel">Field Label (English)</label>
              <input id="fmNewLabel" type="text" class="form-control form-control-sm" placeholder="e.g., National ID" />
            </div>
            <div class="col-12 col-md-2">
              <label class="form-label small fw-semibold" for="fmNewType">Input Type</label>
              <select id="fmNewType" class="form-select form-select-sm" onchange="toggleFmOptions()">
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
                <option value="tel">Phone</option>
                <option value="email">Email</option>
                <option value="textarea">Textarea</option>
                <option value="select">Dropdown</option>
              </select>
            </div>
            <div class="col-12 col-md-3">
              <label class="form-label small fw-semibold" for="fmNewSection">Section</label>
              <select id="fmNewSection" class="form-select form-select-sm">
                <option value="quick">Basic Information</option>
                <option value="contact">Contact &amp; Emergency Information</option>
                <option value="evaluation">Initial Evaluation</option>
                <option value="history">Addiction History &amp; Medications</option>
              </select>
            </div>
            <div class="col-12 col-md-2" id="fmPhCol">
              <label class="form-label small fw-semibold" for="fmNewPlaceholder">Placeholder</label>
              <input id="fmNewPlaceholder" type="text" class="form-control form-control-sm" placeholder="Hint text..." />
            </div>
            <div class="col-12 col-md-2 d-none" id="fmOptCol">
              <label class="form-label small fw-semibold" for="fmNewOptions">Options (comma)</label>
              <input id="fmNewOptions" type="text" class="form-control form-control-sm" placeholder="Opt 1, Opt 2" />
            </div>
            <div class="col-12 col-md-2">
              <button type="button" class="btn-pink w-100 btn-sm" onclick="addCustomField()">+ Add Field</button>
            </div>
          </div>
        </div>

        <div class="dv-card">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h2 class="dv-card-title">Existing Patient Form Fields</h2>
          </div>
          <div class="table-responsive">
            <table class="table dv-table">
              <thead>
                <tr>
                  <th>Field Key</th>
                  <th>Field Label</th>
                  <th>Section</th>
                  <th>Placeholder / Options</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody id="fieldManagerRows"></tbody>
            </table>
          </div>
        </div>
      </section>
