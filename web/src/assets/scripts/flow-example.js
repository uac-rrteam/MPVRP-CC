// Interactive MPVRP-CC example: two vehicles, two products, two depots, four stations.
// "Watch" replays a schedule on a shared clock. "Build" lets the reader plan the routes by clicking,
// with the same rules as the benchmark's solution checker, then replay them.
(() => {
  const figure = document.getElementById('flow-example');
  if (!figure) return;

  const SVG = 'http://www.w3.org/2000/svg';
  const PRODUCTS = ['P1', 'P2'];
  const SERVICE = 3; // time spent at a depot or station
  const RATE = 9; // time units per second at 1x
  const EPS = 1e-6;

  const nodes = {
    G1: { x: 70, y: 215, kind: 'garage' },
    D1: { x: 215, y: 100, kind: 'depot', stock: { P1: 20 } },
    c1: { x: 390, y: 55, kind: 'station', demand: { P1: 10 } },
    c2: { x: 610, y: 80, kind: 'station', demand: { P1: 20 } },
    D2: { x: 470, y: 215, kind: 'depot', stock: { P1: 15, P2: 30 } },
    G2: { x: 735, y: 215, kind: 'garage' },
    c3: { x: 300, y: 335, kind: 'station', demand: { P2: 15 } },
    c4: { x: 655, y: 340, kind: 'station', demand: { P2: 10 } },
  };
  const kindName = { garage: 'Garage', depot: 'Depot', station: 'Station' };

  const vehicles = [
    { id: 1, capacity: 20, initial: 'P2', home: 'G1', style: 'solid' },
    { id: 2, capacity: 15, initial: 'P2', home: 'G2', style: 'dashed' },
  ];
  const byId = Object.fromEntries(vehicles.map(v => [v.id, v]));

  // Stops after leaving the home garage: {node, load: [product, qty]} | {node, deliver: qty} | {node} (return).
  const examplePlan = {
    1: [
      { node: 'D1', load: ['P1', 18] },
      { node: 'c1', deliver: 10 },
      { node: 'c2', deliver: 8 },
      { node: 'D2', load: ['P2', 15] },
      { node: 'c3', deliver: 15 },
      { node: 'G1' },
    ],
    2: [
      { node: 'D2', load: ['P2', 10] },
      { node: 'c4', deliver: 10 },
      { node: 'D2', load: ['P1', 12] },
      { node: 'c2', deliver: 12 },
      { node: 'G2' },
    ],
  };

  // Directed changeover costs: matrix[from][to]. Editable by the reader.
  const matrix = { P1: { P1: 2, P2: 15 }, P2: { P1: 10, P2: 2 } };

  // ---------- Geometry ----------
  const trim = 24;
  const curve = (a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len;
    const p0 = { x: a.x + ux * trim, y: a.y + uy * trim };
    const p2 = { x: b.x - ux * trim, y: b.y - uy * trim };
    // Bend to the left of the direction of travel, so a return trip does not overlap the way out.
    const bend = Math.min(40, len * 0.12);
    return { p0, c: { x: (p0.x + p2.x) / 2 + uy * bend, y: (p0.y + p2.y) / 2 - ux * bend }, p2 };
  };
  const at = ({ p0, c, p2 }, f) => ({
    x: (1 - f) ** 2 * p0.x + 2 * (1 - f) * f * c.x + f ** 2 * p2.x,
    y: (1 - f) ** 2 * p0.y + 2 * (1 - f) * f * c.y + f ** 2 * p2.y,
  });
  const partial = (q, f) => {
    const c = { x: q.p0.x + (q.c.x - q.p0.x) * f, y: q.p0.y + (q.c.y - q.p0.y) * f };
    const e = at(q, f);
    return `M${q.p0.x},${q.p0.y} Q${c.x},${c.y} ${e.x},${e.y}`;
  };
  const distance = (a, b) => Math.hypot(nodes[b].x - nodes[a].x, nodes[b].y - nodes[a].y) / 10;

  // ---------- Timeline of a plan ----------
  const timeline = plan => {
    const legs = [], events = [];
    let horizon = 0;
    for (const v of vehicles) {
      const stops = plan[v.id];
      if (!stops.length) continue;
      let t = 0, product = v.initial, load = 0, from = v.home;
      events.push({ t: 0, v: v.id, kind: 'start', node: v.home, product });
      for (const stop of stops) {
        const d = distance(from, stop.node);
        legs.push({ v: v.id, t0: t, t1: t + d, d, carried: load > 0 ? product : null, q: curve(nodes[from], nodes[stop.node]) });
        t += d;
        if (stop.load) {
          const [p, qty] = stop.load;
          events.push({ t, v: v.id, kind: 'load', node: stop.node, prev: product, product: p, qty });
          product = p; load += qty; t += SERVICE;
        } else if (stop.deliver) {
          events.push({ t, v: v.id, kind: 'deliver', node: stop.node, product, qty: stop.deliver });
          load -= stop.deliver; t += SERVICE;
        } else {
          events.push({ t, v: v.id, kind: 'end', node: stop.node });
        }
        from = stop.node;
      }
      horizon = Math.max(horizon, t);
    }
    events.sort((x, y) => x.t - y.t || x.v - y.v);
    return { legs, events, horizon };
  };

  // ---------- State of a timeline at time t ----------
  const stateAt = (tl, t) => {
    const vs = Object.fromEntries(vehicles.map(v => [v.id, { product: v.initial, load: 0, dist: 0, cost: 0, pos: null, done: false, served: new Set() }]));
    const stock = Object.fromEntries(Object.entries(nodes).filter(([, n]) => n.stock).map(([k, n]) => [k, { ...n.stock }]));
    const demand = Object.fromEntries(Object.entries(nodes).filter(([, n]) => n.demand).map(([k, n]) => [k, { ...n.demand }]));
    let lastLoad = null;
    for (const e of tl.events) {
      if (e.t > t + EPS) break;
      const s = vs[e.v];
      if (e.kind === 'load') {
        s.cost += matrix[e.prev][e.product];
        s.product = e.product; s.load += e.qty;
        stock[e.node][e.product] -= e.qty;
        lastLoad = e;
      } else if (e.kind === 'deliver') {
        s.load -= e.qty;
        demand[e.node][e.product] -= e.qty;
        s.served.add(`${e.node}-${e.product}`);
      } else if (e.kind === 'end') {
        s.done = true;
      }
    }
    for (const v of vehicles) {
      const s = vs[v.id];
      const own = tl.legs.filter(l => l.v === v.id);
      let pos = null;
      for (const l of own) {
        if (t >= l.t1) { s.dist += l.d; pos = l.q.p2; }
        else if (t > l.t0) { const f = (t - l.t0) / (l.t1 - l.t0); s.dist += l.d * f; pos = at(l.q, f); }
      }
      s.pos = pos ?? { x: nodes[v.home].x, y: nodes[v.home].y - 30 };
    }
    return { vs, stock, demand, lastLoad };
  };
  const objective = plan => {
    const tl = timeline(plan);
    const s = stateAt(tl, tl.horizon);
    return Object.values(s.vs).reduce((sum, v) => sum + v.dist + v.cost, 0);
  };

  // ---------- Markup ----------
  const el = (tag, attrs = {}, parent) => {
    const node = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent?.appendChild(node);
    return node;
  };
  const html = markup => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild; };
  const fmt = x => (Math.round(x * 10) / 10).toFixed(1);

  const widget = html(`
    <div class="flow">
      <div class="flow-modes" role="tablist" aria-label="Example mode">
        <button type="button" role="tab" data-mode="build" aria-selected="true">Build your own</button>
        <button type="button" role="tab" data-mode="watch" aria-selected="false">Watch the example</button>
      </div>
      <svg class="flow-map" viewBox="0 0 800 400" role="img" aria-labelledby="flow-title">
        <title id="flow-title">Two vehicles serving four stations from two depots</title>
      </svg>
      <div class="flow-legend" aria-hidden="true">
        <span><i class="flow-key flow-key--solid"></i>vehicle 1</span>
        <span><i class="flow-key flow-key--dashed"></i>vehicle 2</span>
        <span><i class="flow-key flow-key--P1"></i>carries P1</span>
        <span><i class="flow-key flow-key--P2"></i>carries P2</span>
        <span><i class="flow-key flow-key--empty"></i>empty</span>
      </div>

      <div class="flow-watch">
        <div class="flow-source" hidden>
          Showing:
          <button type="button" data-source="example" aria-pressed="true">the example</button>
          <button type="button" data-source="mine" aria-pressed="false">your solution</button>
        </div>
        <div class="flow-controls">
          <button type="button" data-action="back" aria-label="Previous event">⏮</button>
          <button type="button" data-action="play" class="flow-play">▶ Play</button>
          <button type="button" data-action="next" aria-label="Next event">⏭</button>
          <input type="range" min="0" max="1" step="0.1" value="0" aria-label="Time">
          <select aria-label="Speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select>
        </div>
      </div>

      <div class="flow-builder" hidden>
        <div class="flow-pick">
          Planning for:
          ${vehicles.map(v => `<button type="button" data-vehicle="${v.id}" aria-pressed="${v.id === 1}">Vehicle ${v.id}<small>capacity ${v.capacity}, from ${v.home}</small></button>`).join('')}
        </div>
        <p class="flow-hint"><b>Drag</b> from the vehicle's current stop (gold ring) to the next one, or click the next stop: a <b>depot</b> to load one product, <b>stations</b> to deliver it, and finally the vehicle's <b>home garage</b>. Every trip must be fully delivered before the next loading.</p>
        <form class="flow-load" hidden>
          <span>Load at <b data-depot></b>:</span>
          <select aria-label="Product to load"></select>
          <input type="number" min="1" step="1" aria-label="Quantity to load">
          <span class="flow-load-max"></span>
          <button type="submit">Load</button>
          <button type="button" data-action="cancel">Cancel</button>
        </form>
        <p class="flow-message" role="status" aria-live="polite"></p>
        <div class="flow-actions">
          <button type="button" data-action="undo">Undo</button>
          <button type="button" data-action="clear-vehicle">Clear this vehicle</button>
          <button type="button" data-action="clear-all">Start over</button>
          <button type="button" data-action="replay" class="flow-play">▶ Replay my solution</button>
        </div>
        <ul class="flow-checks"></ul>
      </div>

      <table class="flow-vehicles">
        <thead><tr><th scope="col">Vehicle</th><th scope="col">Carries</th><th scope="col">Load</th><th scope="col">Distance</th><th scope="col">Changeover</th></tr></thead>
        <tbody></tbody>
      </table>
      <p class="flow-total"></p>
      <div class="flow-panels">
        <table class="flow-matrix">
          <caption>Changeover costs, from row to column. Try other values.</caption>
          <thead><tr><th scope="col"></th>${PRODUCTS.map(p => `<th scope="col">${p}</th>`).join('')}</tr></thead>
          <tbody>${PRODUCTS.map(a => `<tr><th scope="row">${a}</th>${PRODUCTS.map(b => `<td data-cell="${a}-${b}"><input type="number" min="0" max="999" step="1" value="${matrix[a][b]}" data-from="${a}" data-to="${b}" aria-label="Cost from ${a} to ${b}"></td>`).join('')}</tr>`).join('')}</tbody>
        </table>
        <div>
          <p class="flow-log-title"></p>
          <ol class="flow-log" aria-live="polite"></ol>
        </div>
      </div>
    </div>`);

  const svg = widget.querySelector('svg');
  const defs = el('defs', {}, svg);
  for (const kind of ['P1', 'P2', 'empty']) {
    const m = el('marker', { id: `flow-arrow-${kind}`, viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 z', class: `flow-arrow flow-arrow--${kind}` }, m);
  }
  const legLayer = el('g', {}, svg);
  const dragLine = el('path', { class: 'flow-drag', visibility: 'hidden' }, svg);
  const nodeLayer = el('g', {}, svg);
  const info = {}, nodeEls = {};
  for (const [name, n] of Object.entries(nodes)) {
    const g = el('g', { class: `flow-node flow-node--${n.kind}`, transform: `translate(${n.x},${n.y})`, 'data-node': name }, nodeLayer);
    if (n.kind === 'station') el('circle', { r: 20 }, g);
    else el('rect', { x: -22, y: -17, width: 44, height: 34, rx: n.kind === 'depot' ? 4 : 9 }, g);
    const t = el('text', { class: 'flow-label', 'text-anchor': 'middle', dy: '5' }, g);
    t.innerHTML = `${name[0]}<tspan class="flow-sub" dy="4">${name.slice(1)}</tspan>`;
    if (n.kind !== 'garage') info[name] = el('text', { class: 'flow-info', 'text-anchor': 'middle', y: n.y > 200 ? 40 : -28 }, g);
    nodeEls[name] = g;
  }
  const tokens = {};
  for (const v of vehicles) {
    const g = el('g', { class: 'flow-token' }, svg);
    el('circle', { class: 'flow-token-ring', r: 18 }, g);
    el('circle', { r: 12 }, g);
    el('text', { 'text-anchor': 'middle', dy: '4.5' }, g).textContent = v.id;
    tokens[v.id] = g;
  }

  figure.querySelector('img')?.replaceWith(widget);
  const caption = figure.querySelector('figcaption');
  if (caption) caption.innerHTML = 'Two vehicles share the work. Each mini-trip is one loading at a depot followed by deliveries, and every loading pays a changeover cost from the previous product (or from the initial configuration). In the example, station c<sub>2</sub> receives P<sub>1</sub> from both vehicles (split delivery). Build your own solution by connecting the stops, compare its cost, or watch the example.';

  const $ = sel => widget.querySelector(sel);
  const slider = $('input[type=range]');
  const playBtn = $('.flow-controls .flow-play');
  const speedSel = $('.flow-controls select');
  const loadForm = $('.flow-load');
  const loadProduct = loadForm.querySelector('select');
  const loadQty = loadForm.querySelector('input');
  const message = $('.flow-message');

  // ---------- State ----------
  const myPlan = { 1: [], 2: [] };
  let mode = 'build';
  let source = 'example';
  let active = 1;
  let pendingDepot = null;
  let tl = timeline(examplePlan);
  let time = 0;
  let shownLog = '';

  const currentPlan = () => (mode === 'build' || source === 'mine' ? myPlan : examplePlan);
  const refreshTimeline = () => { tl = timeline(currentPlan()); slider.max = tl.horizon.toFixed(1); };

  const describe = e => {
    const v = `Vehicle ${e.v}`;
    if (e.kind === 'start') return `${v} leaves ${e.node}, configured for ${e.product}.`;
    if (e.kind === 'load') return `${v} loads ${e.qty} of ${e.product} at ${e.node}: changeover ${e.prev} → ${e.product} costs ${matrix[e.prev][e.product]}.`;
    if (e.kind === 'deliver') return `${v} delivers ${e.qty} of ${e.product} to ${e.node}.`;
    return `${v} returns to ${e.node}.`;
  };

  // ---------- Feasibility (same rules as the checker) ----------
  const feasibility = s => {
    const unmet = [];
    for (const [name, d] of Object.entries(s.demand)) for (const [p, q] of Object.entries(d)) if (q > EPS) unmet.push(`${name} still needs ${q} of ${p}`);
    const open = vehicles.filter(v => myPlan[v.id].length && !s.vs[v.id].done).map(v => `vehicle ${v.id}`);
    const used = vehicles.some(v => myPlan[v.id].length);
    return { unmet, open, feasible: used && !unmet.length && !open.length };
  };

  // ---------- Render ----------
  const render = () => {
    const s = stateAt(tl, time);

    legLayer.replaceChildren();
    for (const l of tl.legs) {
      const dash = byId[l.v].style === 'dashed' ? { 'stroke-dasharray': '7 5' } : {};
      el('path', { d: partial(l.q, 1), class: 'flow-plan', ...dash }, legLayer);
      if (time > l.t0) {
        const kind = l.carried ?? 'empty';
        el('path', { d: partial(l.q, Math.min(1, (time - l.t0) / (l.t1 - l.t0))), class: `flow-leg flow-leg--${kind}`, 'marker-end': `url(#flow-arrow-${kind})`, ...dash }, legLayer);
      }
    }
    const here = mode === 'build' && !s.vs[active].done ? currentNode(active) : null;
    for (const [name, g] of Object.entries(nodeEls)) g.classList.toggle('is-current', name === here);
    for (const v of vehicles) {
      const st = s.vs[v.id];
      const off = v.id === 1 ? -5 : 5;
      tokens[v.id].setAttribute('transform', `translate(${st.pos.x + off},${st.pos.y + off})`);
      const isActive = mode === 'build' && v.id === active;
      tokens[v.id].setAttribute('class', `flow-token flow-token--${st.load > 0 ? st.product : 'empty'}${isActive ? ' is-active' : ''}`);
    }
    for (const [name, t] of Object.entries(info)) {
      if (s.stock[name]) t.textContent = 'stock ' + Object.entries(s.stock[name]).map(([p, q]) => `${p}: ${q}`).join(', ');
      else {
        const served = Object.values(s.demand[name]).every(q => q <= EPS);
        t.textContent = served ? 'served ✓' : 'needs ' + Object.entries(s.demand[name]).filter(([, q]) => q > EPS).map(([p, q]) => `${p}: ${q}`).join(', ');
        t.parentNode.classList.toggle('is-served', served);
      }
    }

    let dist = 0, cost = 0;
    $('.flow-vehicles tbody').innerHTML = vehicles.map(v => {
      const st = s.vs[v.id];
      dist += st.dist; cost += st.cost;
      const carries = st.load > 0 ? `<span class="flow-chip flow-chip--${st.product}">${st.product}</span>` : '<span class="flow-chip">empty</span>';
      return `<tr><td>${v.id} (${v.style})</td><td>${carries}</td><td>${st.load} / ${v.capacity}</td><td>${fmt(st.dist)}</td><td>${st.cost}</td></tr>`;
    }).join('');
    $('.flow-total').innerHTML = `${mode === 'build' ? 'Your plan' : 'Objective so far'}: distance <strong>${fmt(dist)}</strong> + changeover <strong>${cost}</strong> = <strong>${fmt(dist + cost)}</strong>`;

    for (const cell of widget.querySelectorAll('[data-cell]')) cell.classList.remove('is-hit');
    if (mode === 'watch' && s.lastLoad && time - s.lastLoad.t < SERVICE + 2) {
      widget.querySelector(`[data-cell="${s.lastLoad.prev}-${s.lastLoad.product}"]`)?.classList.add('is-hit');
    }

    $('.flow-log-title').textContent = mode === 'build' ? 'Your plan, event by event' : 'What happened';
    const past = tl.events.filter(e => e.t <= time + EPS);
    const logHtml = past.map(e => `<li><span class="flow-t">t=${fmt(e.t)}</span> ${describe(e)}</li>`).join('') || '<li>Nothing yet.</li>';
    if (logHtml !== shownLog) {
      const log = $('.flow-log');
      log.innerHTML = logHtml;
      log.scrollTop = log.scrollHeight;
      shownLog = logHtml;
    }
    slider.value = time;

    if (mode === 'build') {
      const f = feasibility(s);
      const example = objective(examplePlan);
      const mine = dist + cost;
      const items = [
        f.unmet.length ? `✗ Demands: ${f.unmet.join('; ')}.` : '✓ Every demand is met.',
        f.open.length ? `✗ Not back at the garage yet: ${f.open.join(', ')}.` : '✓ Every vehicle used is back at its garage.',
      ];
      let verdict = '';
      if (f.feasible) {
        verdict = mine < example - EPS
          ? `🎉 Feasible, and cheaper than the example: ${fmt(mine)} against ${fmt(example)}.`
          : Math.abs(mine - example) <= 0.05
            ? `✓ Feasible solution with cost ${fmt(mine)}, the same as the example.`
            : `✓ Feasible solution with cost ${fmt(mine)}. The example costs ${fmt(example)}.`;
      }
      $('.flow-checks').innerHTML = items.map(i => `<li class="${i.startsWith('✓') ? 'is-ok' : ''}">${i}</li>`).join('') + (verdict ? `<li class="flow-verdict">${verdict}</li>` : '');
      $('[data-action=replay]').disabled = !f.feasible;
      for (const b of widget.querySelectorAll('[data-vehicle]')) b.setAttribute('aria-pressed', String(Number(b.dataset.vehicle) === active));
    }
    $('.flow-source').hidden = !vehicles.some(v => myPlan[v.id].length);
  };

  // ---------- Modes ----------
  const setMode = next => {
    setPlaying(false);
    mode = next;
    for (const b of widget.querySelectorAll('[data-mode]')) b.setAttribute('aria-selected', String(b.dataset.mode === mode));
    $('.flow-watch').hidden = mode !== 'watch';
    $('.flow-builder').hidden = mode !== 'build';
    svg.classList.toggle('is-building', mode === 'build');
    for (const [name, g] of Object.entries(nodeEls)) {
      if (mode === 'build') {
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', `${kindName[nodes[name].kind]} ${name}`);
      } else {
        g.removeAttribute('tabindex'); g.removeAttribute('role'); g.removeAttribute('aria-label');
      }
    }
    closeLoadForm();
    refreshTimeline();
    time = mode === 'build' ? tl.horizon : 0;
    say(mode === 'build' ? `Planning vehicle ${active}: drag from ${currentNode(active)} to a depot to start.` : '');
    render();
  };
  const setSource = next => {
    source = next;
    for (const b of widget.querySelectorAll('[data-source]')) b.setAttribute('aria-pressed', String(b.dataset.source === source));
    refreshTimeline();
    jump(0);
  };

  // ---------- Building ----------
  const say = (text, kind = '') => { message.textContent = text; message.className = `flow-message${kind ? ` is-${kind}` : ''}`; };
  const vehicleState = () => {
    const s = stateAt(tl, tl.horizon);
    return { s, me: s.vs[active], last: myPlan[active].at(-1) };
  };
  const closeLoadForm = () => { pendingDepot = null; loadForm.hidden = true; };
  const currentNode = id => myPlan[id].at(-1)?.node ?? byId[id].home;
  const commit = (stop, note) => {
    myPlan[active].push(stop);
    refreshTimeline();
    time = tl.horizon;
    say(note, 'ok');
    render();
  };

  const clickNode = name => {
    if (mode !== 'build') return;
    const n = nodes[name];
    const v = byId[active];
    const { s, me, last } = vehicleState();
    closeLoadForm();
    if (me.done) return say(`Vehicle ${active} is already back at ${v.home}. Undo to change its route, or switch vehicle.`, 'error');
    if (last?.node === name) return say(`Vehicle ${active} is already at ${name}.`, 'error');

    if (n.kind === 'garage') {
      if (name !== v.home) return say(`Vehicle ${active} must return to its own garage, ${v.home}.`, 'error');
      if (!myPlan[active].length) return say(`Vehicle ${active} has not left ${v.home}: an unused vehicle needs no route.`, 'error');
      if (me.load > 0) return say(`Vehicle ${active} still carries ${me.load} of ${me.product}: every trip must be fully delivered.`, 'error');
      return commit({ node: name }, `Vehicle ${active} returns to ${name}.`);
    }

    if (n.kind === 'station') {
      if (me.load <= 0) return say(`Vehicle ${active} is empty: load a product at a depot first.`, 'error');
      const need = s.demand[name][me.product] ?? 0;
      if (need <= EPS) return say(`${name} needs no more ${me.product}.`, 'error');
      if (me.served.has(`${name}-${me.product}`)) return say(`Vehicle ${active} already served ${name} with ${me.product}: each vehicle serves a station at most once per product.`, 'error');
      const qty = Math.min(me.load, need);
      return commit({ node: name, deliver: qty }, `Vehicle ${active} delivers ${qty} of ${me.product} to ${name}.`);
    }

    // Depot: open the load form.
    if (me.load > 0) return say(`Vehicle ${active} still carries ${me.load} of ${me.product}: deliver it before loading again.`, 'error');
    const options = PRODUCTS.filter(p => (s.stock[name][p] ?? 0) > 0);
    if (!options.length) return say(`${name} has no stock left.`, 'error');
    const wanted = p => Object.values(s.demand).reduce((sum, d) => sum + Math.max(0, d[p] ?? 0), 0)
      - Object.values(s.vs).reduce((sum, x) => sum + (x.product === p ? x.load : 0), 0);
    pendingDepot = name;
    loadForm.querySelector('[data-depot]').textContent = name;
    loadProduct.innerHTML = options.map(p => `<option value="${p}">${p} (stock ${s.stock[name][p]})</option>`).join('');
    loadProduct.value = options.find(p => wanted(p) > 0) ?? options[0];
    const fill = () => {
      const p = loadProduct.value;
      const max = Math.min(v.capacity, s.stock[name][p]);
      loadQty.max = max;
      loadQty.value = Math.max(1, Math.min(max, wanted(p) > 0 ? wanted(p) : max));
      loadForm.querySelector('.flow-load-max').textContent = `max ${max}`;
    };
    loadProduct.onchange = fill;
    fill();
    loadForm.hidden = false;
    say(`Choose what vehicle ${active} loads at ${name}. Changeover from ${me.product}: ${PRODUCTS.map(p => `${p} costs ${matrix[me.product][p]}`).join(', ')}.`);
    loadQty.focus();
  };

  loadForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = pendingDepot;
    if (!name) return;
    const { s, me } = vehicleState();
    const p = loadProduct.value;
    const qty = Math.round(Number(loadQty.value));
    const max = Math.min(byId[active].capacity, s.stock[name][p]);
    if (!(qty >= 1)) return say('The load must be positive.', 'error');
    if (qty > max) return say(`At most ${max}: capacity ${byId[active].capacity}, stock ${s.stock[name][p]}.`, 'error');
    closeLoadForm();
    commit({ node: name, load: [p, qty] }, `Vehicle ${active} loads ${qty} of ${p} at ${name} (changeover ${me.product} → ${p}: ${matrix[me.product][p]}).`);
  });
  loadForm.addEventListener('keydown', e => { if (e.key === 'Escape') { closeLoadForm(); say(''); } });

  // ---------- Connecting stops by dragging ----------
  // Press on the active vehicle's current stop and release on the next one.
  // Starting on another vehicle's current stop switches to that vehicle.
  let drag = null, suppressClick = false;
  const toSvg = e => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  };
  const nodeAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-node]')?.dataset.node ?? null;
  const clearTargets = () => { for (const g of Object.values(nodeEls)) g.classList.remove('is-target'); };
  const endDrag = () => { drag = null; dragLine.setAttribute('visibility', 'hidden'); clearTargets(); svg.classList.remove('is-dragging'); };

  nodeLayer.addEventListener('pointerdown', e => {
    if (mode !== 'build' || e.button !== 0) return;
    const g = e.target.closest('[data-node]');
    if (!g) return;
    const from = g.dataset.node;
    const s = stateAt(tl, tl.horizon);
    if (currentNode(active) !== from || s.vs[active].done) {
      const other = vehicles.find(v => v.id !== active && !s.vs[v.id].done && currentNode(v.id) === from);
      if (!other) {
        // A plain click here is still handled by the click listener, which replaces this hint.
        say(s.vs[active].done
          ? `Vehicle ${active} is back at ${byId[active].home}. Undo to extend its route, or pick the other vehicle.`
          : `Drag from the stop with the gold ring, ${currentNode(active)}, where vehicle ${active} is now.`, 'error');
        return;
      }
      active = other.id;
      closeLoadForm();
      say(`Planning vehicle ${active}.`);
      render();
    }
    e.preventDefault();
    drag = { from, x: nodes[from].x, y: nodes[from].y, moved: false };
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = toSvg(e);
    if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 12) return;
    drag.moved = true;
    svg.classList.add('is-dragging');
    dragLine.setAttribute('d', `M${drag.x},${drag.y} L${p.x},${p.y}`);
    dragLine.setAttribute('visibility', 'visible');
    const over = nodeAt(e);
    clearTargets();
    if (over && over !== drag.from) nodeEls[over].classList.add('is-target');
  });
  svg.addEventListener('pointerup', e => {
    if (!drag) return;
    const { from, moved } = drag;
    const to = nodeAt(e);
    endDrag();
    if (!moved) return; // a click: handled by the click listener
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    if (to && to !== from) clickNode(to);
    else say('Release the line on a depot, a station or the home garage.', 'error');
  });
  svg.addEventListener('pointercancel', endDrag);

  nodeLayer.addEventListener('click', e => {
    if (suppressClick) return;
    const g = e.target.closest('[data-node]');
    if (g) clickNode(g.dataset.node);
  });
  nodeLayer.addEventListener('keydown', e => {
    const g = e.target.closest('[data-node]');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); clickNode(g.dataset.node); }
  });

  // ---------- Playback ----------
  let playing = false, last = 0;
  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? '❚❚ Pause' : '▶ Play';
    if (on) { if (time >= tl.horizon - EPS) time = 0; last = performance.now(); requestAnimationFrame(tick); }
  }
  const tick = now => {
    if (!playing) return;
    time = Math.min(tl.horizon, time + ((now - last) / 1000) * RATE * Number(speedSel.value));
    last = now;
    render();
    if (time >= tl.horizon) setPlaying(false); else requestAnimationFrame(tick);
  };
  const jump = t => { setPlaying(false); time = Math.max(0, Math.min(tl.horizon, t)); render(); };

  widget.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.type === 'submit') return;
    if (b.dataset.mode) return setMode(b.dataset.mode);
    if (b.dataset.source) return setSource(b.dataset.source);
    if (b.dataset.vehicle) {
      active = Number(b.dataset.vehicle);
      closeLoadForm();
      say(`Planning vehicle ${active} (capacity ${byId[active].capacity}, starts at ${byId[active].home} configured for ${byId[active].initial}).`);
      return render();
    }
    switch (b.dataset.action) {
      case 'play': return setPlaying(!playing);
      case 'next': return jump(tl.events.find(ev => ev.t > time + EPS)?.t ?? tl.horizon);
      case 'back': return jump([...tl.events].reverse().find(ev => ev.t < time - EPS)?.t ?? 0);
      case 'cancel': closeLoadForm(); return say('');
      case 'undo':
        closeLoadForm();
        if (!myPlan[active].length) return say(`Vehicle ${active} has no stop to undo.`, 'error');
        myPlan[active].pop();
        refreshTimeline(); time = tl.horizon; say(`Removed the last stop of vehicle ${active}.`); return render();
      case 'clear-vehicle':
        closeLoadForm(); myPlan[active] = [];
        refreshTimeline(); time = tl.horizon; say(`Vehicle ${active} cleared.`); return render();
      case 'clear-all':
        closeLoadForm(); for (const v of vehicles) myPlan[v.id] = [];
        refreshTimeline(); time = tl.horizon; say(`Start over: drag from ${currentNode(active)} to a depot.`); return render();
      case 'replay':
        source = 'mine';
        for (const x of widget.querySelectorAll('[data-source]')) x.setAttribute('aria-pressed', String(x.dataset.source === 'mine'));
        setMode('watch');
        return setPlaying(true);
    }
  });
  slider.addEventListener('input', () => jump(Number(slider.value)));
  widget.addEventListener('input', e => {
    const cell = e.target.closest('input[data-from]');
    if (!cell) return;
    matrix[cell.dataset.from][cell.dataset.to] = Math.max(0, Math.round(Number(cell.value) || 0));
    shownLog = '';
    render();
  });

  setMode('build');
})();
