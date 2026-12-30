/* Pure business rules: no DOM, no storage. Used by the website AND by tests/test.js. */
(function (root) {
  "use strict";

  /* "09:30" -> 570. A "+1" suffix means next day: "09:00+1" -> 1980. */
  function toMinutes(t) {
    const [clock, plus] = String(t).split("+");
    const [h, m] = clock.split(":").map(Number);
    return h * 60 + m + (plus ? Number(plus) * 1440 : 0);
  }

  /* Minutes on one common timeline, so an overnight slot also clashes with the next morning. */
  function span(slot) {
    const dayStart = Date.parse(slot.day + "T00:00:00Z") / 60000;
    return [dayStart + toMinutes(slot.start), dayStart + toMinutes(slot.end)];
  }

  function overlaps(a, b) {
    const [as, ae] = span(a), [bs, be] = span(b);
    return as < be && bs < ae;
  }

  /* THE single clash implementation: every overlapping pair in a list of time slots. */
  function findClashes(slots) {
    const out = [];
    for (let i = 0; i < slots.length; i++)
      for (let j = i + 1; j < slots.length; j++)
        if (overlaps(slots[i], slots[j])) out.push([slots[i], slots[j]]);
    return out;
  }

  /* Time slots of an event: its sessions, or the event's own time if it has none. */
  function eventSlots(event, sessions) {
    const own = sessions.filter(s => s.eventId === event.id);
    return own.length ? own : [{ eventId: event.id, title: event.title, day: event.date, start: event.start, end: event.end }];
  }

  /* Clashes between different events (two sessions of the same event never count). */
  function eventClashes(selectedIds, events, sessions) {
    const slots = events.filter(e => selectedIds.includes(e.id)).flatMap(e => eventSlots(e, sessions));
    const seen = new Set();
    return findClashes(slots).filter(([a, b]) => {
      const key = [a.eventId, b.eventId].sort().join("|");
      if (a.eventId === b.eventId || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  const holdsSeat = r => r.status === "confirmed" || r.status === "pending";

  function seatsTaken(eventId, registrations) {
    return registrations.filter(r => holdsSeat(r) && r.events.includes(eventId)).length;
  }
  function capacityLeft(event, registrations) {
    return Math.max(0, event.capacity - seatsTaken(event.id, registrations));
  }

  function passCovers(passType, passes, event, passDay) {
    const rule = passes[passType].covers;
    if (rule === "all") return true;
    if (rule === "standard") return !event.premium;
    if (rule === "day") return !event.premium && event.date === passDay;
    return false;
  }

  function registrationTotal({ passType, passDay, eventIds, events, passes, discounts, today }) {
    const base = passes[passType].price;
    const extras = events
      .filter(e => eventIds.includes(e.id) && !passCovers(passType, passes, e, passDay))
      .reduce((sum, e) => sum + e.fee, 0);
    const discount = today <= discounts.until ? (discounts[passType] || 0) : 0;
    return { base, extras, discount, total: Math.max(0, base + extras - discount) };
  }

  function eligibilityError(event, person) {
    const { years, depts } = event.eligibility;
    if (years.length && !years.includes(Number(person.year))) return "only for year " + years.join(", ");
    if (depts.length && !depts.includes(person.dept)) return "only for " + depts.join(", ");
    return "";
  }

  /* "upcoming" | "open" | "closed". Dates are YYYY-MM-DD strings, both ends inclusive. */
  function registrationState(today, config) {
    if (today < config.regOpens) return "upcoming";
    return today > config.regCloses ? "closed" : "open";
  }
  const canCancel = (today, cutoff) => today <= cutoff;

  const normRoll = r => String(r || "").trim().toUpperCase();
  const rollsOf = r => [r.roll, ...Object.values(r.teams || {}).flatMap(t => t.members.map(m => m.roll))].map(normRoll);

  /* Validates a whole registration against the latest data. Returns a list of messages. */
  function validateRegistration(form, ctx) {
    const { events, sessions, registrations, passes, config, today } = ctx;
    const errors = [];
    const state = registrationState(today, config);
    if (state !== "open") errors.push("Registration is " + (state === "closed" ? "closed." : "not open yet."));
    if (!/^[\p{L} .'-]{2,50}$/u.test((form.name || "").trim())) errors.push("Enter a valid name (letters only).");
    if (!/^[A-Za-z0-9/-]{3,20}$/.test((form.roll || "").trim())) errors.push("Enter a valid roll number (3-20 letters or digits).");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((form.email || "").trim())) errors.push("Enter a valid email address.");
    if (!/^[6-9]\d{9}$/.test((form.phone || "").trim())) errors.push("Enter a 10-digit mobile number.");
    if (!config.departments.includes(form.dept)) errors.push("Choose your department.");
    if (![1, 2, 3, 4].includes(Number(form.year))) errors.push("Choose your year.");
    if (!passes[form.passType]) return errors.concat("Choose a valid pass.");
    if (form.passType === "day" && !config.dates.includes(form.passDay)) errors.push("Choose the day for your Day pass.");
    if (!form.events.length) errors.push("Select at least one event.");

    const chosen = events.filter(e => form.events.includes(e.id));
    const active = registrations.filter(holdsSeat);
    const allRolls = [form.roll];

    chosen.forEach(e => {
      if (capacityLeft(e, registrations) <= 0) errors.push(e.title + " is full. You can join its waitlist.");
      const why = eligibilityError(e, form);
      if (why) errors.push(e.title + " is " + why + ".");
      if (e.teamSize.max > 1) {
        const team = (form.teams || {})[e.id] || { name: "", members: [] };
        const size = team.members.length + 1;
        if (!team.name.trim()) errors.push(e.title + ": enter a team name.");
        if (size < e.teamSize.min || size > e.teamSize.max)
          errors.push(e.title + ": team size must be " + e.teamSize.min + " to " + e.teamSize.max + " including you (now " + size + ").");
        team.members.forEach((m, i) => {
          if (!m.name.trim() || !m.roll.trim()) errors.push(e.title + ": fill name and roll number of member " + (i + 2) + ".");
          const restricted = e.eligibility.years.length || e.eligibility.depts.length;
          if (restricted && (!m.dept || !m.year)) errors.push(e.title + ": choose department and year of member " + (i + 2) + ".");
          const w = m.dept && m.year ? eligibilityError(e, m) : "";
          if (w) errors.push(e.title + ": member " + (i + 2) + " is not eligible (" + w + ").");
        });
        const rolls = [form.roll, ...team.members.map(m => m.roll)].map(normRoll).filter(Boolean);
        if (new Set(rolls).size !== rolls.length) errors.push(e.title + ": the same roll number is entered twice.");
        allRolls.push(...team.members.map(m => m.roll));
      }
    });

    /* Already registered, or clashes with something this person or a teammate booked earlier. */
    [...new Set(allRolls.map(normRoll).filter(Boolean))].forEach(roll => {
      const booked = active.filter(r => rollsOf(r).includes(roll)).flatMap(r => r.events);
      const mine = chosen.filter(e => roll === normRoll(form.roll) || ((form.teams || {})[e.id]?.members || []).some(m => normRoll(m.roll) === roll));
      mine.filter(e => booked.includes(e.id)).forEach(e => errors.push(roll + " is already registered for " + e.title + "."));
      eventClashes([...booked, ...mine.map(e => e.id)], events, sessions).forEach(([a, b]) => {
        const ids = [a.eventId, b.eventId];
        const isNew = id => mine.some(e => e.id === id);
        if ((isNew(ids[0]) && booked.includes(ids[1])) || (isNew(ids[1]) && booked.includes(ids[0])))
          errors.push(roll + ": " + a.title + " overlaps " + b.title + " (one is already booked).");
      });
    });

    eventClashes(form.events, events, sessions).forEach(([a, b]) =>
      errors.push("Time clash: " + a.title + " (" + a.start + "-" + a.end + ") overlaps " + b.title + " (" + b.start + "-" + b.end + ")."));
    return [...new Set(errors)];
  }

  function nextId(registrations, prefix) {
    const max = registrations.reduce((m, r) => Math.max(m, Number(r.id.split("-")[1]) || 0), 0);
    return prefix + "-" + String(max + 1).padStart(5, "0");
  }

  /* Returns { registration } after marking, or { error }. Protects against duplicate entry. */
  function markAttendance(registrations, rawId, eventId) {
    const id = String(rawId).trim().toUpperCase();
    const r = registrations.find(x => x.id === id);
    if (!r) return { error: "No registration found for " + (id || "(empty)") + "." };
    if (r.status === "cancelled") return { error: id + " is cancelled. Entry denied." };
    if (r.status === "pending") return { error: id + " is pending payment. Confirm it first." };
    if (!r.events.includes(eventId)) return { error: id + " is not registered for this event." };
    if (r.attended.includes(eventId)) return { error: "Duplicate entry: " + id + " has already been checked in." };
    r.attended.push(eventId);
    return { registration: r };
  }

  /* CSV cell: quoted, and protected against spreadsheet formula injection. */
  function csvCell(v) {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  const api = { toMinutes, overlaps, findClashes, eventSlots, eventClashes, seatsTaken, capacityLeft, holdsSeat, passCovers,
    registrationTotal, eligibilityError, registrationState, canCancel, validateRegistration, nextId, markAttendance, csvCell, rollsOf };
  if (typeof module !== "undefined") module.exports = api; else root.Logic = api;
})(this);
