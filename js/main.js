/* ================= BOOTSTRAP INIT ================= */
(async function initApp() {
  const savedTheme = localStorage.getItem('atraxix_theme') || 'light';
  document.documentElement.setAttribute('data-bs-theme', savedTheme);
  syncThemeToggleButton(savedTheme);

  const mobileSearchBtn = document.getElementById('btnMobileSearch');
  const mobileSearchWrap = document.getElementById('mobileSearchWrap');
  mobileSearchBtn?.addEventListener('click', () => {
    const isOpen = mobileSearchWrap?.classList.toggle('open');
    mobileSearchBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) document.getElementById('mobileTopSearch')?.focus();
  });

  document.querySelectorAll('.dv-nav-btn[data-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  const wrapper = document.getElementById('dvWrapper');
  const sidebar = document.getElementById('dvSidebar');
  const toggleBtn = document.getElementById('btnToggleSidebar');
  const sidebarBackdrop = document.getElementById('dvSidebarBackdrop');

  const closeMobileSidebar = () => {
    setMobileSidebarOpen(false);
  };

  toggleBtn?.addEventListener('click', () => {
    if (window.innerWidth < 992) {
      setMobileSidebarOpen(!wrapper?.classList.contains('mobile-open'));
    } else {
      wrapper?.classList.toggle('sidebar-collapsed');
    }
  });

  sidebarBackdrop?.addEventListener('click', closeMobileSidebar);

  const blockBackgroundScroll = (e) => {
    if (!wrapper?.classList.contains('mobile-open')) return;
    if (!sidebar?.contains(e.target)) {
      e.preventDefault();
    }
  };
  document.addEventListener('wheel', blockBackgroundScroll, { passive: false });
  document.addEventListener('touchmove', blockBackgroundScroll, { passive: false });

  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('.dv-search-top')) {
      if (typeof hideGlobalSearchDropdown === 'function') hideGlobalSearchDropdown();
    }
    if (!wrapper?.classList.contains('mobile-open')) return;
    if (sidebar?.contains(e.target) || toggleBtn?.contains(e.target)) return;
    closeMobileSidebar();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMobileSidebar();
      if (typeof hideGlobalSearchDropdown === 'function') hideGlobalSearchDropdown();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 992) closeMobileSidebar();
  });

  document.getElementById('btnSidebarHelp')?.addEventListener('click', () => {
    closeMobileSidebar();
  });

  document.getElementById('sidebarProfileBox').addEventListener('click', () => {
    showToast('Account: ' + (window.activeClinicianName || 'Admin') + ' - ' + (window.activeUserRole || 'Admin'));
  });

  if (typeof updateDashboardDateLabel === 'function') updateDashboardDateLabel();

  await dbReady();
  await dbGetPatients();

  renderAllTables();
  selectPatient(selectedPatientId || sakinaPatients[0]?.id || '', false);
  renderAppointments();
  renderTreatmentPlans();
  renderFieldManagerTable();
  updateFlowChart();
})();
