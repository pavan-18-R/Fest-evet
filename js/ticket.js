/* Ticket, barcode, QR-style block, certificate and "My registrations". */
const CODE39 = { "0":"nnnwwnwnn","1":"wnnwnnnnw","2":"nnwwnnnnw","3":"wnwwnnnnn","4":"nnnwwnnnw","5":"wnnwwnnnn","6":"nnwwwnnnn","7":"nnnwnnwnw","8":"wnnwnnwnn","9":"nnwwnnwnn",
  E:"wnnnwwnnn", F:"nnwnwwnnn", S:"nnwnnnwwn", T:"nnnnwnwwn", "-":"nwnnnnwnw", "*":"nwnnwnwnn" };

/* A real Code 39 barcode: a USB barcode scanner reads it as the registration ID. */
function drawBarcode(canvas, text) {
  const chars = ("*" + text + "*").split("");
  if (chars.some(c => !CODE39[c])) return; /* custom ID prefixes may use letters not in the table */
  const narrow = 2, wide = 5, height = 70;
  const widthOf = c => [...CODE39[c]].reduce((s, k) => s + (k === "w" ? wide : narrow), narrow);
  canvas.width = chars.reduce((s, c) => s + widthOf(c), 20); canvas.height = height + 20;
  const g = canvas.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = "#000";
  let x = 10;
  chars.forEach(c => {
    [...CODE39[c]].forEach((k, i) => { const w = k === "w" ? wide : narrow; if (i % 2 === 0) g.fillRect(x, 0, w, height); x += w; });
    x += narrow;
  });
  g.font = "14px monospace"; g.textAlign = "center"; g.fillText(text, canvas.width / 2, height + 15);
}

/* Decorative QR-style pattern derived from the ID (not a scannable QR code). */
function drawQrStyle(canvas, text) {
  const n = 25, cell = 5; canvas.width = canvas.height = (n + 2) * cell;
  const g = canvas.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = "#000";
  let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const finder = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    if (!finder(x, y) && h >>> 31) g.fillRect((x + 1) * cell, (y + 1) * cell, cell, cell);
  }
  [[0, 0], [n - 7, 0], [0, n - 7]].forEach(([x, y]) => {
    g.fillRect((x + 1) * cell, (y + 1) * cell, 7 * cell, 7 * cell);
    g.fillStyle = "#fff"; g.fillRect((x + 2) * cell, (y + 2) * cell, 5 * cell, 5 * cell);
    g.fillStyle = "#000"; g.fillRect((x + 3) * cell, (y + 3) * cell, 3 * cell, 3 * cell);
  });
}

function certificate(reg, event) {
  const c = document.createElement("canvas"); c.width = 1400; c.height = 990;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 1400, 990);
  g.strokeStyle = "#3730a3"; g.lineWidth = 14; g.strokeRect(40, 40, 1320, 910);
  g.textAlign = "center"; g.fillStyle = "#111";
  const line = (text, y, font) => { g.font = font; g.fillText(text, 700, y, 1200); };
  line("CERTIFICATE OF PARTICIPATION", 220, "bold 56px Georgia");
  line("This is to certify that", 350, "30px Georgia");
  line(reg.name, 460, "bold 72px Georgia");
  line(`of ${reg.dept}, year ${reg.year} (${reg.roll})`, 530, "30px Georgia");
  line(`took part in ${event.title} at ${CFG.name}`, 620, "34px Georgia");
  line(`held on ${niceDate(event.date)} at ${CFG.college}.`, 675, "30px Georgia");
  line("Coordinator", 860, "26px Georgia");
  c.toBlob(b => download(`certificate-${reg.id}-${event.id}.png`, b, "image/png"));
}

const ticketHtml = reg => {
  const events = allEvents().filter(e => reg.events.includes(e.id));
  return `<article class="ticket ${reg.status}">
    <header><div><h2>${esc(CFG.name)}</h2><p>${esc(CFG.college)}</p></div><span class="stamp">${esc(reg.status.toUpperCase())}</span></header>
    <div class="ticket-body"><div>
      <p class="regid">${esc(reg.id)}</p>
      <p><b>${esc(reg.name)}</b><br>${esc(reg.roll)} · ${esc(reg.dept)} · Year ${esc(reg.year)}</p>
      <p>${esc(FEST_DATA.passes[reg.passType].name)}${reg.passDay ? " (" + esc(niceDate(reg.passDay)) + ")" : ""} · Total ${rupees(reg.amounts.total)}</p>
      <ul>${events.map(e => `<li><b>${esc(e.title)}</b>: ${esc(when(e))}, ${esc(e.venue)}${reg.teams[e.id] ? `<br>Team ${esc(reg.teams[e.id].name)}: ${esc(reg.teams[e.id].members.map(m => m.name).join(", "))}` : ""}</li>`).join("")}</ul>
    </div><div class="codes"><canvas class="qr" role="img" aria-label="QR-style block"></canvas></div></div>
    <canvas class="bar" role="img" aria-label="Barcode of ${esc(reg.id)}"></canvas>
  </article>`;
};
const drawCodes = (el, id) => { drawQrStyle($(".qr", el), id); drawBarcode($(".bar", el), id); };

Pages.ticket = (app, id) => {
  const reg = allRegs().find(r => r.id === id);
  /* Only tickets made in this browser (or any ticket for a logged-in admin) can be opened. */
  if (!reg || !(Store.get("fest:mine").includes(id) || isAdmin())) {
    app.innerHTML = `<section class="wrap"><h1>Ticket not found</h1><a href="#/my">My registrations</a></section>`; return;
  }
  app.innerHTML = `<section class="wrap narrow">
    <div class="row noprint"><button class="btn" id="print">Print ticket</button><a class="btn ghost" href="#/my">My registrations</a>
      <a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`I registered for ${CFG.name}! My ID is ${reg.id}.`)}">Share on WhatsApp</a></div>
    ${reg.status === "pending" ? '<p class="alert noprint">Payment pending: pay at the help desk to confirm.</p>' : ""}
    ${ticketHtml(reg)}</section>`;
  drawCodes($(".ticket"), reg.id);
  $("#print").onclick = () => window.print();
};

Pages.my = app => {
  const mine = Store.get("fest:mine"), cutoff = Store.get("fest:admin").cutoff;
  const list = allRegs().filter(r => mine.includes(r.id)).reverse(), events = allEvents();
  const allowed = Logic.canCancel(todayStr(), cutoff);
  app.innerHTML = `<section class="wrap narrow"><h1>My registrations</h1>
    <p class="muted">Cancellation is allowed up to ${esc(niceDate(cutoff))}. This list shows registrations made in this browser.</p>
    ${list.map(r => `<article class="card pad">
      <p class="row between"><b>${esc(r.id)}</b><span class="badge ${r.status === "confirmed" ? "ok" : r.status === "pending" ? "warn" : "bad"}">${esc(r.status)}</span></p>
      <p>${esc(r.name)} · ${esc(events.filter(e => r.events.includes(e.id)).map(e => e.title).join(", "))}<br>Total ${rupees(r.amounts.total)}</p>
      <div class="row"><a class="btn small" href="#/ticket/${esc(r.id)}">View ticket</a>
        ${r.status !== "cancelled" && allowed && !r.attended.length ? `<button class="btn small danger" data-cancel="${esc(r.id)}">Cancel</button>` : ""}
        ${events.filter(e => r.attended.includes(e.id)).map(e => `<button class="btn small ghost" data-cert="${esc(r.id)}|${esc(e.id)}">Certificate: ${esc(e.title)}</button>`).join("")}
      </div></article>`).join("") || `<p>No registrations yet. <a href="#/register">Register now</a>.</p>`}
  </section>`;
  $$("[data-cancel]").forEach(b => b.onclick = () => {
    if (!confirm("Cancel registration " + b.dataset.cancel + "? Your seats will be released.")) return;
    if (!Logic.canCancel(todayStr(), Store.get("fest:admin").cutoff)) return toast("The cancellation cutoff has passed.");
    const regs = allRegs();
    regs.find(r => r.id === b.dataset.cancel).status = "cancelled";
    Store.set("fest:registrations", regs);
    Pages.my(app); toast("Registration cancelled. Seats released.");
  });
  $$("[data-cert]").forEach(b => b.onclick = () => {
    const [rid, eid] = b.dataset.cert.split("|");
    certificate(allRegs().find(r => r.id === rid), eventById(eid));
  });
};
