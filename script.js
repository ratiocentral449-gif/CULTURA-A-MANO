// ================= ESTADO GLOBAL DE LA APLICACIÓN =================
const state = {
  currentView: 'inicio',
  navigationHistory: [], // Historial de subsecciones visitadas
  undoStack: [],         // Pila para deshacer cualquier acción
  currentUser: null,     // Usuario autenticado { name, email }
  bookings: [],          // Reservas pagadas [{ id, title, venue, schedule, amount, status, rescheduled }]
  scheduleUpdateToggle: false
};

// Datos base de Sedes y Horarios
const venuesData = [
  {
    id: 'sede-centro',
    name: 'Sede Centro Histórico — Casa de las Artes',
    address: 'Jr. Ancash 245, Centro Histórico',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=700&q=80',
    schedules: [
      { presentation: 'Raíces Vivas: Textiles y Memoria', day: 'Martes y Jueves', time: '16:00 hrs' },
      { presentation: 'Taller de Danzas Tradicionales', day: 'Sábados', time: '10:30 hrs' }
    ]
  },
  {
    id: 'sede-miraflores',
    name: 'Sede Miraflores — Centro Cultural',
    address: 'Av. Larco 780, Miraflores (A 1.1 km de tu ubicación)',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=700&q=80',
    schedules: [
      { presentation: 'Gala de Danzas Regionales', day: 'Hoy (Viernes)', time: '18:30 hrs' },
      { presentation: 'Rostros del Barrio en Movimiento', day: 'Miércoles y Viernes', time: '17:00 hrs' }
    ]
  },
  {
    id: 'sede-barranco',
    name: 'Sede Barranco — Espacio Escénico',
    address: 'Calle Domeyer 112, Barranco',
    image: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=700&q=80',
    schedules: [
      { presentation: 'Laboratorio de Pintura y Muralismo', day: 'Jueves', time: '15:30 hrs' },
      { presentation: 'Ensamble de Percusión y Ritmo', day: 'Sábados', time: '16:00 hrs' }
    ]
  }
];

// ================= UTILIDADES DE NOTIFICACIÓN E HISTORIAL =================
function showToast(message) {
  const toast = document.getElementById('toastNotification');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3400);
}

function recordAction(description, undoFn) {
  state.undoStack.push({ description, undoFn });
  updateToolbarUI();
}

function updateToolbarUI() {
  const btnBack = document.getElementById('btnGoBack');
  const btnUndo = document.getElementById('btnUndo');
  const undoCount = document.getElementById('undoCount');

  btnBack.disabled = state.navigationHistory.length === 0;
  btnUndo.disabled = state.undoStack.length === 0;
  undoCount.textContent = state.undoStack.length;
}

// ================= NAVEGACIÓN ENTRE SUBSECCIONES =================
function navigateTo(viewName, options = { pushHistory: true, recordUndo: true }) {
  if (!viewName || viewName === state.currentView) {
    closeHamburgerMenu();
    return;
  }

  const previousView = state.currentView;

  if (options.pushHistory) {
    state.navigationHistory.push(previousView);
  }

  if (options.recordUndo) {
    recordAction(`Cambio de sección a ${viewName}`, () => {
      navigateTo(previousView, { pushHistory: false, recordUndo: false });
      showToast(`Acción deshecha: regresaste a ${previousView.toUpperCase()}.`);
    });
  }

  state.currentView = viewName;

  document.querySelectorAll('.page-view').forEach(sec => sec.classList.remove('active'));
  const targetSection = document.getElementById(`view-${viewName}`);
  if (targetSection) targetSection.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === viewName);
  });

  closeHamburgerMenu();
  updateToolbarUI();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeHamburgerMenu() {
  const toggle = document.getElementById('menu-toggle');
  if (toggle) toggle.checked = false;
}

// ================= BUSCADOR PRINCIPAL EN INICIO =================
function setupProjectSearch() {
  const searchInput = document.getElementById('projectSearchInput');
  const clearBtn = document.getElementById('clearProjectSearch');
  const searchableItems = document.querySelectorAll('[data-searchable]');
  const emptyMsg = document.getElementById('noProjectResults');

  function filterProjectInfo() {
    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    searchableItems.forEach(item => {
      const text = item.textContent.toLowerCase();
      if (!query || text.includes(query)) {
        item.classList.remove('hidden');
        item.classList.toggle('highlight-match', query.length > 0);
        visibleCount++;
      } else {
        item.classList.add('hidden');
        item.classList.remove('highlight-match');
      }
    });

    emptyMsg.classList.toggle('hidden', visibleCount > 0);
  }

  searchInput.addEventListener('input', filterProjectInfo);

  clearBtn.addEventListener('click', () => {
    const prevValue = searchInput.value;
    if (!prevValue) return;
    recordAction('Limpiar búsqueda principal', () => {
      searchInput.value = prevValue;
      filterProjectInfo();
    });
    searchInput.value = '';
    filterProjectInfo();
  });
}

// ================= AUTENTICACIÓN (REGISTRO / INICIO DE SESIÓN) =================
function updateAuthUI() {
  const headerControls = document.getElementById('authHeaderControls');
  const midAuthGroup = document.getElementById('midAuthGroup');
  const sessionBanner = document.getElementById('sessionStatusBanner');

  if (state.currentUser) {
    headerControls.innerHTML = `
      <span style="font-size:0.85rem;font-weight:700;color:#2f855a;">👤 ${state.currentUser.name}</span>
      <button type="button" class="btn-outline" id="logoutBtnHeader">Cerrar sesión</button>
    `;
    midAuthGroup.innerHTML = `
      <span style="font-weight:700;color:#2f855a;">Hola, ${state.currentUser.name}</span>
      <button type="button" class="btn-outline" id="logoutBtnMid">Cerrar sesión</button>
    `;
    sessionBanner.innerHTML = `Sesión activa: <strong>${state.currentUser.name}</strong> (${state.currentUser.email})`;

    document.getElementById('logoutBtnHeader').addEventListener('click', handleLogout);
    document.getElementById('logoutBtnMid').addEventListener('click', handleLogout);
  } else {
    headerControls.innerHTML = `
      <button type="button" class="btn-outline" id="openLoginBtn">Iniciar sesión</button>
      <button type="button" class="btn-primary" id="openRegisterBtn">Registrarse</button>
    `;
    midAuthGroup.innerHTML = `
      <button type="button" class="btn-outline" data-open-login>Iniciar sesión</button>
      <button type="button" class="btn-primary" data-open-register>Registrarse</button>
    `;
    sessionBanner.innerHTML = `Modo visitante — <a href="#" id="quickRegisterLink">Regístrate</a> para reservar actividades.`;

    bindAuthModalTriggers();
  }

  renderActivityReservationPanel();
  renderRefundOptions();
}

function handleLogout() {
  const previousUser = { ...state.currentUser };
  recordAction('Cerrar sesión', () => {
    state.currentUser = previousUser;
    updateAuthUI();
    showToast('Sesión restaurada.');
  });
  state.currentUser = null;
  updateAuthUI();
  showToast('Has cerrado sesión.');
}

// ================= TERCER SEGMENTO OBJETIVO: MENÚ "RESERVA AQUÍ" EN ACTIVIDADES =================
function renderActivityReservationPanel() {
  const panel = document.getElementById('activityReservationPanel');

  if (!state.currentUser) {
    panel.innerHTML = `
      <h3>🔒 Reserva aquí</h3>
      <p>Para reservar un cupo en nuestras actividades culturales necesitas <strong>iniciar sesión o registrarte</strong>.</p>
      <div style="display:flex;flex-direction:column;gap:0.6rem;margin-top:1rem;">
        <button type="button" class="btn-primary" id="gateRegisterBtn">Registrarme para reservar</button>
        <button type="button" class="btn-outline" id="gateLoginBtn">Ya tengo cuenta (Iniciar sesión)</button>
      </div>
    `;
    document.getElementById('gateRegisterBtn').addEventListener('click', () => openModal('registerModal'));
    document.getElementById('gateLoginBtn').addEventListener('click', () => openModal('loginModal'));
    return;
  }

  // Usuario registrado/logueado: se despliega el menú completo de "Reserva aquí"
  panel.innerHTML = `
    <h3>✅ Reserva aquí</h3>
    <p>Bienvenido/a <strong>${state.currentUser.name}</strong>. Selecciona tu actividad y confirma tu cupo:</p>
    <form id="activityBookingForm" class="reserve-form">
      <label for="bookActivitySelect">Actividad cultural:</label>
      <select id="bookActivitySelect" required>
        <option value="Taller de Danzas Tradicionales|25">Taller de Danzas Tradicionales (S/ 25.00)</option>
        <option value="Laboratorio de Pintura y Muralismo|30">Laboratorio de Pintura y Muralismo (S/ 30.00)</option>
        <option value="Ensamble de Percusión y Ritmo|20">Ensamble de Percusión y Ritmo (S/ 20.00)</option>
      </select>

      <label for="bookVenueSelect">Sede preferida:</label>
      <select id="bookVenueSelect" required>
        <option value="Sede Centro Histórico">Sede Centro Histórico (Sábados 10:30 hrs)</option>
        <option value="Sede Miraflores">Sede Miraflores (Viernes 18:30 hrs)</option>
        <option value="Sede Barranco">Sede Barranco (Jueves 15:30 hrs)</option>
      </select>

      <label for="bookTickets">Cantidad de cupos:</label>
      <input type="number" id="bookTickets" min="1" max="5" value="1" required />

      <button type="submit" class="btn-primary full-width">Confirmar y pagar reserva</button>
    </form>
  `;

  document.getElementById('activityBookingForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const [title, unitPriceStr] = document.getElementById('bookActivitySelect').value.split('|');
    const venue = document.getElementById('bookVenueSelect').value;
    const tickets = parseInt(document.getElementById('bookTickets').value, 10) || 1;
    const totalAmount = Number(unitPriceStr) * tickets;

    const newBooking = {
      id: 'RES-' + Date.now().toString().slice(-4),
      title,
      venue,
      schedule: venue === 'Sede Miraflores' ? 'Viernes 18:30 hrs' : 'Sábado 10:30 hrs',
      amount: totalAmount,
      status: 'Activa',
      rescheduled: false
    };

    state.bookings.push(newBooking);
    renderRefundOptions();

    recordAction(`Reserva ${newBooking.id}`, () => {
      state.bookings = state.bookings.filter(b => b.id !== newBooking.id);
      renderRefundOptions();
      showToast(`Reserva ${newBooking.id} deshecha.`);
    });

    showToast(`¡Reserva confirmada (${newBooking.id}) por S/ ${totalAmount.toFixed(2)}! Puedes verla en Horarios.`);
  });
}

// ================= HORARIOS, SEDES, ACTUALIZACIÓN Y DEVOLUCIONES =================
function renderVenues(filterText = '') {
  const container = document.getElementById('venuesListContainer');
  const query = filterText.trim().toLowerCase();

  const filtered = venuesData.filter(v => {
    const inVenue = v.name.toLowerCase().includes(query) || v.address.toLowerCase().includes(query);
    const inSched = v.schedules.some(s =>
      s.presentation.toLowerCase().includes(query) ||
      s.day.toLowerCase().includes(query) ||
      s.time.toLowerCase().includes(query)
    );
    return !query || inVenue || inSched;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<p class="project-info-card">No se encontraron sedes u horarios para "${filterText}".</p>`;
    return;
  }

  container.innerHTML = filtered.map(venue => `
    <article class="venue-card">
      <img src="${venue.image}" alt="${venue.name}" />
      <div class="venue-details">
        <h3>${venue.name}</h3>
        <p class="venue-address">📍 ${venue.address}</p>
        <table class="schedule-table">
          <thead>
            <tr>
              <th>Presentación / Taller</th>
              <th>Días</th>
              <th>Horario</th>
            </tr>
          </thead>
          <tbody>
            ${venue.schedules.map(s => `
              <tr>
                <td>${s.presentation}</td>
                <td>${s.day}</td>
                <td><strong>${s.time}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </article>
  `).join('');
}

function setupSchedulesControls() {
  const scheduleSearch = document.getElementById('scheduleSearchInput');
  const btnRefresh = document.getElementById('btnRefreshSchedules');
  const alertBox = document.getElementById('scheduleStatusAlert');
  const btnSwitchConvenient = document.getElementById('btnSwitchConvenientSlot');

  scheduleSearch.addEventListener('input', () => {
    renderVenues(scheduleSearch.value);
  });

  // Botón actualizar horarios: indica si hubo o no cambio según la reserva del usuario
  btnRefresh.addEventListener('click', () => {
    const activeBookings = state.bookings.filter(b => b.status === 'Activa');
    alertBox.classList.remove('hidden', 'info', 'warning');

    if (activeBookings.length === 0) {
      alertBox.classList.add('info');
      alertBox.innerHTML = `✅ Horarios actualizados al instante. Actualmente <strong>no tienes reservas activas</strong>; todas las sedes operan en su horario habitual.`;
      showToast('Horarios actualizados.');
      return;
    }

    // Alterna simulación realista de verificación de cambio de horario en reserva
    state.scheduleUpdateToggle = !state.scheduleUpdateToggle;
    const targetBooking = activeBookings[0];

    if (state.scheduleUpdateToggle) {
      const prevSchedule = targetBooking.schedule;
      targetBooking.schedule = 'Reprogramado: 19:30 hrs (Cambio de sala)';
      targetBooking.rescheduled = true;

      recordAction('Actualización de horario detectada', () => {
        targetBooking.schedule = prevSchedule;
        targetBooking.rescheduled = false;
        alertBox.classList.add('hidden');
        renderRefundOptions();
      });

      alertBox.classList.add('warning');
      alertBox.innerHTML = `⚠️ <strong>¡Aviso de cambio de horario!</strong> Tu reserva <strong>${targetBooking.id} (${targetBooking.title})</strong> tuvo una modificación de horario. Revisa el cuadro <strong>"DISPONIBLE AHORA"</strong> a la derecha para elegir una sede cercana conveniente o solicita una devolución abajo.`;
    } else {
      alertBox.classList.add('info');
      alertBox.innerHTML = `✅ Horarios verificados: <strong>No hubo cambios de horario</strong> para tu reserva <strong>${targetBooking.id} (${targetBooking.title})</strong>.`;
    }

    renderRefundOptions();
  });

  // Botón en "DISPONIBLE AHORA" para tomar el horario conveniente en sede cercana
  btnSwitchConvenient.addEventListener('click', () => {
    if (!state.currentUser) {
      showToast('Inicia sesión o regístrate para reservar o reasignar en la sede cercana.');
      openModal('registerModal');
      return;
    }

    const activeBookings = state.bookings.filter(b => b.status === 'Activa');
    if (activeBookings.length > 0) {
      const booking = activeBookings[0];
      const oldVenue = booking.venue;
      const oldSched = booking.schedule;

      booking.venue = 'Sede Miraflores – Centro Cultural';
      booking.schedule = 'Hoy — 18:30 hrs (Sala Principal)';
      booking.rescheduled = false;

      recordAction('Reasignar a DISPONIBLE AHORA', () => {
        booking.venue = oldVenue;
        booking.schedule = oldSched;
        renderRefundOptions();
        showToast('Reasignación deshecha.');
      });

      renderRefundOptions();
      showToast(`Tu reserva ${booking.id} fue reasignada a Sede Miraflores (Hoy 18:30 hrs).`);
    } else {
      const quickBooking = {
        id: 'RES-' + Date.now().toString().slice(-4),
        title: 'Gala de Danzas Regionales',
        venue: 'Sede Miraflores – Centro Cultural',
        schedule: 'Hoy — 18:30 hrs',
        amount: 25,
        status: 'Activa',
        rescheduled: false
      };
      state.bookings.push(quickBooking);
      renderRefundOptions();
      recordAction(`Reserva rápida ${quickBooking.id}`, () => {
        state.bookings = state.bookings.filter(b => b.id !== quickBooking.id);
        renderRefundOptions();
      });
      showToast(`¡Reservado en Sede Miraflores hoy a las 18:30 hrs (${quickBooking.id})!`);
    }
  });
}

function renderRefundOptions() {
  const select = document.getElementById('refundBookingSelect');
  const activeBookings = state.bookings.filter(b => b.status === 'Activa');

  if (activeBookings.length === 0) {
    select.innerHTML = `<option value="">-- No tienes reservas activas para devolver --</option>`;
    return;
  }

  select.innerHTML = activeBookings.map(b => `
    <option value="${b.id}">
      ${b.id} | ${b.title} (${b.venue}) — Pagado: S/ ${b.amount.toFixed(2)}
    </option>
  `).join('');
}

function setupRefundForm() {
  const refundForm = document.getElementById('refundForm');
  const feedback = document.getElementById('refundFeedback');

  refundForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const bookingId = document.getElementById('refundBookingSelect').value;
    if (!bookingId) {
      feedback.style.color = '#c53030';
      feedback.textContent = 'No hay ninguna reserva activa seleccionada.';
      return;
    }

    const booking = state.bookings.find(b => b.id === bookingId);
    if (!booking) return;

    booking.status = 'Reembolsada';
    renderRefundOptions();

    recordAction(`Devolución de ${booking.id}`, () => {
      booking.status = 'Activa';
      renderRefundOptions();
      feedback.textContent = '';
      showToast(`Devolución de ${booking.id} deshecha: la reserva vuelve a estar activa.`);
    });

    feedback.style.color = '#2f855a';
    feedback.textContent = `✔ Devolución aprobada por S/ ${booking.amount.toFixed(2)} para la reserva ${booking.id}.`;
    document.getElementById('refundReason').value = '';
    showToast(`Reembolso procesado: S/ ${booking.amount.toFixed(2)} devueltos.`);
  });
}

// ================= MODALES Y BOTONES DE HISTORIAL =================
function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function bindAuthModalTriggers() {
  document.querySelectorAll('#openLoginBtn, [data-open-login]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeHamburgerMenu();
      openModal('loginModal');
    });
  });

  document.querySelectorAll('#openRegisterBtn, [data-open-register], #quickRegisterLink').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      closeHamburgerMenu();
      openModal('registerModal');
    });
  });
}

function setupModalsAndForms() {
  bindAuthModalTriggers();

  document.getElementById('openPrivacyModalBtn').addEventListener('click', () => openModal('privacyModal'));

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  // Formulario de Registro
  document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();

    state.currentUser = { name, email };
    closeModal('registerModal');
    updateAuthUI();

    recordAction(`Registro de usuario ${name}`, () => {
      state.currentUser = null;
      updateAuthUI();
      showToast('Registro deshecho.');
    });

    showToast(`¡Bienvenido/a, ${name}! Ya puedes usar el menú "Reserva aquí" en Actividades.`);
  });

  // Formulario de Inicio de Sesión
  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const nameFromEmail = email.split('@')[0];

    state.currentUser = { name: nameFromEmail, email };
    closeModal('loginModal');
    updateAuthUI();

    recordAction(`Inicio de sesión de ${nameFromEmail}`, () => {
      state.currentUser = null;
      updateAuthUI();
      showToast('Inicio de sesión deshecho.');
    });

    showToast(`Sesión iniciada como ${nameFromEmail}.`);
  });
}

// ================= INICIALIZACIÓN =================
document.addEventListener('DOMContentLoaded', () => {
  // Enlaces de navegación (menú hamburguesa, menú en fila de mitad de página, botones internos)
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(el.dataset.nav);
    });
  });

  // Botón regresar a la subsección anterior
  document.getElementById('btnGoBack').addEventListener('click', () => {
    if (state.navigationHistory.length === 0) return;
    const prev = state.navigationHistory.pop();
    navigateTo(prev, { pushHistory: false, recordUndo: false });
    showToast(`Regresaste a la sección anterior (${prev.toUpperCase()}).`);
  });

  // Botón regresar a la página principal
  document.getElementById('btnGoHome').addEventListener('click', () => {
    navigateTo('inicio', { pushHistory: true, recordUndo: true });
  });

  // Botón deshacer cualquier acción realizada
  document.getElementById('btnUndo').addEventListener('click', () => {
    if (state.undoStack.length === 0) return;
    const lastAction = state.undoStack.pop();
    lastAction.undoFn();
    updateToolbarUI();
  });

  setupProjectSearch();
  renderVenues();
  setupSchedulesControls();
  setupRefundForm();
  setupModalsAndForms();
  updateAuthUI();
  updateToolbarUI();
});
