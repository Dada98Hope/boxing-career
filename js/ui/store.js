/* Saving, in the browser's own database: a whole world is too big for localStorage. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  let db = null;
  const open = () => db || (db = new Promise((ok, no) => { const q = root.indexedDB.open('boxing-career', 1); q.onupgradeneeded = () => q.result.createObjectStore('saves'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
  const run = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('saves', mode), q = fn(t.objectStore('saves')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
  let timer = 0;
  const Store = {
    failed: false,
    load: (k) => run('readonly', (s) => s.get(k)),
    save: (k, v) => run('readwrite', (s) => s.put(v, k)),
    remove: (k) => { clearTimeout(timer); return run('readwrite', (s) => s.delete(k)); },
    /* Save soon, but not after every click. */
    soon(career, ms = 900) { clearTimeout(timer); timer = setTimeout(() => Store.now(career), ms); },
    async now(career) {
      clearTimeout(timer); if (career.brief) { try { await Store.save(career.slot, career.pack()); await Store.save(`${career.slot}Card`, career.brief()); Store.failed = false; } catch (e) { Store.failed = true; console.warn('Could not save', e); } return; }
      const r = career.rec, last = r.pro ? `${r.W}-${r.L}-${r.D}` : `${r.aW}-${r.aL} amateur`;
      try { await Store.save('career', career.pack()); await Store.save('card', { name: career.f.name, look: career.f.look, year: career.world.year, age: Math.floor(career.age), record: last, div: BX.WEIGHTS[r.div].name, over: !!career.over }); Store.failed = false; }
      catch (e) { Store.failed = true; console.warn('Could not save', e); }
    },
  };
  BX.Store = Store;
})(globalThis);
