/* Shared helpers. */
const CFG = FEST_DATA.config;
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
/* Escape everything that goes into innerHTML (prevents script injection through forms). */
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = p => p ? "₹" + (p / 100).toLocaleString("en-IN") : "Free";
const rupees = p => "₹" + (p / 100).toLocaleString("en-IN");
const todayStr = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const niceDate = s => new Date(s + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const when = x => niceDate(x.date || x.day) + ", " + x.start + " - " + x.end.replace("+1", " (next day)");
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const allEvents = () => Store.get("fest:events");
const allSessions = () => Store.get("fest:schedule");
const allRegs = () => Store.get("fest:registrations");
const eventById = id => allEvents().find(e => e.id === id);
const speakerById = id => FEST_DATA.speakers.find(s => s.id === id);
const regState = () => Logic.registrationState(todayStr(), CFG);

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 3500);
}

/* Offline artwork: banners are drawn as SVG, so no image files are needed. */
const HUES = { technical: 222, cultural: 330, sports: 145, workshop: 32, general: 260 };
function art(seedText, category = "general") {
  let h = 0; for (const c of seedText) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const hue = HUES[category] ?? h % 360;
  let shapes = "";
  for (let i = 0; i < 7; i++) {
    h = (h * 1103515245 + 12345) >>> 0;
    shapes += `<circle cx="${h % 600}" cy="${(h >>> 8) % 300}" r="${30 + (h >>> 16) % 90}" fill="hsl(${(hue + i * 14) % 360} 80% ${45 + i * 5}%)" opacity=".45"/>`;
  }
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300"><rect width="600" height="300" fill="hsl(${hue} 55% 22%)"/>${shapes}</svg>`);
}
const banner = e => e.banner || art(e.title, e.category);

function seatsBadge(e, regs) {
  const left = Logic.capacityLeft(e, regs);
  return `<span class="badge ${left === 0 ? "bad" : left <= 5 ? "warn" : "ok"}">${left === 0 ? "Full" : left + " seats left"}</span>`;
}
function eligibilityText(e) {
  const { years, depts } = e.eligibility;
  return (years.length ? "Year " + years.join("/") : "All years") + " · " + (depts.length ? depts.join(", ") : "All departments");
}
const teamText = e => e.teamSize.max === 1 ? "Individual" : e.teamSize.min === e.teamSize.max ? "Team of " + e.teamSize.min : `Team of ${e.teamSize.min}-${e.teamSize.max}`;

function download(filename, content, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
