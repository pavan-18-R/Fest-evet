/* 40 sample registrations for the demo (generated, but the same on every load). */
(function () {
  const first = ["Aarav","Diya","Kabir","Ishita","Rohan","Sana","Nikhil","Pooja","Aditya","Kavya","Farhan","Neha","Varun","Riya","Sameer","Tanvi","Harsh","Anjali","Yash","Lakshmi"];
  const last = ["Sharma","Reddy","Patel","Nair","Khan","Gupta","Joshi","Pillai"];
  const picks = ["E4","E4","E1","E3","E2","E9","E6","E10","E12","E5","E8","E7","E11","E2"];
  const byId = Object.fromEntries(FEST_DATA.events.map(e => [e.id, e]));
  FEST_DATA.sampleRegistrations = Array.from({ length: 40 }, (_, i) => {
    /* Robo Race (capacity 8) is filled completely to demonstrate the waitlist. */
    const id = i < 8 ? "E4" : picks[2 + (i % (picks.length - 2))];
    const e = byId[id];
    const depts = e.eligibility.depts.length ? e.eligibility.depts : FEST_DATA.config.departments;
    const years = e.eligibility.years.length ? e.eligibility.years : [1,2,3,4];
    const name = first[i % first.length] + " " + last[(i * 3) % last.length];
    const person = n => ({ name: first[(i + n * 7) % 20] + " " + last[(i + n) % 8], roll: "R" + (500 + i) + "M" + n, dept: depts[i % depts.length], year: years[i % years.length] });
    const teams = {};
    if (e.teamSize.max > 1) teams[id] = { name: "Team " + (i + 1), members: Array.from({ length: e.teamSize.min - 1 }, (_, n) => person(n + 1)) };
    /* Some participants bought a Full pass (never for premium events). */
    const full = i % 6 === 2 && !e.premium;
    const status = i % 9 === 8 ? "pending" : "confirmed";
    return {
      id: FEST_DATA.config.idPrefix + "-" + String(i + 1).padStart(5, "0"),
      name, roll: "R" + (100 + i), email: name.toLowerCase().replace(" ", ".") + i + "@college.edu",
      phone: "9" + String(800000000 + i * 137), dept: depts[i % depts.length], year: years[i % years.length],
      passType: full ? "full" : "none", passDay: "", events: [id], teams,
      amounts: full ? { base: 69900, extras: 0, discount: 10000, total: 59900 } : { base: 0, extras: e.fee, discount: 0, total: e.fee }, status,
      attended: [], registeredAt: new Date(Date.UTC(2026, 11, 2 + (i % 25), 6, 0)).toISOString()
    };
  });
})();
