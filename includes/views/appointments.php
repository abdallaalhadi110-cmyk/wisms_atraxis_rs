      <!-- ==================== 3. APPOINTMENTS VIEW ==================== -->
      <section id="appointments" class="dv-view">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 style="font-size:24px;font-weight:800;margin:0;">Appointments</h1>
          </div>
          <button type="button" class="btn-pink" onclick="openAppointmentModal()">+ Book Appointment</button>
        </div>

        <div class="dv-card">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h2 class="dv-card-title" id="appointmentsDateHeading">Today</h2>
            <div class="d-flex gap-2">
              <button type="button" class="btn-outline-dv btn-sm" onclick="shiftAppointmentDay(-1)">Previous Day</button>
              <button type="button" class="btn-outline-dv btn-sm" onclick="shiftAppointmentDay(0)">Today</button>
              <button type="button" class="btn-outline-dv btn-sm" onclick="shiftAppointmentDay(1)">Next Day</button>
            </div>
          </div>
          <div id="appointmentsList"></div>
        </div>
      </section>

