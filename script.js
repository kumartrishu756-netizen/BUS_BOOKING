
'use strict';


/* =====================================
   KARNATAKA DISTRICTS
===================================== */

const districts = [
  'Bagalkote',
  'Ballari',
  'Belagavi',
  'Bengaluru Rural',
  'Bengaluru Urban',
  'Bidar',
  'Chamarajanagar',
  'Chikkaballapura',
  'Chikkamagaluru',
  'Chitradurga',
  'Dakshina Kannada',
  'Davanagere',
  'Dharwad',
  'Gadag',
  'Hassan',
  'Haveri',
  'Kalaburagi',
  'Kodagu',
  'Kolar',
  'Koppal',
  'Mandya',
  'Mysuru',
  'Raichur',
  'Ramanagara',
  'Shivamogga',
  'Tumakuru',
  'Udupi',
  'Uttara Kannada',
  'Vijayapura',
  'Vijayanagara',
  'Yadgir'
];


/* =====================================
   SAMPLE BUS DATA
===================================== */

const busTemplates = [

  {
    operator: 'Jungle Express',
    type: 'AC Sleeper',
    departure: '21:30',
    arrival: '05:30',
    duration: '8h 00m',
    price: 899,
    tag: 'Popular choice'
  },

  {
    operator: 'GreenLine Travels',
    type: 'Non-AC Seater',
    departure: '07:15',
    arrival: '14:00',
    duration: '6h 45m',
    price: 549,
    tag: 'Budget friendly'
  },

  {
    operator: 'Forest Rider',
    type: 'AC Seater',
    departure: '13:00',
    arrival: '20:10',
    duration: '7h 10m',
    price: 699,
    tag: 'Comfort ride'
  }

];


/* =====================================
   APPLICATION STATE
===================================== */

const state = {

  userName: '',
  userEmail: '',

  from: '',
  to: '',
  date: '',

  buses: [],

  selectedBus: null,
  selectedSeats: [],

  passengers: [],

  contactPhone: '',
  contactEmail: '',

  bookingId: ''

};


/* =====================================
   HELPER FUNCTIONS
===================================== */

const $ = (id) => document.getElementById(id);


function showToast(message) {

  const toast = $('toast');

  if (!toast) return;

  toast.textContent = message;

  toast.classList.add('show');

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {

    toast.classList.remove('show');

  }, 2600);

}


function money(amount) {

  return `₹${Number(amount).toLocaleString('en-IN')}`;

}


function formatDate(dateString) {

  if (!dateString) return '—';

  return new Date(`${dateString}T00:00:00`)
    .toLocaleDateString('en-IN', {

      day: '2-digit',
      month: 'short',
      year: 'numeric'

    });

}


function escapeHTML(value) {

  return String(value).replace(/[&<>"']/g, character => {

    const replacements = {

      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'

    };

    return replacements[character];

  });

}


/* =====================================
   SCREEN NAVIGATION
===================================== */

const progressForScreen = {

  login: 1,
  welcome: 1,
  search: 2,
  results: 3,
  seats: 3,
  passengers: 4,
  confirmation: 5

};


function showScreen(screenName) {

  document.querySelectorAll('.screen').forEach(screen => {

    screen.classList.toggle(
      'active',
      screen.dataset.screen === screenName
    );

  });


  const progress = $('journeyProgress');

  const logout = $('logoutButton');


  progress.classList.toggle(
    'hidden',
    screenName === 'login'
  );

  logout.classList.toggle(
    'hidden',
    screenName === 'login'
  );


  const current = progressForScreen[screenName] || 1;


  document.querySelectorAll('.progress-step').forEach(step => {

    const number = Number(step.dataset.progress);

    step.classList.toggle(
      'active',
      number === current
    );

    step.classList.toggle(
      'done',
      number < current
    );

  });


  window.scrollTo({

    top: 0,
    behavior: 'smooth'

  });

}


/* =====================================
   INITIALIZE DISTRICTS
===================================== */

function populateDistricts() {

  const options = districts.map(district => {

    return `

      <option value="${escapeHTML(district)}">
        ${escapeHTML(district)}
      </option>

    `;

  }).join('');


  $('fromCity').innerHTML =
    '<option value="">Select starting district</option>' +
    options;

  $('toCity').innerHTML =
    '<option value="">Select destination district</option>' +
    options;


  $('fromCity').value = 'Mysuru';

  $('toCity').value = 'Bengaluru Urban';


  // Get today's local date.
  const now = new Date();

  const today = new Date(

    now.getTime() - now.getTimezoneOffset() * 60000

  ).toISOString().slice(0, 10);


  $('journeyDate').min = today;

  $('journeyDate').value = today;

}


/* =====================================
   LOGIN
===================================== */

$('loginForm').addEventListener('submit', event => {

  event.preventDefault();


  state.userName = $('loginName').value.trim();

  state.userEmail = $('loginEmail').value.trim();


  if (!state.userName || !state.userEmail) {

    showToast('Please enter your name and email.');

    return;

  }


  const firstName = state.userName.split(' ')[0];

  $('welcomeName').textContent = firstName;


  showScreen('welcome');

});


/* =====================================
   WELCOME TO SEARCH
===================================== */

$('startSearchButton').addEventListener('click', () => {

  showScreen('search');

});


/* =====================================
   SWAP LOCATIONS
===================================== */

$('swapButton').addEventListener('click', () => {

  const from = $('fromCity').value;

  const to = $('toCity').value;


  $('fromCity').value = to;

  $('toCity').value = from;

});


/* =====================================
   SEARCH BUSES
===================================== */

$('searchForm').addEventListener('submit', event => {

  event.preventDefault();


  state.from = $('fromCity').value;

  state.to = $('toCity').value;

  state.date = $('journeyDate').value;


  if (!state.from || !state.to || !state.date) {

    showToast('Please fill all journey details.');

    return;

  }


  if (state.from === state.to) {

    showToast('Choose two different districts.');

    return;

  }


  const today = new Date();

  today.setHours(0, 0, 0, 0);


  const selectedDate =
    new Date(`${state.date}T00:00:00`);


  if (selectedDate < today) {

    showToast('Please select today or a future date.');

    return;

  }


  buildBusResults();

  showScreen('results');

});


/* =====================================
   GENERATE BUS RESULTS
===================================== */

function buildBusResults() {

  const routeIndex = Math.abs(

    districts.indexOf(state.from) -
    districts.indexOf(state.to)

  );


  const adjustment = Math.min(routeIndex * 7, 180);


  state.buses = busTemplates.map((bus, index) => {

    return {

      ...bus,

      id: `JR-${index + 1}`,

      price: bus.price + adjustment,

      availableSeats: [18, 24, 12][index]

    };

  });


  $('resultsRouteTitle').textContent =
    `${state.from} → ${state.to}`;


  $('resultsDateText').textContent =
    `Journey date: ${formatDate(state.date)} · ${state.buses.length} sample buses`;


  $('busResults').innerHTML = state.buses.map(bus => {

    return `

      <article class="bus-card">

        <div class="bus-name">

          <strong>${escapeHTML(bus.operator)}</strong>

          <span>
            ${escapeHTML(bus.type)} · ${escapeHTML(bus.tag)}
          </span>

        </div>


        <div class="bus-time">

          <div>

            <strong>${escapeHTML(bus.departure)}</strong>

            <small>${escapeHTML(state.from)}</small>

          </div>

          <div class="time-line"></div>

          <div>

            <strong>${escapeHTML(bus.arrival)}</strong>

            <small>${escapeHTML(state.to)}</small>

          </div>

        </div>


        <div class="bus-price">

          <strong>${money(bus.price)}</strong>

          <small>
            ${bus.availableSeats} seats shown available
          </small>

        </div>


        <button
          class="primary-button choose-bus-button"
          type="button"
          data-bus-id="${bus.id}">

          Choose bus <span>→</span>

        </button>

      </article>

    `;

  }).join('');

}


/* =====================================
   SELECT BUS
===================================== */

$('busResults').addEventListener('click', event => {

  const button = event.target.closest('.choose-bus-button');

  if (!button) return;

  selectBus(button.dataset.busId);

});


function selectBus(busId) {

  state.selectedBus = state.buses.find(

    bus => bus.id === busId

  );


  if (!state.selectedBus) {

    showToast('Please select a valid bus.');

    return;

  }


  state.selectedSeats = [];

  state.passengers = [];


  $('seatBusSummary').textContent =

    `${state.selectedBus.operator} · ${state.selectedBus.type} · ${state.selectedBus.departure} departure`;


  $('seatRouteSummary').textContent =

    `${state.from} → ${state.to} · ${formatDate(state.date)}`;


  $('seatPriceText').textContent =

    money(state.selectedBus.price);


  renderSeats();

  updateSeatSummary();

  showScreen('seats');

}


/* =====================================
   3D BUS SEAT LAYOUT
===================================== */

function renderSeats() {

  const booked = new Set([

    '1B',
    '2C',
    '3A',
    '4D',
    '5B',
    '6C',
    '7A',
    '8D'

  ]);


  const letters = ['A', 'B', 'C', 'D'];

  let cabinHTML = '';


  for (let row = 1; row <= 8; row++) {

    let leftSeats = '';

    let rightSeats = '';


    letters.forEach((letter, index) => {

      const seatId = `${row}${letter}`;


      const isBooked = booked.has(seatId);


      const isSelected =
        state.selectedSeats.includes(seatId);


      const seatHTML = `

        <button
          type="button"
          class="seat ${isBooked ? 'booked' : ''} ${isSelected ? 'selected' : ''}"
          data-seat="${seatId}"
          ${isBooked ? 'disabled' : ''}
          aria-label="Seat ${seatId}"
          aria-pressed="${isSelected}">

          <span class="seat-back"></span>

          <span class="seat-number">
            ${seatId}
          </span>

          <span class="seat-cushion"></span>

        </button>

      `;


      if (index < 2) {

        leftSeats += seatHTML;

      } else {

        rightSeats += seatHTML;

      }

    });


    cabinHTML += `

      <div class="cabin-row">

        <div class="seat-pair">
          ${leftSeats}
        </div>

        <div class="aisle-mark"></div>

        <div class="seat-pair">
          ${rightSeats}
        </div>

      </div>

    `;

  }


  $('seatGrid').innerHTML = cabinHTML;


  // Register available seat clicks.
  document.querySelectorAll('.seat:not(.booked)').forEach(button => {

    button.addEventListener('click', () => {

      toggleSeat(button.dataset.seat);

    });

  });

}


/* =====================================
   SELECT OR UNSELECT SEATS
===================================== */

function toggleSeat(seatId) {

  const alreadySelected =
    state.selectedSeats.includes(seatId);


  if (alreadySelected) {

    state.selectedSeats =
      state.selectedSeats.filter(seat => seat !== seatId);

  } else {

    if (state.selectedSeats.length >= 6) {

      showToast('You can select a maximum of 6 seats.');

      return;

    }


    state.selectedSeats.push(seatId);

  }


  renderSeats();

  updateSeatSummary();

}


/* =====================================
   UPDATE FARE
===================================== */

function updateSeatSummary() {

  const seats = state.selectedSeats.length

    ? state.selectedSeats.join(', ')

    : 'None';


  const total =

    state.selectedSeats.length *
    (state.selectedBus?.price || 0);


  $('selectedSeatsText').textContent = seats;

  $('seatTotalText').textContent = money(total);


  $('continuePassengersButton').disabled =

    state.selectedSeats.length === 0;

}


/* =====================================
   PASSENGER DETAILS
===================================== */

$('continuePassengersButton').addEventListener('click', () => {

  if (!state.selectedSeats.length) {

    showToast('Please select at least one seat.');

    return;

  }


  renderPassengerFields();

  showScreen('passengers');

});


function renderPassengerFields() {

  $('passengerFields').innerHTML =

    state.selectedSeats.map((seat, index) => {

      return `

        <div class="passenger-entry">

          <h3>
            Passenger ${index + 1} · Seat ${seat}
          </h3>

          <div class="passenger-entry-grid">

            <label>

              Full name

              <input
                type="text"
                name="passengerName"
                placeholder="Passenger full name"
                maxlength="80"
                required>

            </label>


            <label>

              Age

              <input
                type="number"
                name="passengerAge"
                min="1"
                max="100"
                placeholder="Age"
                required>

            </label>


            <label>

              Gender

              <select name="passengerGender" required>

                <option value="">Select</option>

                <option value="Female">Female</option>

                <option value="Male">Male</option>

                <option value="Other">Other</option>

              </select>

            </label>

          </div>

        </div>

      `;

    }).join('');


  $('passengerRouteSummary').textContent =

    `${state.from} → ${state.to}`;


  $('passengerBusText').textContent =

    state.selectedBus.operator;


  $('passengerDateText').textContent =

    formatDate(state.date);


  $('passengerSeatsText').textContent =

    state.selectedSeats.join(', ');


  $('passengerTotalText').textContent =

    money(state.selectedSeats.length * state.selectedBus.price);


  $('contactEmail').value = state.userEmail;

}


/* =====================================
   PASSENGER FORM SUBMISSION
===================================== */

$('passengerForm').addEventListener('submit', event => {

  event.preventDefault();


  if (!state.selectedSeats.length || !state.selectedBus) {

    showToast('Your bus or seat selection is missing.');

    return;

  }


  const form = event.currentTarget;


  const names = [

    ...form.querySelectorAll('[name="passengerName"]')

  ];


  const ages = [

    ...form.querySelectorAll('[name="passengerAge"]')

  ];


  const genders = [

    ...form.querySelectorAll('[name="passengerGender"]')

  ];


  state.passengers = state.selectedSeats.map((seat, index) => {

    return {

      seat: seat,

      name: names[index].value.trim(),

      age: Number(ages[index].value),

      gender: genders[index].value

    };

  });


  state.contactPhone = $('contactPhone').value.trim();

  state.contactEmail = $('contactEmail').value.trim();


  if (!/^[0-9]{10}$/.test(state.contactPhone)) {

    showToast('Enter a valid 10-digit mobile number.');

    return;

  }


  if (state.passengers.some(passenger => !passenger.name)) {

    showToast('Please enter all passenger names.');

    return;

  }


  if (state.passengers.some(passenger =>

    passenger.age < 1 || passenger.age > 100

  )) {

    showToast('Please check passenger ages.');

    return;

  }


  confirmBooking();

});


/* =====================================
   CONFIRM DEMO BOOKING
===================================== */

function confirmBooking() {

  state.bookingId =

    `JR${Date.now().toString().slice(-8)}`;


  const booking = {

    bookingId: state.bookingId,

    from: state.from,

    to: state.to,

    date: state.date,

    bus: state.selectedBus.operator,

    busType: state.selectedBus.type,

    departure: state.selectedBus.departure,

    seats: [...state.selectedSeats],

    fare:

      state.selectedSeats.length *
      state.selectedBus.price,

    passengers: [...state.passengers],

    phone: state.contactPhone,

    email: state.contactEmail

  };


  // Save demo booking in browser storage.
  try {

    const saved = JSON.parse(

      localStorage.getItem('jungleRoutesDemoBookings') || '[]'

    );


    saved.push(booking);


    localStorage.setItem(

      'jungleRoutesDemoBookings',

      JSON.stringify(saved)

    );

  } catch (error) {

    console.warn(

      'The demo booking could not be saved.',

      error

    );

  }


  renderTicket(booking);

  showScreen('confirmation');

}


/* =====================================
   DISPLAY CONFIRMATION TICKET
===================================== */

function renderTicket(booking) {

  $('ticketFrom').textContent = booking.from;

  $('ticketTo').textContent = booking.to;

  $('ticketBookingId').textContent = booking.bookingId;

  $('ticketDate').textContent = formatDate(booking.date);

  $('ticketBus').textContent = booking.bus;

  $('ticketDeparture').textContent = booking.departure;

  $('ticketSeats').textContent = booking.seats.join(', ');

  $('ticketFare').textContent = money(booking.fare);


  $('ticketPassengers').textContent =

    booking.passengers.map(passenger => {

      return (

        `${passenger.name} · ` +
        `${passenger.age} years · ` +
        `${passenger.gender} · ` +
        `Seat ${passenger.seat}`

      );

    }).join('\n');


  $('ticketPhone').textContent =

    `Mobile: ${booking.phone}`;


  $('ticketEmail').textContent =

    `Email: ${booking.email}`;

}


/* =====================================
   DOWNLOAD TICKET AS PDF
===================================== */

$('downloadTicketButton').addEventListener('click', () => {

  // Check if a booking has been completed.
  if (!state.bookingId || !state.selectedBus) {

    showToast('Please complete a booking first.');

    return;

  }


  // Check whether the PDF library has loaded.
  if (!window.jspdf || !window.jspdf.jsPDF) {

    showToast(
      'PDF library not loaded. Check your internet connection and refresh.'
    );

    return;

  }


  const { jsPDF } = window.jspdf;


  const doc = new jsPDF({

    orientation: 'portrait',

    unit: 'mm',

    format: 'a4'

  });


  // PAGE DIMENSIONS
  const pageWidth = 210;

  const pageHeight = 297;

  const left = 18;

  const right = 192;


  // HEADER BACKGROUND
  doc.setFillColor(18, 59, 43);

  doc.rect(0, 0, pageWidth, 43, 'F');


  // HEADER TITLE
  doc.setTextColor(255, 255, 255);

  doc.setFont('helvetica', 'bold');

  doc.setFontSize(22);

  doc.text('JUNGLE ROUTES', left, 19);


  doc.setFont('helvetica', 'normal');

  doc.setFontSize(10);

  doc.text(
    'Karnataka Bus Booking Ticket',
    left,
    28
  );


  doc.setFont('helvetica', 'bold');

  doc.setFontSize(9);

  doc.text(
    'BOOKING CONFIRMED',
    145,
    24
  );


  // ROUTE INFORMATION
  doc.setTextColor(30, 55, 40);

  doc.setFont('helvetica', 'bold');

  doc.setFontSize(17);

  doc.text(state.from, left, 62);

  doc.setFontSize(10);

  doc.text('TO', 98, 62);

  doc.setFontSize(17);

  doc.text(state.to, 115, 62);


  // DETAIL SECTION
  let y = 85;


  function addDetail(label, value) {

    doc.setFont('helvetica', 'normal');

    doc.setFontSize(10);

    doc.setTextColor(110, 120, 110);

    doc.text(label, left, y);


    doc.setFont('helvetica', 'bold');

    doc.setTextColor(30, 55, 40);

    doc.text(
      String(value || '-'),
      75,
      y,
      { maxWidth: 115 }
    );


    y += 12;

  }


  addDetail('Booking ID', state.bookingId);

  addDetail('Passenger / Account', state.userName);

  addDetail('Journey Date', formatDate(state.date));

  addDetail('Bus Operator', state.selectedBus.operator);

  addDetail('Bus Type', state.selectedBus.type);

  addDetail('Departure Time', state.selectedBus.departure);

  addDetail('Selected Seats', state.selectedSeats.join(', '));

  addDetail(
    'Total Fare',
    `INR ${state.selectedSeats.length * state.selectedBus.price}`
  );


  // SEPARATOR
  y += 5;

  doc.setDrawColor(190, 210, 185);

  doc.line(left, y, right, y);

  y += 13;


  // PASSENGER HEADING
  doc.setFont('helvetica', 'bold');

  doc.setFontSize(14);

  doc.setTextColor(18, 59, 43);

  doc.text('PASSENGER DETAILS', left, y);

  y += 12;


  // PASSENGER DETAILS
  doc.setFont('helvetica', 'normal');

  doc.setFontSize(10);

  doc.setTextColor(50, 65, 52);


  state.passengers.forEach((passenger, index) => {

    const passengerText =

      `${index + 1}. ${passenger.name} | ` +
      `Age: ${passenger.age} | ` +
      `Gender: ${passenger.gender} | ` +
      `Seat: ${passenger.seat}`;


    const lines = doc.splitTextToSize(

      passengerText,

      170

    );


    // Start a new page if required.
    if (y + lines.length * 6 > pageHeight - 45) {

      doc.addPage();

      y = 25;

    }


    doc.text(lines, left, y);

    y += lines.length * 6 + 4;

  });


  // CONTACT INFORMATION
  y += 6;


  if (y > pageHeight - 50) {

    doc.addPage();

    y = 25;

  }


  doc.setDrawColor(190, 210, 185);

  doc.line(left, y, right, y);

  y += 12;


  doc.setFont('helvetica', 'bold');

  doc.setFontSize(11);

  doc.setTextColor(18, 59, 43);

  doc.text('CONTACT INFORMATION', left, y);


  y += 9;


  doc.setFont('helvetica', 'normal');

  doc.setFontSize(10);

  doc.setTextColor(50, 65, 52);

  doc.text(`Mobile: ${state.contactPhone}`, left, y);

  y += 7;

  doc.text(`Email: ${state.contactEmail}`, left, y);


  // FOOTER ON EVERY PAGE
  const totalPages = doc.getNumberOfPages();


  for (let page = 1; page <= totalPages; page++) {

    doc.setPage(page);


    doc.setFillColor(18, 59, 43);

    doc.rect(0, 278, pageWidth, 19, 'F');


    doc.setTextColor(255, 255, 255);

    doc.setFont('helvetica', 'normal');

    doc.setFontSize(9);


    doc.text(
      'Thank you for travelling with Jungle Routes!',
      pageWidth / 2,
      289,
      { align: 'center' }
    );

  }


  // DOWNLOAD PDF
  const fileName =

    `Jungle-Routes-${state.bookingId}.pdf`;


  doc.save(fileName);


  showToast('Your ticket PDF is downloading!');

});


/* =====================================
   PRINT TICKET
===================================== */

$('printTicketButton').addEventListener('click', () => {

  window.print();

});


/* =====================================
   EDIT SEARCH
===================================== */

$('editSearchButton').addEventListener('click', () => {

  showScreen('search');

});


/* =====================================
   BOOK ANOTHER JOURNEY
===================================== */

$('newSearchButton').addEventListener('click', () => {

  state.selectedBus = null;

  state.selectedSeats = [];

  state.passengers = [];

  state.bookingId = '';


  $('passengerForm').reset();


  $('contactEmail').value = state.userEmail;


  showScreen('search');

});


/* =====================================
   LOGOUT
===================================== */

$('logoutButton').addEventListener('click', () => {

  state.userName = '';

  state.userEmail = '';

  state.selectedBus = null;

  state.selectedSeats = [];

  state.passengers = [];

  state.bookingId = '';


  $('loginForm').reset();


  showScreen('login');

});


/* =====================================
   LOGO CLICK
===================================== */

$('brandHome').addEventListener('click', event => {

  event.preventDefault();


  if (state.userName) {

    showScreen('welcome');

  } else {

    showScreen('login');

  }

});


/* =====================================
   BACK BUTTONS
===================================== */

document.querySelectorAll('[data-back]').forEach(button => {

  button.addEventListener('click', () => {

    showScreen(button.dataset.back);

  });

});


/* =====================================
   START WEBSITE
===================================== */

function initializeWebsite() {

  populateDistricts();

  showScreen('login');

}


initializeWebsite();
