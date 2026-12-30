/* Hash router: #/page/param. Works from a double-clicked file, no server needed. */
const PUBLIC_NAV = [["home", "Home"], ["events", "Events"], ["schedule", "Schedule"], ["speakers", "Speakers"], ["gallery", "Gallery"], ["sponsors", "Sponsors"], ["contact", "Contact"], ["my", "My registrations"]];

function chrome(page, param) {
  const admin = page === "admin";
  const links = admin ? (isAdmin() ? ADMIN_TABS.map(([k, t]) => ["admin/" + k, t]) : []).concat([["home", "← Public site"]]) : PUBLIC_NAV;
  const current = admin ? "admin/" + (param || "dashboard") : page;
  $("#header").className = admin ? "admin" : "";
  $("#header").innerHTML = `<div class="wrap bar-row">
    <a class="logo" href="#/${admin ? "admin" : "home"}">${esc(CFG.name)}${admin ? " · Admin" : ""}</a>
    <button id="menu" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav">${links.map(([h, t]) => `<a href="#/${h}" ${h === current ? 'aria-current="page"' : ""}>${t}</a>`).join("")}
      ${admin ? "" : '<a class="btn small" href="#/register">Register</a>'}</nav></div>`;
  $("#menu").onclick = e => e.target.setAttribute("aria-expanded", $("#nav").classList.toggle("open"));
  $("#footer").innerHTML = `<div class="wrap">© ${esc(CFG.name)}, ${esc(CFG.college)} · <a href="#/admin">Organiser login</a></div>`;
}

function route() {
  const [page = "home", param] = location.hash.replace(/^#\/?/, "").split("/");
  const name = Pages[page] ? page : "home";
  clearInterval(countdownTimer);
  document.body.classList.remove("print-badges");
  chrome(name, param);
  Pages[name]($("#app"), param);
  document.title = cap(name === "my" ? "my registrations" : name) + " · " + CFG.name;
}

$("#skip").onclick = e => { e.preventDefault(); $("#app").focus(); };
window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); });
/* Another tab changed the data: refresh views that show live numbers (not forms in use). */
window.addEventListener("storage", () => { if (/^#\/(events|my|admin\/dashboard)/.test(location.hash)) route(); });
route();
