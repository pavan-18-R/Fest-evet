/* Organiser area. The login is a SIMULATION: anyone can read the password in the source. */
const isAdmin = () => { try { return sessionStorage.getItem("fest:isAdmin") === "1"; } catch (e) { return !!window.adminFlag; } };
const setAdmin = on => { window.adminFlag = on; try { sessionStorage.setItem("fest:isAdmin", on ? "1" : "0"); } catch (e) {} };

const ADMIN_TABS = [["dashboard", "Dashboard"], ["participants", "Participants"], ["attendance", "Attendance"], ["events", "Events"], ["settings", "Settings"]];

Pages.admin = (app, tab = "dashboard") => {
  if (!isAdmin()) {
    app.innerHTML = `<section class="wrap narrow"><h1>Organiser login</h1>
      <p class="muted">Demo only (not real security). Password: <code>fest2026</code></p>
      <form id="login"><label>Password<input type="password" name="pw" autocomplete="current-password" required></label><button class="btn">Log in</button><p id="err" role="alert"></p></form></section>`;
    $("#login").onsubmit = e => {
      e.preventDefault();
      if (e.target.pw.value === Store.get("fest:admin").password) { setAdmin(true); route(); }
      else $("#err").textContent = "Wrong password.";
    };
    return;
  }
  if (!Admin[tab]) tab = "dashboard";
  app.innerHTML = `<section class="wrap"><h1 class="noprint">Admin: ${esc(ADMIN_TABS.find(t => t[0] === tab)[1])}</h1><div id="panel"></div></section>`;
  Admin[tab]($("#panel"));
};

const Admin = {};

const barChart = (title, rows, fmt, max = Math.max(1, ...rows.map(r => r[1]))) => `
  <div class="card pad"><h2>${title}</h2><ul class="chart">${rows.map(([label, v, note]) =>
    `<li><span>${esc(label)}</span><span class="track"><span style="width:${Math.min(100, v / max * 100)}%"></span></span><b>${note ?? fmt(v)}</b></li>`).join("")}</ul></div>`;

Admin.dashboard = panel => {
  const events = allEvents(), regs = allRegs();
  const confirmed = regs.filter(r => r.status === "confirmed"), pending = regs.filter(r => r.status === "pending");
  const sum = list => list.reduce((s, r) => s + r.amounts.total, 0);
  const taken = events.map(e => Logic.seatsTaken(e.id, regs));
  const capacity = events.reduce((s, e) => s + e.capacity, 0);
  /* Event revenue counts fees actually charged; pass prices are shown separately. */
  const byEvent = events.map(e => [e.title, confirmed.filter(r => r.events.includes(e.id) && !Logic.passCovers(r.passType, FEST_DATA.passes, e, r.passDay)).length * e.fee]);
  const passRevenue = confirmed.reduce((s, r) => s + Math.max(0, r.amounts.base - r.amounts.discount), 0);
  const wait = Store.get("fest:waitlist");
  panel.innerHTML = `
    <div class="stats">
      <div><b>${confirmed.length}</b>confirmed</div><div><b>${pending.length}</b>pending</div>
      <div><b>${regs.length - confirmed.length - pending.length}</b>cancelled</div>
      <div><b>${rupees(sum(confirmed))}</b>revenue collected</div><div><b>${rupees(sum(pending))}</b>awaiting payment</div>
      <div><b>${capacity ? Math.round(taken.reduce((a, b) => a + b, 0) / capacity * 100) : 0}%</b>capacity used</div>
    </div>
    <div class="charts">
      ${barChart("Registrations per event", events.map((e, i) => [e.title, taken[i]]), v => v)}
      ${barChart("Capacity utilisation", events.map((e, i) => [e.title, taken[i] / e.capacity * 100, `${taken[i]}/${e.capacity}`]), v => v, 100)}
      ${barChart("Revenue (confirmed)", [["Passes", passRevenue], ...byEvent], rupees)}
      <div class="card pad"><h2>Waitlist (${wait.length})</h2><ul>${wait.map(w => `<li>${esc(events.find(e => e.id === w.eventId)?.title)}: ${esc(w.name)} (${esc(w.roll)}, ${esc(w.email)})</li>`).join("") || "<li>Empty</li>"}</ul></div>
    </div>`;
};

const participantFilter = { q: "", event: "", status: "" };
Admin.participants = panel => {
  const events = allEvents(), f = participantFilter;
  const titles = r => r.events.map(id => events.find(e => e.id === id)?.title || id).join("; ");
  panel.innerHTML = `
    <form class="filters" id="pf">
      <label>Search<input type="search" name="q" value="${esc(f.q)}" placeholder="ID, name, roll, email, phone"></label>
      <label>Event<select name="event"><option value="">All events</option>${events.map(e => `<option value="${esc(e.id)}" ${f.event === e.id ? "selected" : ""}>${esc(e.title)}</option>`).join("")}</select></label>
      <label>Status<select name="status"><option value="">All</option>${["confirmed", "pending", "cancelled"].map(s => `<option ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
    </form>
    <div class="row"><span id="pc" role="status"></span><button class="btn small" id="csv">Export CSV</button><button class="btn small ghost" id="badges">Print badges</button></div>
    <div class="scroll"><table><thead><tr><th>ID</th><th>Name</th><th>Roll</th><th>Contact</th><th>Events</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody></tbody></table></div>
    <div id="badgeSheet"></div>`;
  let shown = [];
  const form = $("#pf");
  const draw = () => {
    Object.assign(f, { q: form.q.value, event: form.event.value, status: form.status.value });
    shown = allRegs().filter(r => [r.id, r.name, r.roll, r.email, r.phone].join(" ").toLowerCase().includes(f.q.trim().toLowerCase()) &&
      (!f.event || r.events.includes(f.event)) && (!f.status || r.status === f.status));
    $("#pc").textContent = shown.length + " participants";
    $("tbody", panel).innerHTML = shown.map(r => `<tr><td>${esc(r.id)}</td><td>${esc(r.name)}<br><small>${esc(r.dept)} Y${esc(r.year)}</small></td><td>${esc(r.roll)}</td>
      <td>${esc(r.email)}<br>${esc(r.phone)}</td><td>${esc(titles(r))}</td><td>${rupees(r.amounts.total)}</td><td>${esc(r.status)}</td>
      <td><a href="#/ticket/${esc(r.id)}">Ticket</a>${r.status === "pending" ? ` <button class="btn small" data-confirm="${esc(r.id)}">Mark paid</button>` : ""}</td></tr>`).join("");
    $$("[data-confirm]", panel).forEach(b => b.onclick = () => {
      const regs = allRegs(); regs.find(r => r.id === b.dataset.confirm).status = "confirmed";
      Store.set("fest:registrations", regs); draw(); toast("Payment confirmed.");
    });
  };
  form.oninput = draw;
  form.onsubmit = e => e.preventDefault();
  $("#csv").onclick = () => {
    const head = ["ID", "Name", "Roll", "Email", "Phone", "Department", "Year", "Pass", "Events", "Teams", "Total (Rs)", "Status", "Attended", "Registered at"];
    const rows = shown.map(r => [r.id, r.name, r.roll, r.email, r.phone, r.dept, r.year, FEST_DATA.passes[r.passType].name, titles(r),
      Object.values(r.teams).map(t => t.name + ": " + t.members.map(m => m.name + " (" + m.roll + ")").join(", ")).join("; "),
      r.amounts.total / 100, r.status, r.attended.join(" "), r.registeredAt]);
    download("participants.csv", "\ufeff" + [head, ...rows].map(row => row.map(Logic.csvCell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  };
  $("#badges").onclick = () => {
    $("#badgeSheet").innerHTML = `<div class="badges">${shown.filter(r => r.status === "confirmed").map(r => `<div class="idbadge"><p>${esc(CFG.name)}</p><h2>${esc(r.name)}</h2><p>${esc(r.dept)} · Year ${esc(r.year)}<br>${esc(FEST_DATA.passes[r.passType].name)}</p><canvas data-id="${esc(r.id)}"></canvas></div>`).join("")}</div>`;
    $$("#badgeSheet canvas").forEach(c => drawBarcode(c, c.dataset.id));
    document.body.classList.add("print-badges");
    window.print();
    document.body.classList.remove("print-badges");
  };
  draw();
};

let gateEvent = "";
Admin.attendance = panel => {
  const events = allEvents();
  if (!events.some(e => e.id === gateEvent)) gateEvent = events[0]?.id || "";
  panel.innerHTML = `
    <form id="scan" class="filters">
      <label>Event at this gate<select name="event">${events.map(e => `<option value="${esc(e.id)}" ${e.id === gateEvent ? "selected" : ""}>${esc(e.title)}</option>`).join("")}</select></label>
      <label>Scan or type registration ID<input name="rid" placeholder="${esc(CFG.idPrefix)}-00001" autocomplete="off" required></label>
      <button class="btn">Mark present</button>
    </form>
    <p id="result" role="alert"></p>
    <div class="card pad"><h2>Attendance per event</h2><table><thead><tr><th>Event</th><th>Present</th><th>Confirmed</th></tr></thead><tbody id="counts"></tbody></table></div>`;
  const form = $("#scan");
  const counts = () => {
    const regs = allRegs();
    $("#counts").innerHTML = events.map(e => `<tr><td>${esc(e.title)}</td><td>${regs.filter(r => r.attended.includes(e.id)).length}</td><td>${regs.filter(r => r.status === "confirmed" && r.events.includes(e.id)).length}</td></tr>`).join("");
  };
  form.event.onchange = () => { gateEvent = form.event.value; form.rid.focus(); };
  /* A USB barcode scanner types the ID and presses Enter, which submits this form. */
  form.onsubmit = ev => {
    ev.preventDefault();
    const regs = allRegs(), res = Logic.markAttendance(regs, form.rid.value, gateEvent);
    const out = $("#result");
    if (res.error) { out.className = "alert"; out.textContent = res.error; }
    else { Store.set("fest:registrations", regs); out.className = "success"; out.textContent = `Welcome, ${res.registration.name} (${res.registration.id}).`; counts(); }
    form.rid.value = ""; form.rid.focus();
  };
  counts(); form.rid.focus();
};

Admin.events = panel => {
  const events = allEvents(), regs = allRegs();
  panel.innerHTML = `
    <button class="btn small" id="add">+ New event</button>
    <div id="editor"></div>
    <div class="scroll"><table><thead><tr><th>Title</th><th>When</th><th>Venue</th><th>Booked</th><th>Fee</th><th>Actions</th></tr></thead><tbody>
    ${events.map(e => `<tr><td>${esc(e.title)}</td><td>${esc(when(e))}</td><td>${esc(e.venue)}</td><td>${Logic.seatsTaken(e.id, regs)}/${e.capacity}</td><td>${money(e.fee)}</td>
      <td><button class="btn small ghost" data-edit="${esc(e.id)}">Edit</button> <button class="btn small danger" data-del="${esc(e.id)}">Delete</button></td></tr>`).join("")}
    </tbody></table></div>`;
  const edit = id => {
    const e = events.find(x => x.id === id) || { title: "", category: "technical", track: "general", venue: "", date: CFG.dates[0], start: "10:00", end: "11:00", capacity: 30, fee: 0, teamSize: { min: 1, max: 1 }, eligibility: { years: [], depts: [] }, rules: "", banner: "", premium: false, featured: false };
    const input = (label, name, value, type = "text", extra = "") => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
    const choose = (label, name, list, cur) => `<label>${label}<select name="${name}">${list.map(v => `<option ${v === cur ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`;
    $("#editor").innerHTML = `<form id="ef" class="card pad"><h2>${id ? "Edit" : "New"} event</h2><div class="two">
      ${input("Title", "title", e.title, "text", "required")}${choose("Category", "category", CFG.categories, e.category)}
      ${input("Track", "track", e.track, "text", "required")}${input("Venue", "venue", e.venue, "text", "required")}
      ${choose("Date", "date", CFG.dates, e.date)}${input("Start (HH:MM)", "start", e.start, "text", 'required pattern="([01][0-9]|2[0-3]):[0-5][0-9]"')}
      ${input("End (HH:MM, add +1 for next day)", "end", e.end, "text", 'required pattern="([01][0-9]|2[0-3]):[0-5][0-9](\\+1)?"')}
      ${input("Capacity", "capacity", e.capacity, "number", 'min="1" required')}${input("Fee (Rs)", "fee", e.fee / 100, "number", 'min="0" required')}
      ${input("Min team size", "min", e.teamSize.min, "number", 'min="1" required')}${input("Max team size", "max", e.teamSize.max, "number", 'min="1" required')}
      ${input("Years (e.g. 2,3; empty = all)", "years", e.eligibility.years.join(","))}${input("Departments (e.g. CSE,IT; empty = all)", "depts", e.eligibility.depts.join(","))}
      </div><label>Rules<textarea name="rules" rows="3">${esc(e.rules)}</textarea></label>
      <label>Banner image (optional, under 300 KB)<input type="file" name="file" accept="image/*"></label>
      <label class="check"><input type="checkbox" name="premium" ${e.premium ? "checked" : ""}> Premium event</label>
      <label class="check"><input type="checkbox" name="featured" ${e.featured ? "checked" : ""}> Show on home page</label>
      <div class="row"><button class="btn">Save</button><button type="button" class="btn ghost" id="close">Cancel</button></div><p id="eerr" role="alert"></p></form>`;
    const form = $("#ef");
    $("#close").onclick = () => $("#editor").innerHTML = "";
    form.onsubmit = async ev => {
      ev.preventDefault();
      const v = n => form.elements[n].value.trim(), list = s => s.split(",").map(x => x.trim()).filter(Boolean);
      const min = +v("min"), max = +v("max"), years = list(v("years")).map(Number), depts = list(v("depts")).map(x => x.toUpperCase());
      const fail = m => $("#eerr").textContent = m;
      if (!v("title") || !v("venue")) return fail("Title and venue are required.");
      if (max < min) return fail("Max team size cannot be less than min.");
      if (Logic.toMinutes(v("end")) <= Logic.toMinutes(v("start"))) return fail("End must be after start.");
      if (years.some(y => ![1, 2, 3, 4].includes(y))) return fail("Years must be 1 to 4.");
      if (depts.some(d => !CFG.departments.includes(d))) return fail("Unknown department. Use: " + CFG.departments.join(", "));
      const file = form.file.files[0];
      if (file && file.size > 300 * 1024) return fail("Image must be under 300 KB.");
      const image = file ? await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); }) : e.banner;
      const newId = id || "E" + (Math.max(0, ...events.map(x => +x.id.slice(1)), ...allRegs().flatMap(r => r.events.map(x => +x.slice(1)))) + 1);
      const saved = { id: newId, title: v("title"), category: v("category"), track: v("track"), venue: v("venue"), date: v("date"), start: v("start"), end: v("end"),
        capacity: +v("capacity"), fee: Math.round(+v("fee") * 100), teamSize: { min, max }, eligibility: { years, depts }, rules: v("rules"), banner: image,
        premium: form.premium.checked, featured: form.featured.checked };
      Store.set("fest:events", id ? events.map(x => x.id === id ? saved : x) : [...events, saved]);
      /* Keep the timetable in step, so clash checks use the new time. */
      const timeChanged = !id || ["date", "start", "end"].some(k => saved[k] !== e[k]);
      let sessions = allSessions();
      if (timeChanged) {
        const speakerId = sessions.find(s => s.eventId === newId)?.speakerId || "";
        sessions = [...sessions.filter(s => s.eventId !== newId), { id: "S" + Date.now(), eventId: newId, title: saved.title, speakerId, day: saved.date, start: saved.start, end: saved.end, venue: saved.venue, track: saved.track }];
      } else sessions.forEach(s => { if (s.eventId === newId) Object.assign(s, { venue: saved.venue, track: saved.track }); });
      Store.set("fest:schedule", sessions);
      Admin.events(panel); toast("Event saved.");
    };
    form.title.focus();
  };
  $("#add").onclick = () => edit("");
  $$("[data-edit]", panel).forEach(b => b.onclick = () => edit(b.dataset.edit));
  $$("[data-del]", panel).forEach(b => b.onclick = () => {
    const id = b.dataset.del;
    if (Logic.seatsTaken(id, allRegs())) return toast("This event has active registrations and cannot be deleted.");
    if (!confirm("Delete this event and its sessions?")) return;
    Store.set("fest:events", events.filter(e => e.id !== id));
    Store.set("fest:schedule", allSessions().filter(s => s.eventId !== id));
    Admin.events(panel);
  });
};

Admin.settings = panel => {
  const a = Store.get("fest:admin");
  panel.innerHTML = `
    <form id="sf" class="card pad narrow"><label>Cancellation cutoff<input type="date" name="cutoff" value="${esc(a.cutoff)}" required></label><button class="btn">Save</button></form>
    <p><button class="btn danger" id="reset">Reset demo data</button> <button class="btn ghost" id="logout">Log out</button></p>`;
  $("#sf").onsubmit = e => { e.preventDefault(); Store.set("fest:admin", { ...a, cutoff: e.target.cutoff.value }); toast("Saved."); };
  $("#reset").onclick = () => { if (confirm("Delete all changes and restore the sample data?")) { Store.reset(); toast("Demo data restored."); } };
  $("#logout").onclick = () => { setAdmin(false); location.hash = "#/home"; };
};
