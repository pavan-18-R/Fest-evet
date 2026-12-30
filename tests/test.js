/* Run with:  node tests/test.js */
const assert = require("assert");
global.window = global;
["config", "events", "speakers", "sessions", "passes", "registrations"].forEach(f => require("../data/" + f + ".js"));
const L = require("../js/logic.js");
const { config, events, sessions, passes, discounts, speakers, sampleRegistrations: regs } = FEST_DATA;
const ev = id => events.find(e => e.id === id);
let n = 0;
const test = (name, fn) => { fn(); n++; console.log("PASS " + name); };

const person = { name: "Test Student", roll: "T100", email: "t@x.com", phone: "9876543210", dept: "CSE", year: 3, passType: "none", passDay: "", teams: {} };
const check = (form, r = regs, today = "2026-12-30") => L.validateRegistration({ ...person, ...form }, { events, sessions, registrations: r, passes, config, today });

test("seed data: 12 events, 8 speakers, 30 sessions, 40 registrations", () =>
  assert.deepStrictEqual([events.length, speakers.length, sessions.length, regs.length], [12, 8, 30, 40]));
test("time parsing handles +1", () => { assert.strictEqual(L.toMinutes("09:30"), 570); assert.strictEqual(L.toMinutes("09:00+1"), 1980); });
test("hackathon 09:00-09:00+1 blocks the 10:00 seminar", () => {
  assert.strictEqual(L.eventClashes(["E1", "E2"], events, sessions).length, 1);
  assert(check({ events: ["E1", "E2"] }).some(m => /Time clash/.test(m)));
});
test("overnight event clashes with next morning", () => assert(L.overlaps(
  { day: "2027-02-12", start: "09:00", end: "09:00+1" }, { day: "2027-02-13", start: "08:00", end: "08:30" })));
test("back-to-back slots do not clash", () => assert(!L.overlaps(
  { day: "2027-02-12", start: "09:00", end: "10:00" }, { day: "2027-02-12", start: "10:00", end: "11:00" })));
test("valid registration has no errors", () => assert.deepStrictEqual(check({ events: ["E2"] }), []));
test("full event is blocked with waitlist message", () => {
  assert.strictEqual(L.capacityLeft(ev("E4"), regs), 0);
  assert(check({ events: ["E4"] }).some(m => /full.*waitlist/i.test(m)));
});
test("cancelling releases capacity", () => {
  const copy = JSON.parse(JSON.stringify(regs));
  copy.find(r => r.events.includes("E4")).status = "cancelled";
  assert.strictEqual(L.capacityLeft(ev("E4"), copy), 1);
});
test("eligibility by year and department", () => {
  assert(check({ events: ["E11"], year: 1 }).some(m => /only for year/.test(m)));
  assert(check({ events: ["E11"], dept: "MBA" }).some(m => /only for CSE/.test(m)));
});
test("team size rule", () => {
  assert(check({ events: ["E12"] }).some(m => /team size/.test(m)));
  assert.deepStrictEqual(check({ events: ["E12"], teams: { E12: { name: "A", members: [{ name: "Bee", roll: "T101", dept: "IT", year: 2 }] } } }), []);
});
test("duplicate and later clashing booking are rejected", () => {
  const mine = [{ ...person, id: "FEST26-00099", events: ["E9"], status: "confirmed", teams: {}, attended: [] }];
  assert(check({ events: ["E9"] }, mine).some(m => /already registered/.test(m)));
  assert(check({ events: ["E2"] }, mine).some(m => /overlaps/.test(m)));
});
test("validation of participant fields", () => assert.strictEqual(check({ events: ["E2"], name: "1", roll: "", email: "x", phone: "123" }).length, 4));
test("registration closed outside dates", () => assert(check({ events: ["E2"] }, regs, "2027-03-01").some(m => /closed/.test(m))));
test("pass pricing and early-bird discount", () => {
  const total = (passType, eventIds, today = "2026-12-30", passDay = "") => L.registrationTotal({ passType, passDay, eventIds, events, passes, discounts, today }).total;
  assert.strictEqual(total("none", ["E3"]), 10000);
  assert.strictEqual(total("full", ["E3", "E10"]), 59900);
  assert.strictEqual(total("full", ["E4"]), 89900);
  assert.strictEqual(total("vip", ["E4"]), 129900);
  assert.strictEqual(total("day", ["E3"], "2027-02-01", config.dates[1]), 29900);
});
test("attendance: duplicate protection", () => {
  const copy = JSON.parse(JSON.stringify(regs));
  const r = copy[0];
  assert(L.markAttendance(copy, r.id.toLowerCase(), r.events[0]).registration);
  assert(/Duplicate/.test(L.markAttendance(copy, r.id, r.events[0]).error));
  assert(L.markAttendance(copy, "FEST26-99999", "E4").error);
});
test("registration ID format", () => assert.strictEqual(L.nextId(regs, "FEST26"), "FEST26-00041"));
test("CSV cells are escaped", () => assert.strictEqual(L.csvCell('=1+"a"'), '"\'=1+""a"""'));
test("no sample event is over capacity", () => events.forEach(e => assert(L.seatsTaken(e.id, regs) <= e.capacity, e.title)));
console.log(`\nAll ${n} tests passed.`);
