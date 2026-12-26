// SmartTrip static version (GitHub Pages): plan runs in browser via planner.js, saved plans in localStorage.
const START_CITIES = ["Jaora", "Ratlam", "Indore", "Ujjain", "Mandsaur", "Bhopal", "Jaipur", "Delhi", "Mumbai", "Ahmedabad"];
const DESTINATIONS = ["Udaipur", "Jaipur", "Indore", "Ujjain", "Mandsaur", "Goa", "Manali"];
const $ = id => document.getElementById(id);
const inr = n => "₹" + Number(n).toLocaleString("en-IN");
let currentInput = null;

function fillSelect(el, items) {
  el.innerHTML = items.map(c => `<option>${c}</option>`).join("") + `<option value="__custom">Other city…</option>`;
}
fillSelect($("from"), START_CITIES);
fillSelect($("to"), DESTINATIONS);

function syncCustom() {
  const fromCustom = $("from").value === "__custom";
  const toCustom = $("to").value === "__custom";
  $("from-custom-wrap").classList.toggle("hidden", !fromCustom);
  $("to-custom-wrap").classList.toggle("hidden", !toCustom);
  $("distance-wrap").classList.toggle("hidden", !(fromCustom || toCustom));
}
$("from").addEventListener("change", syncCustom);
$("to").addEventListener("change", syncCustom);

function readInput() {
  return {
    from: $("from").value === "__custom" ? $("from-custom").value.trim() : $("from").value,
    to: $("to").value === "__custom" ? $("to-custom").value.trim() : $("to").value,
    distanceKm: parseInt($("distance").value) || 300,
    people: parseInt($("people").value) || 1,
    days: parseInt($("days").value) || 1,
    budget: parseInt($("budget").value) || 0,
    mode: $("mode").value
  };
}

function renderPlan(plan, showSave) {
  const el = $("result");
  el.classList.remove("hidden");
  el.innerHTML = `
    <p class="route">${plan.from} → ${plan.to}</p>
    <p class="muted">Approx ${plan.distanceKm} km · about ${plan.travelHours} hours one way by ${plan.modeLabel} ·
      ${plan.people} people · ${plan.days} days · Budget ${inr(plan.budget)}</p>
    <p><span class="badge ${plan.fits ? "" : "bad"}">${plan.planName} plan</span>
      ${plan.fits
        ? `Trip fits your budget. Approx <b>${inr(plan.saved)}</b> can be saved.`
        : `Trip is <b>${inr(-plan.saved)}</b> over budget even with the cheapest options. Try fewer days or a nearer place.`}
    </p>
    ${plan.changes.length ? `<h3>Adjusted for your budget</h3><ul>${plan.changes.map(c => `<li>${c}</li>`).join("")}</ul>` : ""}
    <h3>🏨 Stay options (estimates)</h3>
    <table><tr><th>Type</th><th>Per night</th><th>Total (${plan.rooms} room × ${plan.nights} night)</th></tr>
      ${plan.stayOptions.map(s => `<tr><td>${s.type}${s.type === plan.stayType ? " ✅" : ""}</td><td>${inr(s.perNight)}</td><td>${inr(s.total)}</td></tr>`).join("")}
    </table>
    <h3>📍 Places to visit</h3>
    <ul>${plan.places.map(p => `<li><b>${p.name}</b> — ${p.distanceKm} km, about ${p.hours} hrs, entry ${p.entryPerPerson ? inr(p.entryPerPerson) + "/person" : "free"}</li>`).join("")}</ul>
    <p>🍴 Food: ${plan.foodType} — approx ${inr(plan.foodPerPersonPerDay)} per person per day.<br>
       🚌 Local transport: approx ${inr(plan.localPerDay)} per day.</p>
    <h3>💰 Budget breakdown</h3>
    <table>${plan.breakdown.map(b => `<tr><td>${b.item}</td><td>${inr(b.amount)}</td></tr>`).join("")}
      <tr class="total"><td>Total estimate</td><td>${inr(plan.total)}</td></tr></table>
    <p class="muted">${plan.note}</p>
    ${showSave ? `<button class="secondary" id="save-btn">Save this plan</button>` : ""}`;
  if (showSave) $("save-btn").addEventListener("click", savePlan);
  el.scrollIntoView({ behavior: "smooth" });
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
  if (!trips.length) { box.innerHTML = `<p class="muted">No saved plans yet.</p>`; return; }
  box.innerHTML = "";
  trips.forEach(t => {
    const div = document.createElement("div");
    div.className = "saved-item";
    div.innerHTML = `<span><b>${t.from} → ${t.to}</b><br><span class="muted">${t.people} people · ${t.days} days · budget ${inr(t.budget)} · estimate ${inr(t.total)}</span></span>`;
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
