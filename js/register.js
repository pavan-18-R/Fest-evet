/* Registration form: live fee summary, clash/capacity/eligibility checks, waitlist. */
Pages.register = (app, preselect) => {
  if (regState() !== "open") {
    app.innerHTML = `<section class="wrap narrow"><h1>Registration</h1><p class="alert">Registration is ${regState() === "closed" ? "closed" : "not open yet"}. It runs from ${esc(niceDate(CFG.regOpens))} to ${esc(niceDate(CFG.regCloses))}.</p></section>`;
    return;
  }
  const events = allEvents(), sessions = allSessions(), passes = FEST_DATA.passes;
  const early = todayStr() <= FEST_DATA.discounts.until;
  const select = (name, list, label, first) => `<select name="${name}" required><option value="">${first}</option>${list.map(v => `<option value="${esc(v)}">${esc(label(v))}</option>`).join("")}</select>`;
  app.innerHTML = `<section class="wrap">
    <h1>Register</h1>
    <form id="reg" novalidate class="reg">
      <div>
        <fieldset><legend>1. Your details</legend><div class="two">
          <label>Full name<input name="name" autocomplete="name" required></label>
          <label>Roll number<input name="roll" required></label>
          <label>Email<input name="email" type="email" autocomplete="email" required></label>
          <label>Phone<input name="phone" inputmode="numeric" maxlength="10" required></label>
          <label>Department${select("dept", CFG.departments, x => x, "Choose")}</label>
          <label>Year${select("year", [1, 2, 3, 4], x => "Year " + x, "Choose")}</label>
        </div></fieldset>
        <fieldset><legend>2. Pass</legend>
          ${early ? `<p class="badge ok">Early-bird discount until ${esc(niceDate(FEST_DATA.discounts.until))}</p>` : ""}
          <div class="passes">${Object.entries(passes).map(([k, p]) => `<label class="pass"><input type="radio" name="passType" value="${k}" ${k === "none" ? "checked" : ""}><b>${esc(p.name)}</b><span>${p.price ? rupees(p.price) : "₹0"}</span><small>${esc(p.blurb)}</small></label>`).join("")}</div>
          <label id="passDayBox" hidden>Which day?${select("passDay", CFG.dates, niceDate, "Choose")}</label>
        </fieldset>
        <fieldset><legend>3. Events</legend><div id="choices"></div></fieldset>
        <div id="teams"></div>
      </div>
      <aside class="summary card pad">
        <h2>Summary</h2><div id="summary"></div>
        <label>Payment<select name="payment"><option value="online">Online now (simulated)</option><option value="desk">Pay at help desk (pending)</option></select></label>
        <div id="errors" role="alert"></div>
        <button class="btn wide">Confirm registration</button>
      </aside>
    </form></section>`;

  const form = $("#reg");
  const selected = new Set(events.some(e => e.id === preselect) ? [preselect] : []);
  const teams = {};

  const read = () => ({
    name: form.name.value.trim(), roll: form.roll.value.trim().toUpperCase(), email: form.email.value.trim(), phone: form.phone.value.trim(),
    dept: form.dept.value, year: Number(form.year.value), passType: form.passType.value, passDay: form.passDay.value,
    events: [...selected], teams: Object.fromEntries(Object.entries(teams).filter(([id]) => selected.has(id)))
  });

  function renderChoices() {
    const regs = allRegs(), person = read();
    $("#choices").innerHTML = events.map(e => {
      const full = Logic.capacityLeft(e, regs) === 0;
      const why = person.dept && person.year ? Logic.eligibilityError(e, person) : "";
      const clash = !selected.has(e.id) && Logic.eventClashes([...selected, e.id], events, sessions).find(p => p.some(s => s.eventId === e.id));
      const other = clash && eventById(clash.find(s => s.eventId !== e.id).eventId).title;
      const reason = full ? "Full" : why ? "Not eligible: " + why : clash ? "Time clash with " + other : "";
      const covered = Logic.passCovers(person.passType, passes, e, person.passDay);
      return `<div class="choice ${reason && !selected.has(e.id) ? "off" : ""}">
        <label><input type="checkbox" value="${esc(e.id)}" ${selected.has(e.id) ? "checked" : ""} ${reason && !selected.has(e.id) ? "disabled" : ""}>
          <span><b>${esc(e.title)}</b><small>${esc(when(e))} · ${esc(teamText(e))}</small>
          ${reason ? `<small class="reason">${esc(reason)}</small>` : ""}</span></label>
        <span class="price">${covered ? "In pass" : money(e.fee)}</span>
        ${full ? `<button type="button" class="btn small ghost" data-wait="${esc(e.id)}">Join waitlist</button>` : ""}
      </div>`;
    }).join("");
    $$("[data-wait]").forEach(b => b.onclick = () => joinWaitlist(b.dataset.wait));
  }

  function renderTeams() {
    const team = events.filter(e => selected.has(e.id) && e.teamSize.max > 1);
    $("#teams").innerHTML = team.map(e => {
      const t = teams[e.id] ||= { name: "", members: Array.from({ length: e.teamSize.min - 1 }, () => ({ name: "", roll: "", dept: "", year: "" })) };
      return `<fieldset data-team="${esc(e.id)}"><legend>Team for ${esc(e.title)} (${esc(teamText(e))}, you are member 1)</legend>
        <label>Team name<input data-k="teamName" value="${esc(t.name)}"></label>
        ${t.members.map((m, i) => `<div class="member" data-i="${i}">
          <label>Member ${i + 2} name<input data-k="name" value="${esc(m.name)}"></label>
          <label>Roll no.<input data-k="roll" value="${esc(m.roll)}"></label>
          <label>Dept<select data-k="dept"><option value="">-</option>${CFG.departments.map(d => `<option ${d === m.dept ? "selected" : ""}>${d}</option>`).join("")}</select></label>
          <label>Year<select data-k="year"><option value="">-</option>${[1, 2, 3, 4].map(y => `<option ${y === Number(m.year) ? "selected" : ""}>${y}</option>`).join("")}</select></label>
        </div>`).join("")}
        <div class="row">
          <button type="button" class="btn small ghost" data-member="1" ${t.members.length + 1 >= e.teamSize.max ? "disabled" : ""}>+ Add member</button>
          <button type="button" class="btn small ghost" data-member="-1" ${t.members.length + 1 <= e.teamSize.min ? "disabled" : ""}>− Remove member</button>
        </div></fieldset>`;
    }).join("");
    $$("[data-member]").forEach(b => b.onclick = () => {
      const t = teams[b.closest("[data-team]").dataset.team];
      if (b.dataset.member === "1") t.members.push({ name: "", roll: "", dept: "", year: "" }); else t.members.pop();
      renderTeams();
    });
  }

  function totals() {
    const p = read();
    return Logic.registrationTotal({ passType: p.passType, passDay: p.passDay, eventIds: p.events, events, passes, discounts: FEST_DATA.discounts, today: todayStr() });
  }
  function renderSummary() {
    const p = read(), t = totals();
    $("#summary").innerHTML = `<ul class="lines">
      <li><span>${esc(passes[p.passType].name)}</span><span>${rupees(t.base)}</span></li>
      ${events.filter(e => selected.has(e.id)).map(e => `<li><span>${esc(e.title)}</span><span>${Logic.passCovers(p.passType, passes, e, p.passDay) ? "In pass" : money(e.fee)}</span></li>`).join("")}
      ${t.discount ? `<li><span>Early-bird discount</span><span>−${rupees(t.discount)}</span></li>` : ""}
      <li class="total"><span>Total</span><span>${rupees(t.total)}</span></li></ul>`;
  }

  function joinWaitlist(eventId) {
    const p = read();
    if (!p.name || !p.roll || !/^\S+@\S+\.\S+$/.test(p.email)) return toast("Fill your name, roll number and email first, then join the waitlist.");
    const list = Store.get("fest:waitlist");
    if (list.some(w => w.eventId === eventId && w.roll === p.roll)) return toast("You are already on this waitlist.");
    list.push({ eventId, name: p.name, roll: p.roll, email: p.email, at: new Date().toISOString() });
    Store.set("fest:waitlist", list);
    toast("Added to the waitlist at position " + list.filter(w => w.eventId === eventId).length + ".");
  }

  form.addEventListener("change", ev => {
    const el = ev.target;
    if (el.closest("#choices")) {
      el.checked ? selected.add(el.value) : selected.delete(el.value);
      renderTeams(); renderChoices(); $(`#choices input[value="${el.value}"]`)?.focus();
    } else if (["dept", "year", "passType", "passDay"].includes(el.name)) {
      $("#passDayBox").hidden = form.passType.value !== "day";
      renderChoices();
    }
    renderSummary();
  });
  form.addEventListener("input", ev => {
    const el = ev.target, box = el.closest("[data-team]");
    if (!box) return;
    const t = teams[box.dataset.team];
    if (el.dataset.k === "teamName") t.name = el.value;
    else t.members[+el.closest("[data-i]").dataset.i][el.dataset.k] = el.dataset.k === "roll" ? el.value.trim().toUpperCase() : el.value;
  });

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const data = read();
    /* Re-read storage at the last moment: another tab may have taken the last seat. */
    const fresh = allRegs();
    const errors = Logic.validateRegistration(data, { events: allEvents(), sessions: allSessions(), registrations: fresh, passes, config: CFG, today: todayStr() });
    if (errors.length) {
      $("#errors").innerHTML = `<div class="alert"><b>Please fix:</b><ul>${errors.map(e => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
      renderChoices();
      $("#errors").scrollIntoView({ block: "nearest" });
      return;
    }
    const amounts = totals();
    const reg = { id: Logic.nextId(fresh, CFG.idPrefix), ...data,
      amounts, status: amounts.total > 0 && form.payment.value === "desk" ? "pending" : "confirmed",
      attended: [], registeredAt: new Date().toISOString() };
    if (reg.passType !== "day") reg.passDay = "";
    Store.set("fest:registrations", [...fresh, reg]);
    Store.set("fest:mine", [...Store.get("fest:mine"), reg.id]);
    Store.set("fest:waitlist", Store.get("fest:waitlist").filter(w => !(w.roll === reg.roll && reg.events.includes(w.eventId))));
    location.hash = "#/ticket/" + reg.id;
    toast("Registration successful: " + reg.id);
  });

  renderChoices(); renderTeams(); renderSummary();
};
