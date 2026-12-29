/* A tiny fake of the room's world for together.js: just enough DOM and just
   enough Firebase to boot the block, tick a chip, reopen it, and choose the
   order in which the first snapshots arrive (a phone with the offline copy
   answers some paths before others, and that order is the whole story). */

export function makeDb({ auto = true } = {}) {
  const store = {};
  const listeners = [];

  function raw(path) {
    const parts = path.split('/').filter(Boolean);
    let n = store;
    for (const k of parts) { if (n == null) return null; n = n[k]; }
    return n === undefined ? null : n;
  }
  const get = (path) => JSON.parse(JSON.stringify(raw(path)));
  function setAt(path, val) {
    const parts = path.split('/').filter(Boolean);
    let n = store;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof n[parts[i]] !== 'object' || n[parts[i]] === null) n[parts[i]] = {};
      n = n[parts[i]];
    }
    if (val === null) delete n[parts[parts.length - 1]];
    else n[parts[parts.length - 1]] = JSON.parse(JSON.stringify(val));
  }
  function fire(path) {
    listeners
      .filter(l => l.path === path || l.path.startsWith(path + '/') || path.startsWith(l.path + '/'))
      .forEach(l => setTimeout(() => l.cb({ val: () => get(l.path) }), 0));
  }
  function ref(path) {
    return {
      path,
      child: (p) => ref(path + '/' + p),
      on(evt, cb) {
        listeners.push({ path, cb });
        if (auto) setTimeout(() => cb({ val: () => get(path) }), 1);
        return cb;
      },
      off() { },
      once() { return Promise.resolve({ val: () => get(path) }); },
      transaction(fn, onComplete) {
        const cur = get(path);
        const next = fn(cur);
        if (next === undefined) {
          setTimeout(() => onComplete && onComplete(null, false, { val: () => get(path) }), 0);
          return Promise.resolve({ committed: false, snapshot: { val: () => get(path) } });
        }
        setAt(path, next);
        fire(path);
        setTimeout(() => onComplete && onComplete(null, true, { val: () => get(path) }), 0);
        return Promise.resolve({ committed: true, snapshot: { val: () => get(path) } });
      },
      set(v) { setAt(path, v); fire(path); return Promise.resolve(); },
      update(v) { Object.keys(v).forEach(k => setAt(path + '/' + k, v[k])); fire(path); return Promise.resolve(); },
      remove() { setAt(path, null); fire(path); return Promise.resolve(); }
    };
  }
  return {
    store, ref, database: () => ({ ref }),
    /* deliver one path's first snapshot now, by hand */
    deliver(path) { listeners.filter(l => l.path === path).forEach(l => l.cb({ val: () => get(l.path) })); }
  };
}

/* a DOM stub: elements keep children and text so a row can be read back */
export function makeDom() {
  const byId = {};
  function mk(tag) {
    return {
      tagName: tag.toUpperCase(), children: [], _text: '', className: '', id: '', style: {},
      attrs: {}, listeners: {}, value: '', type: '', placeholder: '', maxLength: 0, disabled: false, title: '',
      set textContent(v) { this._text = String(v); this.children = []; },
      get textContent() { return this._text + this.children.map(c => c.textContent).join(''); },
      setAttribute(k, v) { this.attrs[k] = v; },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
      addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
      click() { (this.listeners.click || []).forEach(f => f({})); },
      querySelector() { return null; },
      scrollIntoView() { }
    };
  }
  const doc = {
    readyState: 'complete',
    createElement: mk,
    getElementById: (id) => byId[id] || null,
    addEventListener() { },
    querySelector() { return null; }
  };
  byId['tg-root'] = mk('div');
  return { doc, byId, mk };
}

/* the five rows as text: "slot :: question [chips]" */
export function rowsText(mount) {
  const rows = [];
  (function walk(n) {
    if (n.className === 'tg-row') rows.push(n);
    (n.children || []).forEach(walk);
  })(mount);
  return rows.map(r => {
    const textWrap = r.children[0].children[0];
    const b = textWrap.children[0] || {};
    const em = textWrap.children[1] || {};
    const chips = (r.children[0].children[1] || { children: [] }).children.map(c => c.textContent).join(',');
    return (b.textContent || '') + ' :: ' + (em.textContent || '') + ' [' + chips + ']';
  });
}

export function questions(mount) {
  return rowsText(mount).map(r => r.split(' :: ')[1].replace(/ \[.*$/, ''));
}
