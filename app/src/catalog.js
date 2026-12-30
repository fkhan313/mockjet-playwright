const airports=[
  { "code": "JFK", "city": "New York",     "name": "John F. Kennedy Intl" },
  { "code": "LAX", "city": "Los Angeles",   "name": "Los Angeles Intl" },
  { "code": "ORD", "city": "Chicago",       "name": "O'Hare Intl" },
  { "code": "DFW", "city": "Dallas",        "name": "Dallas/Fort Worth Intl" },
  { "code": "DTW", "city": "Detroit",       "name": "Detroit Metro Wayne County" },
  { "code": "SEA", "city": "Seattle",       "name": "Seattle-Tacoma Intl" },
  { "code": "MIA", "city": "Miami",         "name": "Miami Intl" },
  { "code": "DEN", "city": "Denver",        "name": "Denver Intl" },
  { "code": "SFO", "city": "San Francisco", "name": "San Francisco Intl" },
  { "code": "BOS", "city": "Boston",        "name": "Logan Intl" },
  { "code": "ATL", "city": "Atlanta",       "name": "Hartsfield-Jackson Atlanta Intl" },
  { "code": "LHR", "city": "London",        "name": "Heathrow Airport" },
  { "code": "NRT", "city": "Tokyo",         "name": "Narita Intl" },
  { "code": "SYD", "city": "Sydney",        "name": "Sydney Kingsford Smith" }
]

;
const bookingsByEmail=new Map();
const USERS = [
  {
    email: "test@mockjet.dev",
    password: "Test1234!",
    name: "Alex Rivera",
    status: "active",
    tier: "basic",
    phone: "(555) 010-2020",
    dob: "1990-05-14",
    passport: "X1234567",
    payment: { cardName: "Alex Rivera", last4: "1111", expiry: "12/28" },
  },
  {
    email: "silver@mockjet.dev",
    password: "Test1234!",
    name: "Morgan Lee",
    status: "active",
    tier: "silver",
    phone: "(555) 010-3030",
    dob: "1985-11-02",
    passport: "Y2345678",
    payment: { cardName: "Morgan Lee", last4: "2222", expiry: "08/27" },
  },
  {
    email: "gold@mockjet.dev",
    password: "Test1234!",
    name: "John Carter",
    status: "active",
    tier: "gold",
    phone: "(555) 010-4040",
    dob: "1978-03-27",
    passport: "Z3456789",
    payment: { cardName: "John Carter", last4: "3333", expiry: "03/29" },
  },
  {
    email: "locked@mockjet.dev",
    password: "Test1234!",
    name: "Locked Account",
    status: "locked",
    tier: "basic",
    phone: "",
    dob: "",
    passport: "",
  },
];

function findUserByEmail(email) {
  return USERS.find(
    (u) => u.email.toLowerCase() === String(email || "").toLowerCase(),
  );
}

// Tier benefit: Silver/Gold get free checked bags on economy fares.
// Premium/business already include a bag, so the perk only applies to economy.
function tierCheckedBags(user) {
  if (!user) return 0;
  if (user.tier === "gold") return 2;
  if (user.tier === "silver") return 1;
  return 0;
}

// 6-character uppercase alphanumeric confirmation code (e.g. "K7Q2MZ")
const CONFIRMATION_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
function randomConfirmationCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code +=
      CONFIRMATION_ALPHABET[
        Math.floor(Math.random() * CONFIRMATION_ALPHABET.length)
      ];
  }
  return code;
}


function seedBookings() {
  const seedFlight = (overrides) => ({
    airline: "SkyBridge Air",
    airlineCode: "SB",
    flightNumber: "SB482",
    from: "DTW",
    to: "JFK",
    date: "2026-09-14",
    departTime: "08:15",
    arriveTime: "10:02",
    durationMinutes: 107,
    stops: 0,
    stopCities: [],
    price: 214,
    cabin: "economy",
    seatsLeft: 6,
    baggage: { carryOn: true, checked: 0 },
    gate: "C12",
    ...overrides,
  });

  bookingsByEmail.set("test@mockjet.dev", [
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-07-02T14:20:00.000Z",
      bookedBy: "test@mockjet.dev",
      status: "confirmed",
      outbound: seedFlight({
        from: "DTW",
        to: "JFK",
        date: "2026-09-14",
        flightNumber: "SB482",
      }),
      returnFlight: seedFlight({
        from: "JFK",
        to: "DTW",
        date: "2026-09-21",
        flightNumber: "SB491",
        departTime: "17:40",
        arriveTime: "19:26",
      }),
      passengers: [{ seat: 1, name: "Alex Rivera", passport: "X1234567" }],
      contact: { email: "test@mockjet.dev", phone: "(555) 010-2020" },
      total: 428,
      seatAssignment: null,
      boardingGroup: null,
    },
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-05-11T09:05:00.000Z",
      bookedBy: "test@mockjet.dev",
      status: "checked-in",
      outbound: seedFlight({
        from: "SFO",
        to: "ORD",
        date: "2026-08-20",
        flightNumber: "AU177",
        airline: "Aurora Airlines",
        airlineCode: "AU",
        gate: "B7",
      }),
      returnFlight: null,
      passengers: [{ seat: 1, name: "Alex Rivera", passport: "X1234567" }],
      contact: { email: "test@mockjet.dev", phone: "(555) 010-2020" },
      total: 189,
      seatAssignment: "14C",
      boardingGroup: "3",
    },
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-04-01T11:45:00.000Z",
      bookedBy: "test@mockjet.dev",
      status: "cancelled",
      outbound: seedFlight({
        from: "MIA",
        to: "BOS",
        date: "2026-06-02",
        flightNumber: "CW309",
        airline: "Continental Wing",
        airlineCode: "CW",
        gate: "A4",
      }),
      returnFlight: seedFlight({
        from: "BOS",
        to: "MIA",
        date: "2026-06-09",
        flightNumber: "CW310",
        airline: "Continental Wing",
        airlineCode: "CW",
        departTime: "20:10",
        arriveTime: "23:15",
      }),
      passengers: [{ seat: 1, name: "Alex Rivera", passport: "X1234567" }],
      contact: { email: "test@mockjet.dev", phone: "(555) 010-2020" },
      total: 356,
      seatAssignment: null,
      boardingGroup: null,
    },
  ]);

  bookingsByEmail.set("silver@mockjet.dev", [
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-06-18T10:30:00.000Z",
      bookedBy: "silver@mockjet.dev",
      status: "confirmed",
      outbound: seedFlight({
        from: "LAX",
        to: "SEA",
        date: "2026-10-02",
        flightNumber: "PC221",
        airline: "Pacific Crest Airways",
        airlineCode: "PC",
        gate: "D3",
      }),
      returnFlight: seedFlight({
        from: "SEA",
        to: "LAX",
        date: "2026-10-09",
        flightNumber: "PC222",
        airline: "Pacific Crest Airways",
        airlineCode: "PC",
        departTime: "14:25",
        arriveTime: "16:40",
        gate: "A9",
      }),
      passengers: [{ seat: 1, name: "Morgan Lee", passport: "Y2345678" }],
      contact: { email: "silver@mockjet.dev", phone: "(555) 010-3030" },
      total: 312,
      seatAssignment: null,
      boardingGroup: null,
    },
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-03-22T16:10:00.000Z",
      bookedBy: "silver@mockjet.dev",
      status: "checked-in",
      outbound: seedFlight({
        from: "DEN",
        to: "PHX",
        date: "2026-07-15",
        flightNumber: "NS88",
        airline: "Northern Star Air",
        airlineCode: "NS",
        gate: "B2",
      }),
      returnFlight: null,
      passengers: [{ seat: 1, name: "Morgan Lee", passport: "Y2345678" }],
      contact: { email: "silver@mockjet.dev", phone: "(555) 010-3030" },
      total: 148,
      seatAssignment: "9A",
      boardingGroup: "2",
    },
  ]);

  bookingsByEmail.set("gold@mockjet.dev", [
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-07-28T08:45:00.000Z",
      bookedBy: "gold@mockjet.dev",
      status: "confirmed",
      outbound: seedFlight({
        from: "JFK",
        to: "LHR",
        date: "2026-11-05",
        flightNumber: "SB900",
        cabin: "business",
        price: 1890,
        gate: "E7",
      }),
      returnFlight: seedFlight({
        from: "LHR",
        to: "JFK",
        date: "2026-11-12",
        flightNumber: "SB901",
        cabin: "business",
        price: 1890,
        departTime: "11:20",
        arriveTime: "14:05",
        gate: "F2",
      }),
      passengers: [{ seat: 1, name: "John Carter", passport: "Z3456789" }],
      contact: { email: "gold@mockjet.dev", phone: "(555) 010-4040" },
      total: 3780,
      seatAssignment: null,
      boardingGroup: null,
    },
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-05-30T13:20:00.000Z",
      bookedBy: "gold@mockjet.dev",
      status: "checked-in",
      outbound: seedFlight({
        from: "SFO",
        to: "JFK",
        date: "2026-08-28",
        flightNumber: "AU188",
        airline: "Aurora Airlines",
        airlineCode: "AU",
        cabin: "premium",
        price: 640,
        gate: "C5",
      }),
      returnFlight: null,
      passengers: [{ seat: 1, name: "John Carter", passport: "Z3456789" }],
      contact: { email: "gold@mockjet.dev", phone: "(555) 010-4040" },
      total: 640,
      seatAssignment: "2A",
      boardingGroup: "1",
    },
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-04-14T09:15:00.000Z",
      bookedBy: "gold@mockjet.dev",
      status: "confirmed",
      outbound: seedFlight({
        from: "ORD",
        to: "MIA",
        date: "2026-12-18",
        flightNumber: "CW410",
        airline: "Continental Wing",
        airlineCode: "CW",
        cabin: "premium",
        price: 520,
        gate: "B11",
      }),
      returnFlight: seedFlight({
        from: "MIA",
        to: "ORD",
        date: "2026-12-26",
        flightNumber: "CW411",
        airline: "Continental Wing",
        airlineCode: "CW",
        cabin: "premium",
        price: 520,
        departTime: "18:35",
        arriveTime: "20:50",
        gate: "A6",
      }),
      passengers: [{ seat: 1, name: "John Carter", passport: "Z3456789" }],
      contact: { email: "gold@mockjet.dev", phone: "(555) 010-4040" },
      total: 1040,
      seatAssignment: null,
      boardingGroup: null,
    },
    {
      confirmationCode: randomConfirmationCode(),
      bookedAt: "2026-02-09T15:40:00.000Z",
      bookedBy: "gold@mockjet.dev",
      status: "cancelled",
      outbound: seedFlight({
        from: "SEA",
        to: "LAS",
        date: "2026-03-20",
        flightNumber: "NS120",
        airline: "Northern Star Air",
        airlineCode: "NS",
        cabin: "economy",
        price: 210,
        gate: "C3",
      }),
      returnFlight: null,
      passengers: [{ seat: 1, name: "John Carter", passport: "Z3456789" }],
      contact: { email: "gold@mockjet.dev", phone: "(555) 010-4040" },
      total: 210,
      seatAssignment: null,
      boardingGroup: null,
    },
  ]);
}
seedBookings();
for(const [email,list] of bookingsByEmail) list.forEach((b,i)=>b.confirmationCode="S"+email[0].toUpperCase()+String(i+1).padStart(4,"0"));


const AIRLINES = [
  { code: "SB", name: "SkyBridge Air" },
  { code: "AU", name: "Aurora Airlines" },
  { code: "CW", name: "Continental Wing" },
  { code: "NS", name: "Northern Star Air" },
  { code: "PC", name: "Pacific Crest Airways" },
];

const CABINS = ["economy", "premium", "business"];

// --- deterministic PRNG so the same search always returns the same results ---
function seededRandom(seedStr) {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  return function () {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function minutesToClock(mins) {
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function generateFlights(from, to, date, cabin) {
  const rand = seededRandom(`${from}-${to}-${date}-${cabin || "economy"}`);
  const count = 4 + Math.floor(rand() * 4); // 4-7 flights
  const flights = [];

  for (let i = 0; i < count; i++) {
    const airline = AIRLINES[Math.floor(rand() * AIRLINES.length)];
    const flightNumber = `${airline.code}${100 + Math.floor(rand() * 899)}`;
    const departMinutes = Math.floor(rand() * 1380);
    const durationMinutes = 90 + Math.floor(rand() * 480);
    const stops = rand() < 0.45 ? 0 : rand() < 0.8 ? 1 : 2;
    const basePrice = 89 + Math.floor(rand() * 650);
    const cabinMultiplier =
      cabin === "business" ? 3.4 : cabin === "premium" ? 1.7 : 1;
    const price = Math.round(basePrice * cabinMultiplier);
    const stopCities = [];
    for (let s = 0; s < stops; s++) {
      const pool = airports.filter((a) => a.code !== from && a.code !== to);
      stopCities.push(pool[Math.floor(rand() * pool.length)].code);
    }

    flights.push({
      id: `${date}-${from}-${to}-${flightNumber}-${i}`,
      airline: airline.name,
      airlineCode: airline.code,
      flightNumber,
      from,
      to,
      date,
      departTime: minutesToClock(departMinutes),
      arriveTime: minutesToClock(departMinutes + durationMinutes),
      durationMinutes,
      stops,
      stopCities,
      price,
      cabin: cabin || "economy",
      seatsLeft: 1 + Math.floor(rand() * 9),
      baggage: { carryOn: true, checked: cabin === "economy" ? 0 : 1 },
      gate: `${String.fromCharCode(65 + Math.floor(rand() * 6))}${1 + Math.floor(rand() * 30)}`,
    });
  }

  return flights;
}



export { airports, USERS, bookingsByEmail, generateFlights, tierCheckedBags };
