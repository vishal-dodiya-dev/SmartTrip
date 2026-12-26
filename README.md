# SmartTrip — Budget-Based Travel Planner

SmartTrip helps you plan a trip inside your budget. Enter where you are
starting from, where you want to go, how many people, how many days and your
total budget — SmartTrip makes a complete plan with stay, food, sightseeing,
local transport and travel fare estimates. If the budget is low, it
automatically switches to cheaper options (dharamshala / guest house, budget
food, limited sightseeing) and explains what it changed.

Built by **Vishal Dodiya**.

## Features

- Starting city (Jaora, Ratlam, Indore, Ujjain, Mandsaur, Bhopal, Jaipur,
  Delhi, Mumbai, Ahmedabad, or your own city) and destination (Udaipur,
  Jaipur, Indore, Ujjain, Mandsaur, Goa, Manali, or a custom place)
- Route distance, travel time and return fare estimate by bus / train / car / flight
- Stay options: budget hotel, guest house and dharamshala with per-night and total cost
- Famous and nearby places to visit with distance, time needed and entry cost
- Food cost per person per day and local transport estimate
- Full budget breakdown table with money saved or short
- Auto-adjustment to cheaper options when the budget is low
- Save trip plans in a SQLite database and reopen or delete them later

All prices are rough estimates, not live prices.

## Tech stack

- Node.js + Express (server and API)
- SQLite database via Node's built-in `node:sqlite` — no separate database
  server needed; saved plans live in `data/smarttrip.db`
- Plain HTML, CSS and JavaScript frontend in `public/`

## Setup

Requires Node.js 22.5 or newer.

```bash
npm install
npm start
```

Then open http://localhost:3000 in your browser.

## API

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/plan` | Calculate a trip plan (not saved) |
| POST | `/api/trips` | Calculate and save a trip plan to the database |
| GET | `/api/trips` | List saved trip plans |
| DELETE | `/api/trips/:id` | Delete a saved trip plan |

Example request body:

```json
{ "from": "Jaora", "to": "Udaipur", "people": 4, "days": 3, "budget": 20000, "mode": "bus" }
```
