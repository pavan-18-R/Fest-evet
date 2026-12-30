/* Public pages. Each page is a function (app, param) that renders into <main>. */
const Pages = {};
let countdownTimer;

const eventCard = (e, regs) => `
  <article class="card event">
    <img src="${esc(banner(e))}" alt="">
    <div class="pad">
      <p class="tag">${esc(cap(e.category))} · ${esc(e.track)}</p>
      <h3><a href="#/event/${esc(e.id)}">${esc(e.title)}</a></h3>
      <p>${esc(when(e))}<br>${esc(e.venue)}</p>
      <p class="muted">${esc(eligibilityText(e))} · ${esc(teamText(e))}</p>
      <p class="row between"><strong>${money(e.fee)}</strong>${seatsBadge(e, regs)}</p>
    </div>
  </article>`;

Pages.home = app => {
  const events = allEvents(), regs = allRegs(), state = regState();
  const label = { open: "Registration open until " + niceDate(CFG.regCloses), closed: "Registration closed", upcoming: "Registration opens " + niceDate(CFG.regOpens) }[state];
  app.innerHTML = `
    <section class="hero">
      <div class="wrap">
        <p class="badge ${state === "open" ? "ok" : "warn"}">${label}</p>
        <h1>${esc(CFG.name)}</h1>
        <p class="lead">${esc(CFG.tagline)}<br>${esc(niceDate(CFG.dates[0]))} to ${esc(niceDate(CFG.dates.at(-1)))} · ${esc(CFG.college)}</p>
        <div class="countdown" id="countdown" aria-label="Time left until the fest"></div>
        <p class="row"><a class="btn" href="#/register">Register now</a> <a class="btn ghost" href="#/events">Browse events</a></p>
      </div>
    </section>
    <section class="wrap">
      <div class="stats">
        <div><b>${events.length}</b>events</div><div><b>${allSessions().length}</b>sessions</div>
        <div><b>${FEST_DATA.speakers.length}</b>speakers</div><div><b>${CFG.dates.length}</b>days</div>
      </div>
      <h2>Featured events</h2>
      <div class="grid">${events.filter(e => e.featured).map(e => eventCard(e, regs)).join("")}</div>
      <h2>Our sponsors</h2>
      <div class="strip">${FEST_DATA.sponsors.map(s => `<span>${esc(s.name)}</span>`).join("")}</div>
      <div class="cta"><h2>Seats are limited</h2><a class="btn" href="#/register">Get your pass</a></div>
    </section>`;
  const target = new Date(CFG.dates[0] + "T09:00:00");
  const tick = () => {
    const el = $("#countdown"); if (!el) return clearInterval(countdownTimer);
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    if (!s) { el.textContent = todayStr() > CFG.dates.at(-1) ? "The fest has ended. Thank you!" : "The fest is live now!"; return; }
    const parts = [["days", Math.floor(s / 86400)], ["hours", Math.floor(s / 3600) % 24], ["min", Math.floor(s / 60) % 60], ["sec", s % 60]];
    el.innerHTML = parts.map(([n, v]) => `<div><b>${String(v).padStart(2, "0")}</b><span>${n}</span></div>`).join("");
  };
  tick(); countdownTimer = setInterval(tick, 1000);
};

const eventFilters = { q: "", category: "", dept: "", fee: "", date: "", seats: false };
Pages.events = app => {
  const opts = (list, cur, label = x => x) => list.map(v => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(label(v))}</option>`).join("");
  const f = eventFilters;
  app.innerHTML = `<section class="wrap">
    <h1>Events</h1>
    <form class="filters" id="filters">
      <label>Search<input name="q" type="search" value="${esc(f.q)}" placeholder="Name, venue or track"></label>
      <label>Category<select name="category" id="cat"></select></label>
      <label>Department<select name="dept"><option value="">Any</option>${opts(CFG.departments, f.dept)}</select></label>
      <label>Fee<select name="fee"><option value="">Free and paid</option>${opts(["free", "paid"], f.fee, cap)}</select></label>
      <label>Date<select name="date"><option value="">All days</option>${opts(CFG.dates, f.date, niceDate)}</select></label>
      <label class="check"><input type="checkbox" name="seats" ${f.seats ? "checked" : ""}> Seats available</label>
    </form>
    <p id="count" role="status"></p>
    <div class="grid" id="list"></div>
  </section>`;
  const form = $("#filters");
  const update = () => {
    const regs = allRegs(), events = allEvents();
    Object.assign(f, { q: form.q.value, dept: form.dept.value, fee: form.fee.value, date: form.date.value, seats: form.seats.checked });
    const matches = (e, skipCategory) =>
      (e.title + e.venue + e.track).toLowerCase().includes(f.q.trim().toLowerCase()) &&
      (skipCategory || !f.category || e.category === f.category) &&
      (!f.dept || !e.eligibility.depts.length || e.eligibility.depts.includes(f.dept)) &&
      (!f.fee || (f.fee === "free") === (e.fee === 0)) &&
      (!f.date || e.date === f.date) &&
      (!f.seats || Logic.capacityLeft(e, regs) > 0);
    const pool = events.filter(e => matches(e, true));
    /* Live counts beside each category. */
    $("#cat").innerHTML = `<option value="">All (${pool.length})</option>` +
      opts(CFG.categories, f.category, c => `${cap(c)} (${pool.filter(e => e.category === c).length})`);
    const list = events.filter(e => matches(e));
    $("#count").textContent = `${list.length} of ${events.length} events`;
    $("#list").innerHTML = list.map(e => eventCard(e, regs)).join("") || "<p>No events match these filters.</p>";
  };
  form.addEventListener("input", e => { if (e.target.name === "category") f.category = e.target.value; update(); });
  form.addEventListener("submit", e => e.preventDefault());
  update();
};

Pages.event = (app, id) => {
  const e = eventById(id);
  if (!e) { app.innerHTML = `<section class="wrap"><h1>Event not found</h1><a href="#/events">Back to events</a></section>`; return; }
  const regs = allRegs(), full = Logic.capacityLeft(e, regs) === 0, open = regState() === "open";
  app.innerHTML = `<section class="wrap narrow">
    <p><a href="#/events">← All events</a></p>
    <img class="banner" src="${esc(banner(e))}" alt="">
    <h1>${esc(e.title)}</h1>
    <p>${seatsBadge(e, regs)} <span class="badge">${money(e.fee)}</span> ${e.premium ? '<span class="badge warn">Premium: free only with VIP</span>' : ""}</p>
    <dl class="facts">
      <dt>When</dt><dd>${esc(when(e))}</dd><dt>Venue</dt><dd>${esc(e.venue)}</dd>
      <dt>Category</dt><dd>${esc(cap(e.category))} (${esc(e.track)})</dd><dt>Capacity</dt><dd>${e.capacity} entries</dd>
      <dt>Eligibility</dt><dd>${esc(eligibilityText(e))}</dd><dt>Team</dt><dd>${esc(teamText(e))}</dd>
    </dl>
    <h2>Rules</h2><p>${esc(e.rules)}</p>
    <p>${!open ? "<strong>Registration is not open.</strong>" : full ? `<strong>This event is full.</strong> <a class="btn" href="#/register/${esc(e.id)}">Join the waitlist</a>` : `<a class="btn" href="#/register/${esc(e.id)}">Register</a>`}</p>
  </section>`;
};

let scheduleDay = CFG.dates[0], scheduleTrack = "", onlyMine = false;
Pages.schedule = app => {
  const sessions = allSessions(), mine = Store.get("fest:myschedule").filter(id => sessions.some(s => s.id === id));
  const tracks = [...new Set(sessions.map(s => s.track))].sort();
  const chosen = sessions.filter(s => mine.includes(s.id));
  const clashes = Logic.findClashes(chosen);
  const bad = new Set(clashes.flat().map(s => s.id));
  const list = sessions.filter(s => s.day === scheduleDay && (!scheduleTrack || s.track === scheduleTrack) && (!onlyMine || mine.includes(s.id)))
    .sort((a, b) => Logic.toMinutes(a.start) - Logic.toMinutes(b.start));
  const times = [...new Set(list.map(s => s.start))];
  app.innerHTML = `<section class="wrap">
    <h1>Schedule</h1>
    <div class="tabs" role="tablist">${CFG.dates.map((d, i) => `<button role="tab" aria-selected="${d === scheduleDay}" data-day="${d}">Day ${i + 1}<small>${esc(niceDate(d))}</small></button>`).join("")}</div>
    <div class="row">
      <label>Track <select id="track"><option value="">All tracks</option>${tracks.map(t => `<option ${t === scheduleTrack ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
      <label class="check"><input type="checkbox" id="mine" ${onlyMine ? "checked" : ""}> Only my schedule (${mine.length})</label>
    </div>
    ${clashes.length ? `<div class="alert" role="alert"><b>Clashes in my schedule</b><ul>${clashes.map(([a, b]) => `<li>${esc(a.title)} overlaps ${esc(b.title)}</li>`).join("")}</ul></div>` : ""}
    <div class="timeline">${times.map(t => `
      <div class="slot"><time>${esc(t)}</time><div class="slot-items">${list.filter(s => s.start === t).map(s => `
        <article class="card pad ${bad.has(s.id) ? "clash" : ""}">
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.start)} - ${esc(s.end.replace("+1", " (next day)"))} · ${esc(s.venue)}<br>
          <span class="tag">${esc(s.track)}</span> ${esc(speakerById(s.speakerId)?.name || "")}</p>
          <button class="btn small ${mine.includes(s.id) ? "ghost" : ""}" data-add="${esc(s.id)}">${mine.includes(s.id) ? "✓ Added (remove)" : "Add to my schedule"}</button>
        </article>`).join("")}</div></div>`).join("") || "<p>Nothing to show for this day.</p>"}
    </div></section>`;
  $$("[data-day]").forEach(b => b.onclick = () => { scheduleDay = b.dataset.day; Pages.schedule(app); });
  $("#track").onchange = e => { scheduleTrack = e.target.value; Pages.schedule(app); };
  $("#mine").onchange = e => { onlyMine = e.target.checked; Pages.schedule(app); };
  $$("[data-add]").forEach(b => b.onclick = () => {
    const id = b.dataset.add, next = mine.includes(id) ? mine.filter(x => x !== id) : [...mine, id];
    Store.set("fest:myschedule", next);
    Pages.schedule(app);
    $(`[data-add="${id}"]`)?.focus();
  });
};

Pages.speakers = app => {
  const sessions = allSessions();
  app.innerHTML = `<section class="wrap"><h1>Speakers and mentors</h1><div class="grid">${FEST_DATA.speakers.map(p => `
    <article class="card pad">
      <div class="avatar" aria-hidden="true">${esc(p.name.split(" ").slice(-2).map(w => w[0]).join(""))}</div>
      <h3>${esc(p.name)}</h3><p class="tag">${esc(p.role)}</p><p>${esc(p.bio)}</p>
      <ul>${sessions.filter(s => s.speakerId === p.id).map(s => `<li>${esc(s.title)} <span class="muted">(${esc(niceDate(s.day))}, ${esc(s.start)})</span></li>`).join("")}</ul>
    </article>`).join("")}</div></section>`;
};

Pages.gallery = app => {
  const items = FEST_DATA.gallery;
  app.innerHTML = `<section class="wrap"><h1>Gallery</h1><p class="muted">Click a picture. Use ← → to move and Esc to close.</p>
    <div class="grid thumbs">${items.map((t, i) => `<button data-i="${i}"><img src="${art(t + i)}" alt="${esc(t)}"><span>${esc(t)}</span></button>`).join("")}</div>
    <dialog id="lightbox" aria-label="Picture viewer"><img alt=""><p></p>
      <div class="row between"><button class="btn small" data-nav="-1">← Previous</button><button class="btn small ghost" data-close>Close</button><button class="btn small" data-nav="1">Next →</button></div>
    </dialog></section>`;
  const box = $("#lightbox");
  let cur = 0;
  const show = i => {
    cur = (i + items.length) % items.length;
    $("img", box).src = art(items[cur] + cur); $("img", box).alt = items[cur];
    $("p", box).textContent = `${items[cur]} (${cur + 1} of ${items.length})`;
  };
  $$("[data-i]").forEach(b => b.onclick = () => { show(+b.dataset.i); box.showModal(); });
  $$("[data-nav]", box).forEach(b => b.onclick = () => show(cur + +b.dataset.nav));
  $("[data-close]", box).onclick = () => box.close();
  box.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") show(cur + 1);
    if (e.key === "ArrowLeft") show(cur - 1);
  });
};

Pages.sponsors = app => {
  app.innerHTML = `<section class="wrap"><h1>Sponsors</h1>${["Title", "Gold", "Silver"].map(tier => `
    <h2>${tier} sponsors</h2><div class="grid">${FEST_DATA.sponsors.filter(s => s.tier === tier).map(s => `<div class="card pad sponsor ${tier.toLowerCase()}">${esc(s.name)}</div>`).join("")}</div>`).join("")}
    <p>Want to sponsor? Write to ${esc(CFG.email)}.</p></section>`;
};

Pages.contact = app => {
  app.innerHTML = `<section class="wrap narrow"><h1>Contact</h1>
    <dl class="facts"><dt>Venue</dt><dd>${esc(CFG.college)}, ${esc(CFG.city)}</dd><dt>Email</dt><dd><a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a></dd><dt>Phone</dt><dd>${esc(CFG.phone)}</dd></dl>
    <h2>Common questions</h2>
    <details><summary>Can I cancel?</summary><p>Yes, from My registrations, up to ${esc(niceDate(Store.get("fest:admin").cutoff))}.</p></details>
    <details><summary>What should I bring?</summary><p>Your college ID and your printed ticket (or show it on your phone).</p></details>
    <details><summary>How do I pay?</summary><p>Pay at the help desk (status stays Pending until paid) or use the simulated online payment. No real money is taken.</p></details>
  </section>`;
};
