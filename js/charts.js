/* ================= CHARTS & METRICS (CHART.JS) ================= */
const sparkLeaderPlugin = {
  id: 'sparkLeaderPlugin',
  afterDatasetsDraw(chart) {
    const state = chart._leaderState;
    if (!state) return;
    const meta = chart.getDatasetMeta(0);
    const data = chart.data.datasets[0]?.data || [];
    if (!meta?.data?.length || !data.length) return;

    const idx = Math.max(0, Math.min(data.length - 1, state.activeIndex ?? data.length - 1));
    const pt = meta.data[idx];
    if (!pt) return;

    const { ctx, chartArea, width, height } = chart;
    const px = pt.x;
    const py = pt.y;
    const active = Boolean(state.isDragging || state.isHovering || state.pinned);

    ctx.save();

    // Vertical guide line from the active point to baseline
    ctx.beginPath();
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = active ? '#ffffff' : '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.moveTo(px, py);
    ctx.lineTo(px, chartArea.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Matte vertex dots when interacting so movable points are clear
    if (state.isDragging || state.isHovering) {
      meta.data.forEach((p, i) => {
        if (i === idx) return;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();
      });
    }

    // Solid matte outline + crisp white leading dot
    ctx.beginPath();
    ctx.arc(px, py, state.isDragging ? 7.5 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, state.isDragging ? 5 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Solid matte number pill near the leading dot
    const label = String(data[idx]) + (state.suffix || '');
    ctx.font = '700 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const textW = ctx.measureText(label).width;
    const pillW = Math.max(24, Math.ceil(textW + 12));
    const pillH = 19;
    const badgeX = Math.max(2, Math.min(width - pillW - 2, px - pillW / 2));
    let badgeY = py - pillH - 8;
    if (badgeY < 2) {
      badgeY = Math.min(height - pillH - 2, py + 9);
    }

    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(badgeX, badgeY, pillW, pillH, 999);
    } else {
      ctx.rect(badgeX, badgeY, pillW, pillH);
    }
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, badgeX + pillW / 2, badgeY + pillH / 2 + 0.5);

    ctx.restore();
  }
};

function getFlowHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem('sakina_stock_pts') || 'null');
    if (Array.isArray(saved) && saved.length >= 2) return saved;
  } catch (e) {}
  return [0, 0, 0, 0, 0, 0, 0];
}

function getTrackedMetricSeries(storageKey, currentValue) {
  const val = Number(currentValue) || 0;
  let arr = null;
  try {
    const raw = JSON.parse(localStorage.getItem('atraxix_spark_' + storageKey) || 'null');
    if (Array.isArray(raw) && raw.length >= 2) {
      arr = raw.map(n => Math.max(0, Number(n) || 0));
    }
  } catch (e) {}

  if (!arr) {
    arr = [0, 0, 0, 0, 0, 0, val];
  } else if (arr[arr.length - 1] !== val) {
    arr.push(val);
    arr = arr.slice(-7);
  }
  while (arr.length < 7) arr.unshift(0);
  try {
    localStorage.setItem('atraxix_spark_' + storageKey, JSON.stringify(arr));
  } catch (e) {}
  return arr;
}

function updateDashboardDateLabel() {
  const el = document.getElementById('dashboardDateLabel');
  if (!el) return;
  el.textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
}

function getCohortAtDate(dateStr) {
  return sakinaPatients.filter(p => (p.createdAt || '0000-00-00') <= dateStr);
}

function getSevenDayCohortSparklines() {
  const activePts = [];
  const recoveryPts = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const ds = toLocalDateStr(d);
    const cohort = getCohortAtDate(ds);
    const tot = cohort.length;
    const act = cohort.filter(p => p.status === 'Active' || p.status === 'Needs Follow-up').length;
    const comp = cohort.filter(p => p.status === 'Completed' || p.status === 'Stable').length;
    activePts.push(act);
    recoveryPts.push(tot > 0 ? Math.round((comp / tot) * 100) : 0);
  }
  return { activePts, recoveryPts };
}

function getSevenDaySessionSeries() {
  const counts = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const ds = toLocalDateStr(d);
    counts.push(sakinaAppointments.filter(a => a.date === ds).length);
  }
  return counts;
}

function computeKpiStats() {
  const total = sakinaPatients.length;
  const active = sakinaPatients.filter(p => p.status === 'Active' || p.status === 'Needs Follow-up').length;
  const completed = sakinaPatients.filter(p => p.status === 'Completed' || p.status === 'Stable').length;
  const recoveryPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const todayStr = toLocalDateStr();
  const currentMonth = todayStr.slice(0, 7);
  const todaySessions = sakinaAppointments.filter(a => a.date === todayStr).length;
  const newPatientsThisMonth = sakinaPatients.filter(p => (p.createdAt || '').startsWith(currentMonth)).length;
  const completedVisitsThisMonth = sakinaAppointments.filter(a =>
    (a.date || '').startsWith(currentMonth) &&
    (a.status === 'Completed' || (a.status === 'Confirmed' && a.date < todayStr))
  ).length;
  return { total, active, completed, recoveryPct, todayStr, currentMonth, todaySessions, newPatientsThisMonth, completedVisitsThisMonth };
}

function recordFlowPoint(dir) {
  const hist = getFlowHistory();
  let last = hist[hist.length - 1] || 0;
  if (dir === 'add') last += 1;
  else if (dir === 'remove') last = Math.max(0, last - 1);
  hist.push(last);
  localStorage.setItem('sakina_stock_pts', JSON.stringify(hist.slice(-30)));
  if (typeof dbRecordFlow === 'function') dbRecordFlow(last);
  updateDashboardMetrics();
  updateFlowChart();
}

function updateDashboardMetrics() {
  updateDashboardDateLabel();
  const stats = computeKpiStats();
  const { total, active, recoveryPct, todaySessions, newPatientsThisMonth, completedVisitsThisMonth } = stats;

  document.getElementById('statValPatients').textContent = String(total);
  document.getElementById('statValSessions').textContent = String(todaySessions);
  document.getElementById('statValActive').textContent = String(active);
  document.getElementById('statValRecovery').textContent = recoveryPct + '%';

  document.getElementById('statDeltaPatients').textContent = 'Up +' + newPatientsThisMonth + ' (This Month)';
  document.getElementById('statDeltaSessions').textContent = 'Up +' + todaySessions + ' (Active)';
  document.getElementById('statDeltaActive').textContent = 'Up +' + active + ' (In Care)';
  document.getElementById('statDeltaRecovery').textContent = recoveryPct + '% (Completed/Stable)';

  const ptCountEl = document.getElementById('patientsTotalCount');
  if (ptCountEl) {
    const isFiltered = typeof hasActivePatientFilters === 'function' && hasActivePatientFilters();
    ptCountEl.textContent = isFiltered && typeof getFilteredPatients === 'function'
      ? '(' + getFilteredPatients().length + ' / ' + total + ')'
      : '(' + total + ')';
  }
  const rNew = document.getElementById('reportNewPatients');
  if (rNew) {
    rNew.textContent = String(newPatientsThisMonth);
    rNew.title = 'Patients registered in ' + stats.currentMonth;
  }
  const rComp = document.getElementById('reportCompletedVisits');
  if (rComp) {
    rComp.textContent = String(completedVisitsThisMonth);
    rComp.title = 'Completed or past confirmed appointments in ' + stats.currentMonth;
  }

  // Program distribution
  const countProg = name => sakinaPatients.filter(p => p.program === name).length;
  const setDist = (lblId, barId, count) => {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    document.getElementById(lblId).textContent = count + ' patients - ' + pct + '%';
    document.getElementById(barId).style.width = pct + '%';
  };
  setDist('distAddictionLabel', 'distAddictionBar', countProg('Addiction Treatment'));
  setDist('distMentalLabel', 'distMentalBar', countProg('Mental Health'));
  setDist('distAftercareLabel', 'distAftercareBar', countProg('Aftercare'));

  renderKpiSparklines(stats);
}

function bindSparklineInteractions(canvas, canvasId) {
  if (canvas.dataset.sparkBound === '1') return;
  canvas.dataset.sparkBound = '1';

  const indexFromClientX = (chart, clientX) => {
    const rect = canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const pts = chart.getDatasetMeta(0)?.data || [];
    if (!pts.length) return 0;
    let bestIdx = 0;
    let bestDist = Infinity;
    pts.forEach((pt, i) => {
      const dist = Math.abs(pt.x - localX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    });
    return bestIdx;
  };

  canvas.addEventListener('pointerdown', (e) => {
    const chart = sparkCharts[canvasId];
    if (!chart?._leaderState) return;
    const st = chart._leaderState;
    const lastIdx = (chart.data.datasets[0]?.data?.length || 1) - 1;
    const idx = indexFromClientX(chart, e.clientX);
    st.isDragging = true;
    st.isHovering = true;
    st.pinned = idx < lastIdx;
    st.activeIndex = idx;
    canvas.closest('.dv-spark-box')?.classList.add('is-dragging');
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    chart.update('none');
  });

  canvas.addEventListener('pointermove', (e) => {
    const chart = sparkCharts[canvasId];
    if (!chart?._leaderState) return;
    const st = chart._leaderState;
    const lastIdx = (chart.data.datasets[0]?.data?.length || 1) - 1;
    const idx = indexFromClientX(chart, e.clientX);
    if (st.isDragging) {
      st.pinned = idx < lastIdx;
      if (st.activeIndex !== idx) {
        st.activeIndex = idx;
        chart.update('none');
      }
    } else if (e.pointerType === 'mouse' && !st.pinned) {
      st.isHovering = true;
      if (st.activeIndex !== idx) {
        st.activeIndex = idx;
        chart.update('none');
      }
    }
  });

  const endDrag = () => {
    const chart = sparkCharts[canvasId];
    if (!chart?._leaderState) return;
    chart._leaderState.isDragging = false;
    canvas.closest('.dv-spark-box')?.classList.remove('is-dragging');
    chart.update('none');
  };

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('pointerleave', () => {
    const chart = sparkCharts[canvasId];
    if (!chart?._leaderState) return;
    const st = chart._leaderState;
    st.isHovering = false;
    if (!st.isDragging && !st.pinned) {
      st.activeIndex = (chart.data.datasets[0]?.data?.length || 1) - 1;
    }
    chart.update('none');
  });

  canvas.addEventListener('dblclick', () => {
    const chart = sparkCharts[canvasId];
    if (!chart?._leaderState) return;
    const st = chart._leaderState;
    st.pinned = false;
    st.isHovering = false;
    st.activeIndex = (chart.data.datasets[0]?.data?.length || 1) - 1;
    chart.update('none');
  });
}

function buildSparkline(canvasId, data, suffix = '', minMax = 1, fillColor = '#b02851') {
  const ctx = document.getElementById(canvasId);
  if (!ctx || typeof Chart === 'undefined') return;
  const series = (Array.isArray(data) && data.length >= 2 ? data : [0, 0]).map(v => Math.max(0, Number(v) || 0));
  const yMax = Math.max(minMax, ...series);

  if (sparkCharts[canvasId]) sparkCharts[canvasId].destroy();
  const chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: series.map((_, i) => i),
      datasets: [{
        data: series,
        borderColor: '#ffffff',
        backgroundColor: fillColor,
        borderWidth: 2,
        fill: true,
        tension: 0.35,
        pointRadius: 0,
        pointHitRadius: 12
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 220 },
      layout: { padding: { top: 28, right: 14, bottom: 8, left: 10 } },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false },
        y: { display: false, min: 0, max: yMax }
      }
    },
    plugins: [sparkLeaderPlugin]
  });

  chart._leaderState = {
    activeIndex: series.length - 1,
    isDragging: false,
    isHovering: false,
    pinned: false,
    suffix
  };
  sparkCharts[canvasId] = chart;
  bindSparklineInteractions(ctx, canvasId);
}

function renderKpiSparklines(statsInput) {
  const stats = statsInput || computeKpiStats();
  const flowPts = getFlowHistory().slice(-7);
  while (flowPts.length < 7) flowPts.unshift(0);
  flowPts[flowPts.length - 1] = stats.total;

  const sessionPts = getSevenDaySessionSeries();
  const { activePts, recoveryPts } = getSevenDayCohortSparklines();

  buildSparkline('sparkPatientsCanvas', flowPts, '', 1, '#b82a54');
  buildSparkline('sparkSessionsCanvas', sessionPts, '', 1, '#4b43ad');
  buildSparkline('sparkActiveCanvas', activePts, '', 1, '#1b5d9c');
  buildSparkline('sparkRecoveryCanvas', recoveryPts, '%', 10, '#137051');
}

function getTimeframeSeries(tf) {
  const hist = getFlowHistory();
  if (tf === '1W') {
    const labels = [];
    const data = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const ds = toLocalDateStr(d);
      labels.push(offset === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }));
      data.push(getCohortAtDate(ds).length);
    }
    return { labels, data };
  }
  if (tf === '1M') {
    const offsets = [28, 21, 14, 7, 0];
    const labels = [];
    const data = [];
    offsets.forEach(offset => {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const ds = toLocalDateStr(d);
      labels.push(offset === 0 ? 'Today' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
      data.push(getCohortAtDate(ds).length);
    });
    return { labels, data };
  }
  if (tf === '1Y') {
    const labels = [];
    const data = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - offset + 1, 0);
      const capDate = offset === 0 ? toLocalDateStr(now) : toLocalDateStr(monthEnd);
      labels.push(monthEnd.toLocaleDateString('en-US', { month: 'short' }));
      data.push(getCohortAtDate(capDate).length);
    }
    return { labels, data };
  }
  const labels = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', 'Now'];
  const sliced = hist.slice(-7);
  while (sliced.length < 7) sliced.unshift(0);
  sliced[sliced.length - 1] = sakinaPatients.length;
  return { labels, data: sliced };
}

function updateFlowChart() {
  const ctx = document.getElementById('patientFlowCanvas');
  if (!ctx || typeof Chart === 'undefined') return;

  const { labels, data } = getTimeframeSeries(currentTimeframe);
  const last = data[data.length - 1] || 0;
  const first = data[0] || 0;
  const diff = last - first;
  const pct = first > 0 ? ((diff / first) * 100).toFixed(2) : '0.00';

  document.getElementById('mainChartQuote').textContent = String(last);
  document.getElementById('liveQuoteChange').textContent = (diff >= 0 ? 'Up +' : 'Down ') + diff + ' (' + pct + '%)';

  const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
  const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  if (flowChart) flowChart.destroy();
  flowChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Patients',
        data: data,
        borderColor: '#e91e63',
        backgroundColor: 'rgba(233, 30, 99, 0.12)',
        borderWidth: 2.5,
        fill: true,
        tension: 0.35,
        pointRadius: 3.5,
        pointBackgroundColor: '#e91e63'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          displayColors: false,
          backgroundColor: '#111827',
          borderColor: '#475569',
          borderWidth: 1,
          titleColor: '#cbd5e1',
          bodyColor: '#ffffff',
          padding: 8,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => ctx.parsed.y + ' Patients'
          }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: tickColor, font: { size: 11 } } },
        y: { beginAtZero: true, grid: { color: gridColor }, ticks: { precision: 0, color: tickColor, font: { size: 11 } } }
      }
    }
  });

  renderKpiSparklines();
}

function switchTimeframe(tf) {
  currentTimeframe = tf;
  const map = { '1D': 'Daily', '1W': 'Weekly', '1M': 'Monthly', '1Y': 'Yearly' };
  document.querySelectorAll('#timeframeGroup .btn').forEach(b => {
    b.classList.toggle('active', b.textContent.trim() === map[tf]);
  });
  updateFlowChart();
}
