/* All localStorage access lives here. Every read is fresh, so two open tabs stay consistent. */
const Store = (() => {
  const memory = {};
  const read = (key, fallback) => {
    try { const v = localStorage.getItem(key); if (v !== null) return JSON.parse(v); } catch (e) { if (key in memory) return memory[key]; }
    return key in memory ? memory[key] : fallback;
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); delete memory[key]; }
    catch (e) { memory[key] = value; }
  };
  const copy = x => JSON.parse(JSON.stringify(x));
  const seed = {
    "fest:events": () => FEST_DATA.events,
    "fest:registrations": () => FEST_DATA.sampleRegistrations,
    "fest:schedule": () => FEST_DATA.sessions,
    "fest:admin": () => ({ password: FEST_DATA.config.adminPassword, cutoff: FEST_DATA.config.cancelCutoff }),
    "fest:mine": () => [], "fest:myschedule": () => [], "fest:waitlist": () => []
  };
  const get = k => read(k, copy(seed[k]()));
  Object.keys(seed).forEach(k => { if (read(k, null) === null) write(k, copy(seed[k]())); });
  return {
    get, set: write,
    reset() { Object.keys(seed).forEach(k => write(k, copy(seed[k]()))); }
  };
})();
