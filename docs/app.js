// SmartTrip static version (GitHub Pages): plan runs in browser via planner.js, saved plans in localStorage.
const START_CITIES = ["Jaora", "Ratlam", "Indore", "Ujjain", "Mandsaur", "Bhopal", "Jaipur", "Delhi", "Mumbai", "Ahmedabad"];
const DEST_LIST = ["Udaipur", "Jaipur", "Indore", "Ujjain", "Mandsaur", "Goa", "Manali"];
const $ = id => document.getElementById(id);
const inr = n => "₹" + Number(n).toLocaleString("en-IN");
let currentInput = null;

const ALL_CITIES = [...new Set([...START_CITIES, ...DEST_LIST])];
function fillDatalist(el, items) {
  el.innerHTML = items.map(c => `<option value="${c}"></option>`).join("");
}
fillDatalist($("from-cities"), ALL_CITIES);
fillDatalist($("to-cities"), [...DEST_LIST, ...START_CITIES.filter(c => !DEST_LIST.includes(c))]);

// Typed city ko known naam se match karo (jaora -> Jaora), warna jaisa likha waisa.
function normalizeCity(name) {
  const t = String(name || "").trim();
  return ALL_CITIES.find(c => c.toLowerCase() === t.toLowerCase()) || t;
}
function isKnownCity(name) {
  return ALL_CITIES.some(c => c.toLowerCase() === String(name || "").trim().toLowerCase());
}

// Dono sheher known hon toh distance khud nikalta hai; koi ek naya ho toh distance wala box dikhao.
function syncCustom() {
  const bothKnown = isKnownCity($("from").value) && isKnownCity($("to").value);
  $("distance-wrap").classList.toggle("hidden", bothKnown);
}
$("from").addEventListener("input", syncCustom);
$("to").addEventListener("input", syncCustom);
syncCustom();

function readInput() {
  return {
    from: normalizeCity($("from").value) || "Jaora",
    to: normalizeCity($("to").value) || "Udaipur",
    distanceKm: parseInt($("distance").value) || 300,
    people: parseInt($("people").value) || 1,
    days: parseInt($("days").value) || 1,
    budget: parseInt($("budget").value) || 0,
    mode: $("mode").value
  };
}

const MODE_ICON = { bus: "🚌", train: "🚆", car: "🚗", flight: "✈️" };
const STAY_ICON = { "Budget hotel": "🏨", "Guest house": "🏠", "Dharamshala": "🛕" };
let currentPlan = null;
let selectedStayTotal = null;

function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

function renderPlan(plan, showSave) {
  currentPlan = plan;
  const picked = plan.stayOptions.find(s => s.type === plan.stayType) || plan.stayOptions[0];
  selectedStayTotal = picked ? picked.total : 0;
  const el = $("result");
  el.classList.remove("hidden");
  el.innerHTML = `
    <div class="result-top">
      <div class="route-visual">
        <div class="route-city"><div class="sub">From</div><div class="city">${esc(plan.from)}</div></div>
        <div class="route-line"><div class="track"><span class="vehicle">${MODE_ICON[plan.mode] || "🧭"}</span></div>
          <div class="dist">${plan.distanceKm} km · ~${plan.travelHours} hrs</div></div>
        <div class="route-city right"><div class="sub">To</div><div class="city">${esc(plan.to)}</div></div>
      </div>
      <div class="route-meta">
        <span>${MODE_ICON[plan.mode] || ""} ${esc(plan.modeLabel)}</span>
        <span>👥 ${plan.people} people</span><span>📅 ${plan.days} days</span>
        <span>💰 Budget ${inr(plan.budget)}</span>
      </div>
    </div>
    <div class="result-body">
      <span class="badge tier">⭐ ${esc(plan.planName)} plan</span>
      <span class="badge ${plan.fits ? "" : "bad"}" id="fit-badge">${plan.fits ? "✅ Fits your budget" : "⚠️ Over budget"}</span>
      <p class="verdict" id="verdict">${plan.fits
        ? `Trip fits your budget. Approx <b>${inr(plan.saved)}</b> can be saved. 🎉`
        : `Trip is <b>${inr(-plan.saved)}</b> over budget even with the cheapest options. Try fewer days or a nearer place.`}</p>
      <div class="progress-wrap">
        <div class="progress-head"><span>Budget used</span><span class="pct" id="budget-pct"></span></div>
        <div class="progress"><div class="progress-fill" id="budget-fill"></div></div>
        <div class="progress-note" id="budget-note"></div>
      </div>
      ${plan.changes.length ? `<div class="changes"><h3>🔧 Adjusted for your budget</h3><ul>${plan.changes.map(c => `<li>${esc(c)}</li>`).join("")}</ul></div>` : ""}
      <h3>🏨 Stay options <span class="muted" style="font-weight:600;font-size:.88rem">(tap to choose · estimates)</span></h3>
      <div class="stay-grid">
        ${plan.stayOptions.map(s => `
          <button type="button" class="stay-card ${s.type === plan.stayType ? "selected" : ""}" data-stay-type="${esc(s.type)}" data-stay-total="${s.total}">
            <span class="icon">${STAY_ICON[s.type] || "🛏️"}</span>
            <span><span class="type">${esc(s.type)}</span><br><span class="per">${inr(s.perNight)} / night · ${plan.rooms} room × ${plan.nights} night</span>
            ${s.type === plan.stayType ? `<br><span class="tag">Plan pick</span>` : `<br><span class="tag pick">Tap to choose</span>`}</span>
            <span class="total">${inr(s.total)}</span>
          </button>`).join("")}
      </div>
      <h3>📍 Places to visit</h3>
      <ul class="places">${plan.places.map(p => `<li><span class="pin">📍</span><span><b>${esc(p.name)}</b><span class="meta">${p.distanceKm} km away · about ${p.hours} hrs</span></span><span class="entry ${p.entryPerPerson ? "" : "free"}">${p.entryPerPerson ? inr(p.entryPerPerson) + "/person" : "Free"}</span></li>`).join("")}</ul>
      <div class="info-grid">
        <div class="info-box"><span class="icon">🍴</span><b>Food</b>${esc(plan.foodType)}<br><span class="muted">approx ${inr(plan.foodPerPersonPerDay)} per person per day</span></div>
        <div class="info-box"><span class="icon">🛺</span><b>Local transport</b>approx ${inr(plan.localPerDay)} per day<br><span class="muted">auto / cab / shared rides</span></div>
      </div>
      <h3>💰 Budget breakdown</h3>
      <table>${plan.breakdown.map((b, i) => `<tr><td>${esc(b.item)}</td><td ${i === 1 ? 'id="stay-amount"' : ""}>${inr(b.amount)}</td></tr>`).join("")}
        <tr class="total"><td>Total estimate</td><td id="total-amount">${inr(plan.total)}</td></tr></table>
      <p class="muted">${esc(plan.note)}</p>
      ${showSave ? `<button class="secondary" id="save-btn">💾 Save this plan</button>` : ""}
    </div>`;
  el.querySelectorAll(".stay-card").forEach(card => {
    card.addEventListener("click", () => {
      el.querySelectorAll(".stay-card").forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");
      selectedStayTotal = Number(card.dataset.stayTotal) || 0;
      updateTotals();
    });
  });
  if (showSave) $("save-btn").addEventListener("click", savePlan);
  updateTotals();
  el.scrollIntoView({ behavior: "smooth" });
}

function updateTotals() {
  if (!currentPlan) return;
  const plan = currentPlan;
  const picked = plan.stayOptions.find(s => s.type === plan.stayType) || plan.stayOptions[0];
  const baseStay = picked ? picked.total : 0;
  const total = plan.total - baseStay + (selectedStayTotal ?? baseStay);
  const saved = plan.budget - total;
  const fits = total <= plan.budget;
  const pct = plan.budget > 0 ? Math.round(total / plan.budget * 100) : 100;
  const stayCell = $("stay-amount"); if (stayCell) stayCell.textContent = inr(selectedStayTotal ?? baseStay);
  const totalCell = $("total-amount"); if (totalCell) totalCell.textContent = inr(total);
  const fill = $("budget-fill");
  if (fill) { fill.style.width = Math.min(100, pct) + "%"; fill.classList.toggle("over", !fits); }
  const pctEl = $("budget-pct"); if (pctEl) pctEl.textContent = `${inr(total)} of ${inr(plan.budget)} · ${pct}%`;
  const note = $("budget-note");
  if (note) note.textContent = fits ? `✅ ${inr(saved)} bachega — budget ke andar hai.` : `⚠️ ${inr(-saved)} zyada hai — sasta stay chuno ya budget badhao.`;
  const badge = $("fit-badge");
  if (badge) { badge.className = "badge " + (fits ? "" : "bad"); badge.textContent = fits ? "✅ Fits your budget" : "⚠️ Over budget"; }
  const verdict = $("verdict");
  if (verdict) verdict.innerHTML = fits
    ? `Trip fits your budget. Approx <b>${inr(saved)}</b> can be saved. 🎉`
    : `Trip is <b>${inr(-saved)}</b> over budget. Try a cheaper stay, fewer days or a nearer place.`;
}

$("trip-form").addEventListener("submit", e => {
  e.preventDefault();
  currentInput = readInput();
  renderPlan(window.SmartTripPlanner.buildPlan(currentInput), true);
});

const STORAGE_KEY = "smarttrip_saved_plans";
function getSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}
function setSaved(plans) { localStorage.setItem(STORAGE_KEY, JSON.stringify(plans)); }

function savedItemHTML(t) {
  return `<span><span class="route-name">${esc(t.from)} → ${esc(t.to)}</span><br><span class="muted">👥 ${t.people} people · 📅 ${t.days} days · budget ${inr(t.budget)} · estimate ${inr(t.total)}</span></span>`;
}
const EMPTY_SAVED = `<div class="empty"><span class="big">🧳</span>No saved plans yet.<br>Plan banao aur yahan save kar lo.</div>`;

function savePlan() {
  const plan = window.SmartTripPlanner.buildPlan(currentInput);
  const plans = getSaved();
  plans.unshift({ id: Date.now(), ...currentInput, total: plan.total, plan });
  setSaved(plans);
  $("save-btn").textContent = "Saved ✓";
  loadSaved();
}

function loadSaved() {
  const trips = getSaved();
  const box = $("saved");
  if (!trips.length) { box.innerHTML = EMPTY_SAVED; return; }
  box.innerHTML = "";
  trips.forEach(t => {
    const div = document.createElement("div");
    div.className = "saved-item";
    div.innerHTML = savedItemHTML(t);
    const del = document.createElement("button");
    del.className = "danger"; del.textContent = "Delete";
    del.addEventListener("click", ev => {
      ev.stopPropagation();
      setSaved(getSaved().filter(x => x.id !== t.id));
      loadSaved();
    });
    div.appendChild(del);
    div.addEventListener("click", () => renderPlan(t.plan, false));
    box.appendChild(div);
  });
}
loadSaved();
