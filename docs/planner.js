// SmartTrip planner - browser version for GitHub Pages (same logic as lib/planner.js)
// SmartTrip planner logic: destinations, distances, fares and budget fitting.
// All prices are rough estimates in Indian Rupees (₹), not live prices.

const CITIES = {
  Jaora: [23.63, 75.13], Ratlam: [23.33, 75.04], Indore: [22.72, 75.86],
  Ujjain: [23.18, 75.78], Mandsaur: [24.07, 75.07], Bhopal: [23.26, 77.41],
  Jaipur: [26.91, 75.79], Delhi: [28.61, 77.21], Mumbai: [19.08, 72.88],
  Ahmedabad: [23.02, 72.57], Udaipur: [24.59, 73.71], Goa: [15.30, 74.12],
  Manali: [32.24, 77.19]
};

// stay: per room per night. food: per person per day tiers.
// local: local transport per day for the group. places: [name, km from centre, hours, entry ₹/person]
const DESTINATIONS = {
  Udaipur: { stay: { hotel: 1800, guest: 1100, dharamshala: 500 }, food: [300, 500, 800], local: 600,
    places: [["City Palace", 1, 3, 300], ["Lake Pichola boat ride", 1, 1.5, 450], ["Jagdish Temple", 1, 1, 0],
      ["Saheliyon Ki Bari", 4, 1.5, 50], ["Fateh Sagar Lake", 5, 2, 0], ["Monsoon Palace", 9, 2.5, 150]] },
  Jaipur: { stay: { hotel: 2000, guest: 1200, dharamshala: 500 }, food: [300, 550, 850], local: 700,
    places: [["Amber Fort", 11, 3, 100], ["Hawa Mahal", 1, 1, 50], ["City Palace", 1, 2, 300],
      ["Jantar Mantar", 1, 1.5, 50], ["Jal Mahal", 7, 1, 0], ["Nahargarh Fort", 8, 2.5, 50]] },
  Indore: { stay: { hotel: 1700, guest: 1000, dharamshala: 450 }, food: [280, 480, 750], local: 550,
    places: [["Rajwada Palace", 1, 1.5, 0], ["Sarafa Bazaar (night food street)", 1, 2, 0],
      ["Lal Bagh Palace", 4, 2, 50], ["Kanch Mandir", 1, 1, 0], ["Patalpani Waterfall", 36, 4, 0]] },
  Ujjain: { stay: { hotel: 1500, guest: 900, dharamshala: 400 }, food: [250, 450, 700], local: 450,
    places: [["Mahakaleshwar Temple", 1, 2.5, 0], ["Ram Ghat, Shipra River", 1, 1.5, 0],
      ["Harsiddhi Temple", 1, 1, 0], ["Kal Bhairav Temple", 5, 1.5, 0], ["Mahakal Lok Corridor", 1, 2, 0]] },
  Mandsaur: { stay: { hotel: 1200, guest: 750, dharamshala: 350 }, food: [250, 420, 650], local: 400,
    places: [["Pashupatinath Temple", 2, 2, 0], ["Shivna River ghat", 2, 1, 0],
      ["Dashpur old city walk", 1, 2, 0], ["Gandhi Sagar Dam", 60, 5, 0]] },
  Goa: { stay: { hotel: 2800, guest: 1600, dharamshala: 700 }, food: [400, 700, 1100], local: 900,
    places: [["Baga Beach", 16, 4, 0], ["Basilica of Bom Jesus", 10, 1.5, 0], ["Fort Aguada", 18, 2, 0],
      ["Dudhsagar Falls trip", 60, 6, 500], ["Palolem Beach", 70, 5, 0], ["Anjuna Flea Market", 21, 3, 0]] },
  Manali: { stay: { hotel: 2400, guest: 1400, dharamshala: 600 }, food: [350, 600, 950], local: 800,
    places: [["Hadimba Temple", 2, 1.5, 0], ["Mall Road", 0.5, 2, 0], ["Solang Valley", 14, 5, 500],
      ["Vashisht Hot Springs", 3, 2, 0], ["Old Manali cafes", 2, 3, 0], ["Jogini Waterfall", 4, 2.5, 0]] }
};
const GENERIC = { stay: { hotel: 1600, guest: 1000, dharamshala: 450 }, food: [300, 500, 800], local: 550,
  places: [["Main market and old city", 1, 3, 0], ["Famous local temple / monument", 3, 2, 50],
    ["Lake / garden / viewpoint", 6, 2.5, 50], ["Nearby day-trip spot", 25, 5, 100]] };

function distanceKm(a, b) {
  if (!CITIES[a] || !CITIES[b]) return null;
  if (a === b) return 0;
  const [lat1, lon1] = CITIES[a], [lat2, lon2] = CITIES[b];
  const rad = d => d * Math.PI / 180;
  const h = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)) * 1.25); // road factor
}

const MODES = {
  bus:    { label: "Bus",    perKm: 1.6,  speed: 45,  perPerson: true },
  train:  { label: "Train",  perKm: 1.2,  speed: 60,  perPerson: true },
  car:    { label: "Car",    perKm: 12,   speed: 55,  perPerson: false },
  flight: { label: "Flight", perKm: 4.5,  speed: 650, perPerson: true, base: 3000 }
};

function fare(mode, km, people) {
  if (!km) return 0;
  const m = MODES[mode] || MODES.bus;
  const oneWay = (m.base || 0) + m.perKm * km;
  const total = m.perPerson ? oneWay * people : oneWay;
  return Math.round(total * 2 / 10) * 10; // return fare, rounded to ₹10
}

// Budget tiers, best first. The planner picks the best tier that fits.
const TIERS = [
  { key: "comfort", name: "Comfort", stay: "hotel", foodIdx: 2, localFactor: 1.4, places: "all" },
  { key: "balanced", name: "Balanced", stay: "guest", foodIdx: 1, localFactor: 1, places: "all" },
  { key: "saver", name: "Saver", stay: "dharamshala", foodIdx: 0, localFactor: 0.7, places: "all" },
  { key: "super", name: "Super Saver", stay: "dharamshala", foodIdx: 0, localFactor: 0.5, places: 2 }
];
const STAY_LABEL = { hotel: "Budget hotel", guest: "Guest house", dharamshala: "Dharamshala" };
const FOOD_LABEL = ["Budget food (dhaba / street food)", "Standard food (small restaurants)", "Comfort food (good restaurants)"];

function buildPlan(input) {
  const people = Math.max(1, Math.min(50, parseInt(input.people) || 1));
  const days = Math.max(1, Math.min(30, parseInt(input.days) || 1));
  const budget = Math.max(0, parseInt(input.budget) || 0);
  const mode = MODES[input.mode] ? input.mode : "bus";
  const from = String(input.from || "").trim() || "Jaora";
  const to = String(input.to || "").trim() || "Udaipur";
  const dest = DESTINATIONS[to] || GENERIC;
  const nights = Math.max(1, days - 1);
  const rooms = Math.ceil(people / 2);

  let km = distanceKm(from, to);
  if (km === null) km = Math.max(0, parseInt(input.distanceKm) || 300);

  const travel = fare(mode, km, people);
  const hours = km ? Math.round(km / MODES[mode].speed * 10) / 10 : 0;

  function costFor(tier) {
    const stayPerNight = dest.stay[tier.stay];
    const stay = stayPerNight * rooms * nights;
    const foodPerDay = dest.food[tier.foodIdx];
    const food = foodPerDay * people * days;
    const localPerDay = Math.round(dest.local * tier.localFactor / 50) * 50;
    const local = localPerDay * days;
    const chosen = tier.places === "all" ? dest.places : dest.places.slice(0, tier.places);
    const sightseeing = chosen.reduce((s, p) => s + p[3], 0) * people;
    const other = Math.round((stay + food + local + sightseeing + travel) * 0.05 / 50) * 50;
    const total = travel + stay + food + local + sightseeing + other;
    return { tier, stayPerNight, stay, foodPerDay, food, localPerDay, local, chosen, sightseeing, other, total };
  }

  const options = TIERS.map(costFor);
  const picked = options.find(o => o.total <= budget) || options[options.length - 1];
  const changes = [];
  if (picked.tier.key !== "comfort") {
    changes.push(`Stay set to ${STAY_LABEL[picked.tier.stay].toLowerCase()} to fit your budget.`);
    changes.push(`Food set to ${FOOD_LABEL[picked.tier.foodIdx].toLowerCase()}.`);
    if (picked.tier.places !== "all") changes.push(`Sightseeing limited to the top ${picked.tier.places} places.`);
    if (picked.tier.localFactor < 1) changes.push("Local travel kept to shared / budget options.");
  }

  return {
    from, to, people, days, nights, rooms, budget, mode,
    modeLabel: MODES[mode].label, distanceKm: km, travelHours: hours,
    planName: picked.tier.name,
    stayType: STAY_LABEL[picked.tier.stay], stayPerNight: picked.stayPerNight,
    stayOptions: Object.entries(dest.stay).map(([k, v]) => ({ type: STAY_LABEL[k], perNight: v, total: v * rooms * nights })),
    foodType: FOOD_LABEL[picked.tier.foodIdx], foodPerPersonPerDay: picked.foodPerDay,
    localPerDay: picked.localPerDay,
    places: picked.chosen.map(p => ({ name: p[0], distanceKm: p[1], hours: p[2], entryPerPerson: p[3] })),
    allPlaces: dest.places.map(p => ({ name: p[0], distanceKm: p[1], hours: p[2], entryPerPerson: p[3] })),
    breakdown: [
      { item: `Travel ${from} → ${to} and back (${MODES[mode].label})`, amount: travel },
      { item: `Stay (${STAY_LABEL[picked.tier.stay]}, ${rooms} room × ${nights} night)`, amount: picked.stay },
      { item: `Food (${people} people × ${days} days)`, amount: picked.food },
      { item: `Local transport (${days} days)`, amount: picked.local },
      { item: "Sightseeing entry tickets", amount: picked.sightseeing },
      { item: "Other / buffer (approx 5%)", amount: picked.other }
    ],
    total: picked.total,
    saved: budget - picked.total,
    fits: picked.total <= budget,
    changes,
    note: "All prices are rough estimates. Actual prices can change by season and availability."
  };
}

// Browser export (static GitHub Pages version - no server needed)
if (typeof window !== "undefined") {
  window.SmartTripPlanner = { buildPlan, CITIES, DESTINATIONS, MODES };
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { buildPlan, CITIES, DESTINATIONS, MODES };
}
