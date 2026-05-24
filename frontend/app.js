

const API = "http://localhost:8000";

let modalCtx    = { type: null, id: null };
let allRides    = [];
let driversList = [];
let ridersList  = [];

const AVI = ["avi-a","avi-b","avi-c","avi-d","avi-e"];
const avi = id => AVI[((id || 1) - 1) % AVI.length];

function toast(msg, type = "success") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => t.classList.remove("show"), 3800);
}

function initials(name = "") {
  return (name || "?").trim().split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase();
}

function fmtDate(dt) {
  if (!dt) return "—";

  try {
    const d = new Date(dt);

    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });

  } catch {
    return dt;
  }
}

function setBadge(id, n) {
  const el = document.getElementById(id);
  if (el) el.textContent = n;
}

function setApiStatus(online) {
  const dot  = document.getElementById("api-dot");
  const text = document.getElementById("api-text");
  if (dot)  dot.className   = online ? "api-dot online" : "api-dot offline";
  if (text) text.textContent = online ? "API online"    : "API offline";
}


async function apiFetch(path) {
  const res = await fetch(API + path);
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const j = await res.json(); msg = j.detail || msg; } catch {}
    throw new Error(msg);
  }
  return res.json();
}


function animateCounter(elId, target) {
  const el = document.getElementById(elId);
  if (!el) return;
  let cur = 0;
  const step = Math.max(1, Math.ceil(target / 20));
  const t = setInterval(() => {
    cur = Math.min(cur + step, target);
    el.textContent = cur;
    if (cur >= target) clearInterval(t);
  }, 40);
}


function offlineHTML(retryFn) {
  return `
  <div class="tbl-offline">
    <div class="offline-icon">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/>
        <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    </div>
    <h3 class="offline-title">FastAPI server is not running</h3>
    <p class="offline-desc">Start the backend, then click Retry.</p>
    <div class="offline-code">
      <span class="code-step">1.</span> <code>cd "C:\\dbms mini project\\backend"</code><br/>
      <span class="code-step">2.</span> <code>venv\\Scripts\\activate</code><br/>
      <span class="code-step">3.</span> <code>uvicorn main:app --reload</code>
    </div>
    <button class="btn-retry" onclick="${retryFn}">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M1 4v6h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M3.51 15a9 9 0 1 0 .49-6.51L1 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      Retry
    </button>
  </div>`;
}


async function checkHealth() {
  try {
    const res = await fetch(`${API}/`);
    setApiStatus(res.ok);
  } catch {
    setApiStatus(false);
  }
}

setInterval(checkHealth, 10000);


function showTab(name) {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".hnav").forEach(n => n.classList.remove("active"));
  document.getElementById(`tab-${name}`).classList.add("active");
  document.getElementById(`nav-${name}`).classList.add("active");

  const cfg = {
    rides:    { title:"Available Rides", desc:"Browse and book carpooling rides across Bangalore", cta:"Post a Ride", modal:"ride",   stats:true  },
    drivers:  { title:"Drivers",         desc:"Registered drivers and their vehicles",              cta:"Add Driver",  modal:"driver", stats:false },
    riders:   { title:"Riders",          desc:"Registered passengers",                              cta:"Add Rider",   modal:"rider",  stats:false },
    bookings: { title:"Bookings",        desc:"All confirmed and cancelled booking records",         cta:null,          modal:null,     stats:false },
  };
  const c = cfg[name] || cfg.rides;
  document.getElementById("hero-title").textContent = c.title;
  document.getElementById("hero-desc").textContent  = c.desc;
  const ctaEl = document.getElementById("hero-cta");
  if (c.cta) {
    ctaEl.style.display = "flex";
    ctaEl.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>${c.cta}`;
    ctaEl.onclick = () => openModal(c.modal);
  } else {
    ctaEl.style.display = "none";
  }
  const sr = document.getElementById("stats-row");
  if (sr) sr.style.display = c.stats ? "flex" : "none";

  if (name === "rides")    { populateSelects(); loadRides(); }
  if (name === "drivers")  loadDrivers();
  if (name === "riders")   loadRiders();
  if (name === "bookings") loadBookings();
}


async function loadRides() {
  const grid = document.getElementById("rides-grid");
  grid.innerHTML = `<div class="loading-block"><div class="spinner"></div><span>Loading rides…</span></div>`;
  try {
    allRides = await apiFetch("/rides");
    setApiStatus(true);
    setBadge("rides-count", allRides.length);
    updateStats(allRides);
    renderRides(allRides);
  } catch {
    setApiStatus(false);
    grid.innerHTML = `<div class="empty-block">${offlineHTML("loadRides()")}</div>`;
  }
}

function updateStats(rides) {
  const c = {available:0,full:0,completed:0,cancelled:0};
  rides.forEach(r => { if (c[r.status] !== undefined) c[r.status]++; });
  document.getElementById("stat-available").textContent  = c.available;
  document.getElementById("stat-full").textContent       = c.full;
  document.getElementById("stat-completed").textContent  = c.completed;
  document.getElementById("stat-cancelled").textContent  = c.cancelled;
}

function filterRides(status, btn) {
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderRides(status === "all" ? allRides : allRides.filter(r => r.status === status));
}

function renderRides(rides) {
  const grid = document.getElementById("rides-grid");
  if (!rides.length) {
    grid.innerHTML = `<div class="empty-block"><p>No rides found.</p></div>`;
    return;
  }
  grid.innerHTML = rides.map((r,i) => rideCard(r,i)).join("");
}

function rideCard(r, i) {
  const delay   = Math.min(i * 0.04, 0.35);
  const safe    = encodeURIComponent(JSON.stringify(r));
  const canBook = r.status === "available" && r.seats_available > 0;

  const riderChip = r.rider_name
    ? `<div class="chip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="1.8"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="currentColor" stroke-width="1.8"/></svg>${r.rider_name}</div>` : "";

  const bookBtn = canBook
    ? `<button class="btn-book" onclick="openBookModal(${r.id},${r.seats_available},${r.fare_per_seat})">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.8"/></svg>Book Ride
       </button>`
    : `<button class="btn-book-off" disabled>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.8"/><path d="M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        ${r.status !== "available" ? r.status.charAt(0).toUpperCase()+r.status.slice(1) : "No seats"}
       </button>`;

  return `
  <div class="ride-card card-${r.status}" style="animation-delay:${delay}s">
    <div class="ride-card-top">
      <div class="driver-pill">
        <div class="driver-avi ${avi(r.driver_id)}">${initials(r.driver_name)}</div>
        <div><div class="driver-name">${r.driver_name}</div><div class="driver-veh">${r.vehicle||"—"}</div></div>
      </div>
      <span class="s-badge s-${r.status}">${r.status}</span>
    </div>
    <div class="ride-route">
      <div class="rp"><div class="rp-dot dot-from"></div><div><div class="rp-lbl">From</div><div class="rp-val">${r.pickup_point}</div></div></div>
      <div class="rp-connector"></div>
      <div class="rp"><div class="rp-dot dot-to"></div><div><div class="rp-lbl">To</div><div class="rp-val">${r.dropoff_point}</div></div></div>
    </div>
    <div class="ride-chips">
      <div class="chip chip-fare"><svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>₹${r.fare_per_seat}</div>
      <div class="chip chip-seats"><svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" stroke="currentColor" stroke-width="1.8"/></svg>${r.seats_available}/${r.total_seats} seats</div>
      <div class="chip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.8"/><path d="M12 6v6l4 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>${fmtDate(r.departure_time)}</div>
      ${riderChip}
    </div>
    <div class="ride-actions">
      ${bookBtn}
      <button class="btn-act" onclick="editRideModal(decodeURIComponent('${safe}'))">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="1.8"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="1.8"/></svg>Edit
      </button>
      <button class="btn-act danger" onclick="deleteRide(${r.id})">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="1.8"/></svg>
      </button>
    </div>
  </div>`;
}

async function deleteRide(id) {
  if (!confirm("Delete this ride?")) return;
  try {
    const res = await fetch(`${API}/rides/${id}`, {method:"DELETE"});
    const d   = await res.json();
    if (!res.ok) throw new Error(d.detail);
    toast("✓ Ride deleted"); loadRides();
  } catch(e) { toast(`✗ ${e.message}`, "error"); }
}


function openBookModal(rideId, seatsAvail, fare) {
  modalCtx = { type:"book", id:rideId };
  document.getElementById("modal-title").textContent  = "Book a Ride";
  document.getElementById("modal-sub").textContent    = `${seatsAvail} seat${seatsAvail>1?"s":""} available · ₹${fare}/seat`;
  document.getElementById("modal-submit").textContent = "Confirm Booking";
  document.getElementById("modal-msg").className      = "msg-box";
  document.getElementById("modal-stripe").style.background = "linear-gradient(90deg,var(--forest),#2d9e6b)";

  const riOpts = ridersList.length
    ? ridersList.map(r=>`<option value="${r.id}">${r.name} — ${r.phone}</option>`).join("")
    : `<option value="">No riders registered yet</option>`;

  const seatOpts = Array.from({length:seatsAvail},(_,i)=>
    `<option value="${i+1}">${i+1} seat${i+1>1?"s":""} — ₹${((i+1)*fare).toFixed(2)} total</option>`
  ).join("");

  document.getElementById("modal-body").innerHTML = `
    <div class="book-info">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v4M12 16h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      Seats available will decrease in MySQL. Status auto-changes to <strong>full</strong> when all seats are taken.
    </div>
    <div class="field"><label>Select Rider</label>
      <select id="f-book-rider"><option value="">Choose a rider…</option>${riOpts}</select>
    </div>
    <div class="field"><label>Number of Seats</label>
      <select id="f-book-seats">${seatOpts}</select>
    </div>`;

  document.getElementById("modal-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}


async function loadBookings() {
  const tbody = document.getElementById("bookings-body");
  if (!tbody) return;

  // spinner
  tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:40px">
    <div style="display:flex;align-items:center;justify-content:center;gap:10px;color:var(--ink3)">
      <div class="spinner"></div><span>Loading bookings…</span>
    </div></td></tr>`;

  // reset stats
  ["bstat-confirmed","bstat-cancelled","bstat-total-fare"].forEach(id=>{
    const el=document.getElementById(id); if(el) el.textContent="—";
  });

  let data;
  try {
    data = await apiFetch("/bookings");
    setApiStatus(true);
  } catch(err) {
    setApiStatus(false);
    setBadge("bookings-count", "!");
    tbody.innerHTML = `<tr><td colspan="9">${offlineHTML("loadBookings()")}</td></tr>`;
    return;
  }

  setBadge("bookings-count", data.length);

  // stats
  const confirmed = data.filter(b => b.booking_status === "confirmed");
  const cancelled = data.filter(b => b.booking_status === "cancelled");
  const revenue   = confirmed.reduce((s,b) => s + parseFloat(b.total_fare||0), 0);
  animateCounter("bstat-confirmed", confirmed.length);
  animateCounter("bstat-cancelled", cancelled.length);
  const fareEl = document.getElementById("bstat-total-fare");
  if (fareEl) fareEl.textContent = `₹${revenue.toFixed(0)}`;

  // empty
  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="9">
      <div class="tbl-empty">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" opacity=".2">
          <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <p>No bookings yet. Book a ride to see records here.</p>
      </div></td></tr>`;
    return;
  }

  // rows
  tbody.innerHTML = data.map((b, i) => {
    const isCancelled = b.booking_status === "cancelled";
    return `
    <tr>
      <td class="td-id">#${b.booking_id}</td>
      <td>
        <div class="driver-pill">
          <div class="driver-avi ${avi(b.rider_id)}" style="width:32px;height:32px;font-size:12px">
            ${initials(b.rider_name)}
          </div>
          <div>
            <div class="td-name">${b.rider_name||"—"}</div>
            <div style="font-size:11px;color:var(--ink3);font-family:var(--font-mono)">${b.rider_phone||""}</div>
          </div>
        </div>
      </td>
      <td>
        <div class="td-route-from"><span class="td-dot-from"></span>${b.pickup_point||"—"}</div>
        <div class="td-route-to"><span class="td-dot-to"></span>${b.dropoff_point||"—"}</div>
      </td>
      <td>
        <div style="font-weight:600;color:var(--ink);font-size:13px">${b.driver_name||"—"}</div>
        <div style="font-size:11px;color:var(--ink3);font-family:var(--font-mono)">${b.vehicle||""}</div>
      </td>
      <td style="text-align:center;font-family:var(--font-mono)">${b.seats_booked}</td>
      <td class="td-fare">₹${parseFloat(b.total_fare||0).toFixed(2)}</td>
      <td style="font-size:12px;font-family:var(--font-mono);white-space:nowrap">${fmtDate(b.booked_at)}</td>
      <td><span class="s-badge s-${isCancelled?"cancelled":"confirmed"}">${b.booking_status}</span></td>
      <td>
        <button class="btn-cancel-bk" onclick="cancelBooking(${b.booking_id},this)" ${isCancelled?"disabled":""}>
          ${isCancelled?"Cancelled":"Cancel"}
        </button>
      </td>
    </tr>`;
  }).join("");
}

async function cancelBooking(id, btn) {
  if (!confirm("Cancel this booking? Seats will be restored to the ride.")) return;
  btn.disabled = true; btn.textContent = "…";
  try {
    const res  = await fetch(`${API}/bookings/${id}`, {method:"DELETE"});
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail||"Failed");
    toast("✓ Booking cancelled — seats restored");
    loadBookings();
  } catch(e) { toast(`✗ ${e.message}`,"error"); btn.disabled=false; btn.textContent="Cancel"; }
}



async function loadDrivers() {
  const grid = document.getElementById("drivers-grid");
  grid.innerHTML = `<div class="loading-block"><div class="spinner"></div><span>Loading…</span></div>`;
  try {
    const data = await apiFetch("/drivers");
    setApiStatus(true);
    setBadge("drivers-count", data.length);
    if (!data.length) { grid.innerHTML=`<div class="empty-block"><p>No drivers yet.</p></div>`; return; }
    grid.innerHTML = data.map((d,i)=>driverCard(d,i)).join("");
  } catch { setApiStatus(false); grid.innerHTML=`<div class="empty-block">${offlineHTML("loadDrivers()")}</div>`; }
}

function driverCard(d, i) {
  const delay = Math.min(i*0.05, 0.4);
  const safe  = encodeURIComponent(JSON.stringify(d));
  return `
  <div class="person-card" style="animation-delay:${delay}s">
    <div class="person-head">
      <div class="person-avi ${avi(d.id)}">${initials(d.name)}</div>
      <div><div class="person-name">${d.name}</div><div class="person-sub">${d.license_no}</div></div>
    </div>
    <div class="person-info">
      <div class="info-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M5 17H3a2 2 0 01-2-2V7a2 2 0 012-2h11l5 5v5a2 2 0 01-2 2h-2" stroke="currentColor" stroke-width="1.8"/><circle cx="7.5" cy="17.5" r="2.5" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="17.5" r="2.5" stroke="currentColor" stroke-width="1.8"/></svg>${d.vehicle}</div>
      <div class="info-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 8.63 19.79 19.79 0 01.01 2.02 2 2 0 012 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" stroke="currentColor" stroke-width="1.8"/></svg>${d.phone}</div>
      <div class="info-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" stroke-width="1.8"/><polyline points="22,6 12,13 2,6" stroke="currentColor" stroke-width="1.8"/></svg>${d.email}</div>
    </div>
    <div class="person-actions">
      <button class="btn-act" style="flex:1" onclick="editDriverModal(decodeURIComponent('${safe}'))">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="1.8"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="1.8"/></svg>Edit
      </button>
      <button class="btn-act danger" onclick="deletePerson('drivers',${d.id})">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="1.8"/></svg>
      </button>
    </div>
  </div>`;
}


async function loadRiders() {
  const grid = document.getElementById("riders-grid");
  grid.innerHTML = `<div class="loading-block"><div class="spinner"></div><span>Loading…</span></div>`;
  try {
    const data = await apiFetch("/riders");
    setApiStatus(true);
    setBadge("riders-count", data.length);
    if (!data.length) { grid.innerHTML=`<div class="empty-block"><p>No riders yet.</p></div>`; return; }
    grid.innerHTML = data.map((r,i)=>riderCard(r,i)).join("");
  } catch { setApiStatus(false); grid.innerHTML=`<div class="empty-block">${offlineHTML("loadRiders()")}</div>`; }
}

function riderCard(r, i) {
  const delay = Math.min(i*0.05, 0.4);
  const safe  = encodeURIComponent(JSON.stringify(r));
  return `
  <div class="person-card" style="animation-delay:${delay}s">
    <div class="person-head">
      <div class="person-avi ${avi(r.id)}">${initials(r.name)}</div>
      <div><div class="person-name">${r.name}</div><div class="person-sub">Rider</div></div>
    </div>
    <div class="person-info">
      <div class="info-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 8.63 19.79 19.79 0 01.01 2.02 2 2 0 012 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" stroke="currentColor" stroke-width="1.8"/></svg>${r.phone}</div>
      <div class="info-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" stroke-width="1.8"/><polyline points="22,6 12,13 2,6" stroke="currentColor" stroke-width="1.8"/></svg>${r.email}</div>
    </div>
    <div class="person-actions">
      <button class="btn-act" style="flex:1" onclick="editRiderModal(decodeURIComponent('${safe}'))">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="1.8"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="1.8"/></svg>Edit
      </button>
      <button class="btn-act danger" onclick="deletePerson('riders',${r.id})">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="1.8"/></svg>
      </button>
    </div>
  </div>`;
}

async function deletePerson(type, id) {
  if (!confirm(`Delete this ${type==="drivers"?"driver":"rider"}?`)) return;
  try {
    const res = await fetch(`${API}/${type}/${id}`,{method:"DELETE"});
    const d   = await res.json();
    if (!res.ok) throw new Error(d.detail);
    toast(`✓ ${type==="drivers"?"Driver":"Rider"} deleted`);
    type==="drivers" ? loadDrivers() : loadRiders();
  } catch(e) { toast(`✗ ${e.message}`,"error"); }
}


async function populateSelects() {
  try {
    const [dr,ri] = await Promise.all([
      apiFetch("/drivers").catch(()=>[]),
      apiFetch("/riders").catch(()=>[]),
    ]);
    driversList=dr; ridersList=ri;
  } catch {}
}

function openModal(type) {
  modalCtx = { type, id:null };
  const titles = { ride:"Post a Ride", driver:"Add Driver", rider:"Add Rider" };
  document.getElementById("modal-title").textContent  = titles[type];
  document.getElementById("modal-sub").textContent    = "Fill in the details below";
  document.getElementById("modal-submit").textContent = type==="ride" ? "Post Ride" : `Add ${type.charAt(0).toUpperCase()+type.slice(1)}`;
  document.getElementById("modal-msg").className      = "msg-box";
  document.getElementById("modal-stripe").style.background = "linear-gradient(90deg,var(--forest),var(--sky))";
  document.getElementById("modal-body").innerHTML     = formHTML(type);
  document.getElementById("modal-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  document.getElementById("modal-overlay").classList.remove("open");
  document.body.style.overflow = "";
  modalCtx = { type:null, id:null };
}

function formHTML(type, data={}) {
  if (type==="ride") {
    const drOpts = driversList.map(d=>`<option value="${d.id}" ${data.driver_id==d.id?"selected":""}>${d.name} — ${d.vehicle}</option>`).join("");
    const riOpts = `<option value="">None</option>`+ridersList.map(r=>`<option value="${r.id}" ${data.rider_id==r.id?"selected":""}>${r.name}</option>`).join("");
    const dt = data.departure_time ? data.departure_time.replace(" ","T").slice(0,16) : "";
    return `
      <div class="f-section">Route</div>
      <div class="field"><label>Pickup Point</label><input type="text" id="f-pickup" placeholder="Koramangala, Bangalore" value="${data.pickup_point||""}" required/></div>
      <div class="field"><label>Drop-off Point</label><input type="text" id="f-dropoff" placeholder="Electronic City, Bangalore" value="${data.dropoff_point||""}" required/></div>
      <div class="f-section" style="margin-top:8px">Schedule & Pricing</div>
      <div class="field-row">
        <div class="field"><label>Departure Time</label><input type="datetime-local" id="f-time" value="${dt}" required/></div>
        <div class="field"><label>Fare per Seat (₹)</label><input type="number" id="f-fare" placeholder="80" value="${data.fare_per_seat||""}" min="0" step="0.5" required/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Total Seats</label><input type="number" id="f-total" min="1" max="8" value="${data.total_seats||3}" required/></div>
        <div class="field"><label>Seats Available</label><input type="number" id="f-avail" min="0" max="8" value="${data.seats_available||3}" required/></div>
      </div>
      <div class="f-section" style="margin-top:8px">People & Status</div>
      <div class="field-row">
        <div class="field"><label>Driver</label><select id="f-driver" required><option value="">Select driver…</option>${drOpts}</select></div>
        <div class="field"><label>Rider (optional)</label><select id="f-rider">${riOpts}</select></div>
      </div>
      <div class="field"><label>Status</label>
        <select id="f-status">
          <option value="available" ${(data.status||"available")==="available"?"selected":""}>🟢 Available</option>
          <option value="full"      ${data.status==="full"?"selected":""}>🟡 Full</option>
          <option value="completed" ${data.status==="completed"?"selected":""}>🔵 Completed</option>
          <option value="cancelled" ${data.status==="cancelled"?"selected":""}>🔴 Cancelled</option>
        </select>
      </div>`;
  }
  if (type==="driver") return `
      <div class="field"><label>Full Name</label><input type="text" id="f-name" placeholder="Arjun Mehta" value="${data.name||""}" required/></div>
      <div class="field-row">
        <div class="field"><label>Phone</label><input type="tel" id="f-phone" placeholder="9876543210" value="${data.phone||""}" required/></div>
        <div class="field"><label>Email</label><input type="email" id="f-email" placeholder="arjun@mail.com" value="${data.email||""}" required/></div>
      </div>
      <div class="field"><label>Vehicle</label><input type="text" id="f-vehicle" placeholder="Honda City - Silver" value="${data.vehicle||""}" required/></div>
      <div class="field"><label>License Number</label><input type="text" id="f-license" placeholder="KA01AB1234" value="${data.license_no||""}" required/></div>
      <div class="field"><label>Password</label><input type="password" id="f-password" placeholder="Create password" required/></div>`;
  if (type==="rider") return `
      <div class="field"><label>Full Name</label><input type="text" id="f-name" placeholder="Divya Nair" value="${data.name||""}" required/></div>
      <div class="field-row">
        <div class="field"><label>Phone</label><input type="tel" id="f-phone" placeholder="9871234560" value="${data.phone||""}" required/></div>
        <div class="field"><label>Email</label><input type="email" id="f-email" placeholder="divya@mail.com" value="${data.email||""}" required/></div>
      </div>
      <div class="field"><label>Password</label><input type="password" id="f-password" placeholder="Create password" required/></div>`;
}

function editRideModal(raw)   { const r=JSON.parse(raw); modalCtx={type:"ride",id:r.id};   _openEdit("Update Ride",   `Editing ride #${r.id}`,  "Update Ride",   "linear-gradient(90deg,var(--amber),#e8a42e)",   formHTML("ride",r));   }
function editDriverModal(raw) { const d=JSON.parse(raw); modalCtx={type:"driver",id:d.id}; _openEdit("Update Driver", `Editing ${d.name}`,       "Update Driver", "linear-gradient(90deg,var(--sky),#2e86de)",    formHTML("driver",d)); }
function editRiderModal(raw)  { const r=JSON.parse(raw); modalCtx={type:"rider",id:r.id};  _openEdit("Update Rider",  `Editing ${r.name}`,       "Update Rider",  "linear-gradient(90deg,var(--violet),#7b5be0)", formHTML("rider",r));  }

function _openEdit(title, sub, btnText, stripe, body) {
  document.getElementById("modal-title").textContent  = title;
  document.getElementById("modal-sub").textContent    = sub;
  document.getElementById("modal-submit").textContent = btnText;
  document.getElementById("modal-msg").className      = "msg-box";
  document.getElementById("modal-stripe").style.background = stripe;
  document.getElementById("modal-body").innerHTML     = body;
  document.getElementById("modal-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}


async function handleModalSubmit() {
  const { type, id } = modalCtx;
  const msgEl = document.getElementById("modal-msg");
  msgEl.className = "msg-box";

  if (type === "book") {
    const riderId  = document.getElementById("f-book-rider").value;
    const seatsQty = parseInt(document.getElementById("f-book-seats").value);
    if (!riderId) { msgEl.textContent="✗ Please select a rider"; msgEl.className="msg-box error"; return; }
    try {
      const res  = await fetch(`${API}/rides/${id}/book`,
        {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({rider_id:parseInt(riderId),seats:seatsQty})});
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail||"Booking failed");
      toast(`✓ Booked! ${data.seats_remaining} seat${data.seats_remaining!==1?"s":""} remaining.`);
      closeModal(); loadRides();
    } catch(err) { msgEl.textContent=`✗ ${err.message}`; msgEl.className="msg-box error"; }
    return;
  }

  let payload={}, url, method;
  if (type==="ride") {
    const rv = document.getElementById("f-rider")?.value;
    payload = { driver_id:parseInt(document.getElementById("f-driver").value), rider_id:rv?parseInt(rv):null,
      pickup_point:document.getElementById("f-pickup").value, dropoff_point:document.getElementById("f-dropoff").value,
      departure_time:document.getElementById("f-time").value, total_seats:parseInt(document.getElementById("f-total").value),
      seats_available:parseInt(document.getElementById("f-avail").value), fare_per_seat:parseFloat(document.getElementById("f-fare").value),
      status:document.getElementById("f-status").value };
    url=id?`${API}/rides/${id}`:`${API}/rides`; method=id?"PUT":"POST";
  } else if (type==="driver") {
    payload={name:document.getElementById("f-name").value,phone:document.getElementById("f-phone").value,
      email:document.getElementById("f-email").value,vehicle:document.getElementById("f-vehicle").value,
      license_no:document.getElementById("f-license").value};
    if (!id) payload.password=document.getElementById("f-password").value;
    url=id?`${API}/drivers/${id}`:`${API}/drivers`; method=id?"PUT":"POST";
  } else if (type==="rider") {
    payload={name:document.getElementById("f-name").value,phone:document.getElementById("f-phone").value,
      email:document.getElementById("f-email").value};
    if (!id) payload.password=document.getElementById("f-password").value;
    url=id?`${API}/riders/${id}`:`${API}/riders`; method=id?"PUT":"POST";
  }

  try {
    const res  = await fetch(url,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail||"Error");
    toast(`✓ ${type.charAt(0).toUpperCase()+type.slice(1)} ${id?"updated":"created"}!`);
    closeModal();
    if (type==="ride")   { populateSelects(); loadRides(); }
    if (type==="driver") { loadDrivers(); populateSelects(); }
    if (type==="rider")  { loadRiders();  populateSelects(); }
  } catch(err) { msgEl.textContent=`✗ ${err.message}`; msgEl.className="msg-box error"; }
}


window.addEventListener("DOMContentLoaded", async () => {
  await checkHealth();
  await populateSelects();
  loadRides();
});
