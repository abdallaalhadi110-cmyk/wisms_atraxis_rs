    <!-- Top Navigation Bar -->
    <header class="dv-topbar">
      <div class="d-flex align-items-center gap-2 gap-md-3 min-w-0 flex-grow-1">
        <button type="button" class="dv-icon-circle" id="btnToggleSidebar" title="Toggle Menu" aria-label="Toggle Menu">
          <i class="bi bi-layout-sidebar" aria-hidden="true"></i>
        </button>
        <span class="dv-topbar-logo dv-logo-badge" title="PANTI WISMA ATARAXIS" aria-label="PANTI WISMA ATARAXIS Logo"><img src="images/clinic-logo.png" alt="PANTI WISMA ATARAXIS Logo" /></span>
        <div class="dv-search-top d-none d-md-flex">
          <i class="bi bi-search dv-search-icon" aria-hidden="true"></i>
          <input id="globalTopSearch" type="search" class="form-control" autocomplete="off" placeholder="Search patients, appointments, plans..." oninput="filterPatientsGlobal(this.value, this)" onsearch="filterPatientsGlobal(this.value, this)" onfocus="renderGlobalSearchDropdown(this)" onkeydown="onGlobalSearchKey(event, this)" />
          <div id="globalSearchResults" class="dv-search-results d-none" role="listbox" aria-label="Search results"></div>
        </div>
      </div>

      <div class="d-flex align-items-center gap-2 flex-shrink-0">
        <div class="dv-pill-group">
          <button type="button" id="dbStatusBadge" class="dv-pill-btn is-connecting" onclick="notifyDbStatus()" title="Connecting MySQL..." aria-label="Database status: Connecting MySQL">
            <span class="dv-status-dot" aria-hidden="true"></span>
          </button>
          <button type="button" id="btnMobileSearch" class="dv-pill-btn d-inline-flex d-md-none" title="Search Patients" aria-label="Search Patients" aria-expanded="false">
            <i class="bi bi-search" aria-hidden="true"></i>
          </button>
          <button type="button" id="btnThemeToggle" class="dv-pill-btn" onclick="toggleTheme()" title="Toggle Dark Mode" aria-label="Toggle Dark Mode">
            <i class="bi bi-moon-stars" aria-hidden="true"></i>
          </button>
          <?php if (isAdminUser($authUser ?? null)): ?>
          <button type="button" class="dv-pill-btn" onclick="switchView('settings')" title="Settings &amp; Fields" aria-label="Settings &amp; Fields">
            <i class="bi bi-sliders" aria-hidden="true"></i>
          </button>
          <?php endif; ?>
          <a href="logout.php" class="dv-pill-btn d-none d-md-inline-flex text-decoration-none" title="Sign Out" aria-label="Sign Out">
            <i class="bi bi-door-open" aria-hidden="true"></i>
          </a>
        </div>
        <button type="button" class="btn-pink dv-topbar-cta" onclick="openNewPatientModal()">
          <i class="bi bi-plus-lg" aria-hidden="true"></i>
          <span>New<span class="d-none d-md-inline"> Patient</span></span>
        </button>
      </div>
    </header>
    <div class="dv-mobile-search-wrap d-md-none" id="mobileSearchWrap">
      <div class="dv-search-top dv-search-mobile">
        <i class="bi bi-search dv-search-icon" aria-hidden="true"></i>
        <input id="mobileTopSearch" type="search" class="form-control" autocomplete="off" placeholder="Search patients, appointments, plans..." oninput="filterPatientsGlobal(this.value, this)" onsearch="filterPatientsGlobal(this.value, this)" onfocus="renderGlobalSearchDropdown(this)" onkeydown="onGlobalSearchKey(event, this)" />
        <div id="mobileSearchResults" class="dv-search-results d-none" role="listbox" aria-label="Search results"></div>
      </div>
    </div>
