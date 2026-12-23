function Water({ host, axis = "y", words = "", ink = "", hung = "", float = "", pond = "", deep = false, depth = null, feel = 1, tone = {}, laid = null, plaid = false, clear = "", wander = false }) {
  const H = 9, LINE = 36, STEP = 12, MARGIN = 4 * LINE;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, TOUCH = matchMedia("(pointer:coarse)").matches;
  const X = axis === "x", $ = (s) => s ? [...host.querySelectorAll(s)] : [];
  const wrap = document.createElement("div"), cv = document.createElement("canvas"), cx = cv.getContext("2d");
  wrap.className = "water";
  wrap.setAttribute("aria-hidden", "true");
  wrap.style.cssText = "position:absolute;inset:0;overflow:hidden;z-index:-1;pointer-events:none";
  cv.style.cssText = "position:absolute;left:0;top:0;display:block";
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  host.style.isolation = "isolate";
  wrap.appendChild(cv);
  host.prepend(wrap);
  document.documentElement.classList.add("wet");
  let W, Hh, DW, DH, N, M, S, u, v, u0, v0, p, div, hl, vl, O = null, wr, dpr, slip = 0, bx0 = 0, by0 = 0;
  const IX = (i, j) => i + (N + 2) * j;
  const tall = () => {
    if (!TOUCH) return innerHeight;
    const e = document.createElement("div");
    e.style.cssText = "position:fixed;top:0;width:0;height:100lvh;visibility:hidden";
    document.body.appendChild(e);
    const h2 = e.offsetHeight;
    e.remove();
    return Math.max(h2 || 0, innerHeight);
  };
  function build() {
    W = document.documentElement.clientWidth;
    Hh = tall();
    dpr = Math.min(devicePixelRatio || 1, 2);
    DW = X ? Math.ceil(W / LINE) * LINE + 2 * MARGIN : W;
    DH = X ? Hh : Math.ceil(Hh / LINE) * LINE + 2 * MARGIN;
    N = Math.ceil(DW / H);
    M = Math.ceil(DH / H);
    S = (N + 2) * (M + 2);
    [u, v, u0, v0, p, div] = Array.from({ length: 6 }, () => new Float32Array(S));
    const grid = (sx, sy) => {
      const c = Math.ceil(DW / sx) + 1, r = Math.ceil(DH / sy) + 1;
      return { c, r, sx, sy, dx: new Float32Array(c * r), dy: new Float32Array(c * r) };
    };
    hl = grid(STEP, LINE);
    vl = grid(LINE, STEP);
    cv.width = DW * dpr;
    cv.height = DH * dpr;
    cv.style.width = DW + "px";
    cv.style.height = DH + "px";
    O = null;
    awake = true;
  }
  function bnd(b, x) {
    for (let i = 1; i <= N; i++) {
      x[IX(i, 0)] = b === 2 ? -x[IX(i, 1)] : x[IX(i, 1)];
      x[IX(i, M + 1)] = b === 2 ? -x[IX(i, M)] : x[IX(i, M)];
    }
    for (let j = 1; j <= M; j++) {
      x[IX(0, j)] = b === 1 ? -x[IX(1, j)] : x[IX(1, j)];
      x[IX(N + 1, j)] = b === 1 ? -x[IX(N, j)] : x[IX(N, j)];
    }
  }
  function advect(b, d, d0, dt) {
    const w = N + 2;
    for (let j = 1; j <= M; j++) for (let i = 1; i <= N; i++) {
      const k = i + w * j, x = Math.max(0.5, Math.min(N + 0.5, i - dt * u0[k])), y = Math.max(0.5, Math.min(M + 0.5, j - dt * v0[k]));
      const i0 = x | 0, j0 = y | 0, s = x - i0, t = y - j0, q = i0 + w * j0;
      d[k] = (1 - s) * ((1 - t) * d0[q] + t * d0[q + w]) + s * ((1 - t) * d0[q + 1] + t * d0[q + w + 1]);
    }
    bnd(b, d);
  }
  function project() {
    const w = N + 2;
    for (let j = 1; j <= M; j++) for (let i = 1; i <= N; i++) {
      const k = i + w * j;
      div[k] = -0.5 * (u[k + 1] - u[k - 1] + v[k + w] - v[k - w]);
      p[k] = 0;
    }
    bnd(0, div);
    bnd(0, p);
    for (let it = 0; it < 16; it++) {
      for (let j = 1; j <= M; j++) for (let k = 1 + w * j, e = N + w * j; k <= e; k++) p[k] = (div[k] + p[k - 1] + p[k + 1] + p[k - w] + p[k + w]) / 4;
      bnd(0, p);
    }
    for (let j = 1; j <= M; j++) for (let i = 1; i <= N; i++) {
      const k = i + w * j;
      u[k] -= 0.5 * (p[k + 1] - p[k - 1]);
      v[k] -= 0.5 * (p[k + w] - p[k - w]);
    }
    bnd(1, u);
    bnd(2, v);
  }
  function sample(f, px, py) {
    const x = Math.max(0.5, Math.min(N + 0.5, px / H + 0.5)), y = Math.max(0.5, Math.min(M + 0.5, py / H + 0.5)), i = x | 0, j = y | 0, s = x - i, t = y - j, k = IX(i, j), w = N + 2;
    return (1 - s) * ((1 - t) * f[k] + t * f[k + w]) + s * ((1 - t) * f[k + 1] + t * f[k + w + 1]);
  }
  function slide(f, c, r, sc, sr) {
    const g = new Float32Array(f.length);
    for (let j = Math.max(0, -sr); j < Math.min(r, r - sr); j++) for (let i = Math.max(0, -sc); i < Math.min(c, c - sc); i++) g[i + c * j] = f[i + sc + c * (j + sr)];
    f.set(g);
  }
  let placed = 0;
  function follow() {
    wr = wrap.getBoundingClientRect();
    bx0 = wr.left + (X ? slip : 0);
    by0 = wr.top + (X ? 0 : slip);
    const want = Math.round((-(X ? bx0 : by0) - MARGIN) / LINE), place = () => cv.style.transform = X ? `translateX(${O * LINE + slip}px)` : `translateY(${O * LINE + slip}px)`;
    if (O !== null && Math.abs(want - O) < 2) {
      if (slip !== placed) {
        place();
        placed = slip;
      }
      return;
    }
    if (O !== null) {
      const n = want - O, cells = n * LINE / H, pts = n * LINE / STEP, a = X ? [cells, 0] : [0, cells];
      slide(u, N + 2, M + 2, ...a);
      slide(v, N + 2, M + 2, ...a);
      if (h && h.length === S) {
        slide(h, N + 2, M + 2, ...a);
        slide(hv, N + 2, M + 2, ...a);
      }
      for (const f of [hl.dx, hl.dy]) slide(f, hl.c, hl.r, X ? pts : 0, X ? 0 : n);
      for (const f of [vl.dx, vl.dy]) slide(f, vl.c, vl.r, X ? n : 0, X ? 0 : pts);
    }
    O = want;
    place();
    placed = slip;
    awake = true;
  }
  const at = (clientX, clientY) => [clientX - bx0 - (X ? O * LINE : 0), clientY - by0 - (X ? 0 : O * LINE)];
  let hand = null;
  const put = (x, y, touch) => {
    hand ? (hand.x = x, hand.y = y) : hand = { x, y, sx: x, sy: y, touch, px: null };
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch") put(e.clientX, e.clientY, false);
  }, { passive: true });
  addEventListener("pointerover", (e) => {
    if (e.target.tagName === "IFRAME" && hand && !hand.touch) hand = null;
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => {
    if (hand && !hand.touch) hand = null;
  });
  addEventListener("touchstart", (e) => {
    hand = null;
    put(e.touches[0].clientX, e.touches[0].clientY, true);
  }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (e.touches.length === 1) put(e.touches[0].clientX, e.touches[0].clientY, true);
  }, { passive: true });
  for (const k of ["touchend", "touchcancel"]) addEventListener(k, () => hand = null, { passive: true });
  function stir(dt) {
    if (!hand) return;
    const e_ = 1 - Math.exp(-dt / 0.05);
    hand.sx += (hand.x - hand.sx) * e_;
    hand.sy += (hand.y - hand.sy) * e_;
    const wx = hand.touch ? hand.sx : hand.sx - bx0, wy = hand.touch ? hand.sy : hand.sy - by0;
    if (hand.px !== null) {
      const dx = wx - hand.px, dy = wy - hand.py, L = Math.hypot(dx, dy);
      if (L > 0.15 && L < 500) {
        awake = true;
        for (const B of blocks) if (B.r && !B.up && hand.sx > B.r.left - 50 && hand.sx < B.r.right + 50 && hand.sy > B.r.top - 50 && hand.sy < B.r.bottom + 50)
          for (const q of B.words) {
            const ax2 = B.r.left + q.ox + q.x - hand.sx, ay2 = B.r.top + q.oy + q.y - hand.sy, d = Math.hypot(ax2, ay2) || 1;
            if (d > 48 || q.el.parentNode.className === "ww") continue;
            const s = (1 - d / 48) * Math.min(L, 40) * 2.2;
            q.kx = Math.max(-150, Math.min(150, q.kx + ax2 / d * s + dx / L * s * 0.5));
            q.ky = Math.max(-150, Math.min(150, q.ky + ay2 / d * s + dy / L * s * 0.5));
          }
        for (const b of bodies) if (b.roam && b.live && !b.held && b.up > 0.5) {
          const rx = hand.sx - b.cx, ry = hand.sy - b.cy, d = Math.hypot(Math.max(Math.abs(rx) - b.bw / 2, 0), Math.max(Math.abs(ry) - b.bh / 2, 0));
          if (d > 90) continue;
          const g = 3.4 * (1 - d / 90), v02 = Math.hypot(b.vx, b.vy);
          b.vx += dx * g;
          b.vy += dy * g;
          const v1 = Math.hypot(b.vx, b.vy), f = v1 > 210 && v1 > v02 ? Math.max(210, v02) / v1 : 1;
          b.vx *= f;
          b.vy *= f;
          b.w += 2 * g * (rx * dy - ry * dx) / (b.bw * b.bw / 4 + b.bh * b.bh / 4);
        }
        for (const b of bodies) if (b.float && !b.roam && b.live && Math.abs(hand.sx - b.cx) < b.bw / 2 && Math.abs(hand.sy - b.cy) < b.bh / 2)
          b.w += (hand.touch ? 0.55 : 1.1) * ((hand.sx - b.cx) * dy - Math.max(-260, Math.min(260, hand.sy - b.cy)) * dx) / (b.bw * b.bw / 4 + Math.min(b.bh, 520) ** 2 / 4);
        const [ax, ay] = at(hand.sx, hand.sy), go = feel * (sun_ && sun_.length === S ? 1 + 0.7 * Math.max(0, sample(sun_, ax, ay)) : 1), n = Math.max(1, Math.ceil(L / (2 * H))), R = 4;
        for (let s = 0; s < n; s++) {
          const f = (s + 0.5) / n - 1, ci = (ax + dx * f) / H + 0.5, cj = (ay + dy * f) / H + 0.5;
          for (let j = Math.max(1, cj - R | 0); j <= Math.min(M, cj + R | 0); j++) for (let i = Math.max(1, ci - R | 0); i <= Math.min(N, ci + R | 0); i++) {
            const g = Math.exp(-((i - ci) ** 2 + (j - cj) ** 2) / 6) * 9 / H / n * go, k = IX(i, j);
            u[k] += dx * g;
            v[k] += dy * g;
          }
        }
      }
    }
    hand.px = wx;
    hand.py = wy;
  }
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), near = new Set();
  const see = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? near.add(e.target) : near.delete(e.target);
  }, { rootMargin: wander ? "460px" : "160px" });
  const bodies = [...$(hung).map((el) => ({ el })), ...$(float).map((el) => ({
    el,
    float: true,
    x: 0,
    y: 0,
    a: 0,
    vx: 0,
    vy: 0,
    w: 0,
    lag: rnd(0.55, 1.15),
    px: rnd(13, 21),
    py: rnd(11, 17),
    pa: rnd(8, 13),
    fx: rnd(0, TAU),
    fy: rnd(0, TAU),
    fa: rnd(0, TAU)
  }))];
  for (const b of bodies) see.observe(b.el);
  const K0 = 0.95 ** 2, MASS = 0.7, TILT = 0.14;
  let clock = 0, sv = 0, last0 = null;
  function roam(b, dt) {
    const s = W < 760 ? 0.45 : 1, c = 1 - Math.exp(-dt * 0.75), T = 0.042, tx = s * (30 * Math.sin(TAU * clock / b.px + b.fx) + 7 * Math.sin(TAU * clock / 6.3 + b.fy)), ty = s * (21 * Math.sin(TAU * clock / b.py + b.fy) + 6 * Math.sin(TAU * clock / 5.1 + b.fx)), ta = T * s * (0.42 * Math.sin(TAU * clock / b.pa + b.fa) + 0.14 * Math.sin(TAU * clock * 2.7 / b.pa + b.fx));
    b.up += ((b.under ? 0 : 1) - b.up) * (1 - Math.exp(-dt / 0.5));
    b.el.shade = b.up;
    b.rest += ((b.busy && !b.held ? 1 : 0) - b.rest) * (1 - Math.exp(-dt / 0.35));
    if (b.held && !b.held.firm) {
      b.grip = b.held;
      const w = 2.6, m = 430;
      b.vx += (w * w * (b.held.x - b.x) - 2 * w * b.vx) * dt;
      b.vy += (w * w * (b.held.y - b.y) - 2 * w * b.vy) * dt;
      const f = Math.min(1, m / (Math.hypot(b.vx, b.vy) || 1));
      b.vx *= f;
      b.vy *= f;
    } else if (b.held) {
      const k = 1 - Math.exp(-dt / 0.09), g = b.grip || b.held;
      b.vx += ((b.held.x - g.x) / dt - b.vx) * k;
      b.vy += ((b.held.y - g.y) / dt - b.vy) * k;
      b.grip = b.held;
      b.x = b.held.x - b.vx * dt;
      b.y = b.held.y - b.vy * dt;
    } else if (b.grip) {
      b.grip = null;
      const f = Math.min(1, 150 / (Math.hypot(b.vx, b.vy) || 1));
      b.vx *= f;
      b.vy *= f;
    }
    if (!b.held) {
      const e = 1 - b.rest, r_ = c + (1 - c) * (1 - Math.exp(-dt * 6 * b.rest));
      b.vx += 0.34 * e * (tx - b.x) * dt - b.vx * r_;
      b.vy += 0.34 * e * (ty - b.y) * dt - b.vy * r_;
    }
    b.vx = Math.max(-2600, Math.min(2600, b.vx));
    b.vy = Math.max(-2600, Math.min(2600, b.vy));
    b.w += (3.4 + 6 * b.rest) * (ta * (1 - b.rest) - b.a) * (1 + 1.5 * (b.a / T) ** 2) * dt - b.w * (c + b.rest * 4 * dt);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += b.w * dt;
    for (const [q, w, L] of [["x", "vx", W / 2], ["y", "vy", innerHeight / 2], ["a", "w", T]]) if (Math.abs(b[q]) > L) {
      b[q] = Math.sign(b[q]) * L;
      if (b[w] * b[q] > 0) b[w] *= -0.3;
    }
  }
  function add(el, o = {}) {
    const b = { el, float: true, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, lag: 1, up: 0, rest: 0, px: rnd(13, 17), py: rnd(10, 13), pa: rnd(8, 11), fx: rnd(0, TAU), fy: rnd(0, TAU), fa: rnd(0, TAU), ...o };
    bodies.push(b);
    see.observe(el);
    awake = true;
    return b;
  }
  function drop(b) {
    const i = bodies.indexOf(b);
    if (i >= 0) bodies.splice(i, 1);
    see.unobserve(b.el);
    near.delete(b.el);
  }
  function moor(b, dt) {
    const narrow = W < 760, Lx = narrow ? 7 : 24, Ly = narrow ? 8 : 11, c = 1 - Math.exp(-dt * 0.9);
    const tx = Lx * 0.3 * Math.sin(TAU * clock / b.px + b.fx), ty = Ly * 0.42 * Math.sin(TAU * clock / b.py + b.fy), T = Math.min(narrow ? TILT * 0.6 : TILT, (narrow ? 34 : 76) / (b.bh / 2), X ? 30 / (b.bw / 2) : 1), ta = T * (0.2 * Math.sin(TAU * clock / b.pa + b.fa) + 0.09 * Math.sin(TAU * clock * 2.7 / b.pa + b.fx));
    const pull = (d, t, L) => K0 * (t - d) * (1 + 5 * (d / L) ** 2);
    const s = K0 * Ly * 0.8 * b.lag * Math.tanh(sv / 1400);
    b.vx += pull(b.x, tx, Lx) * dt + (X ? s * dt : 0) - b.vx * c;
    b.vy += pull(b.y, ty, Ly) * dt + (X ? 0 : s * dt) - b.vy * c;
    b.w += 3.4 * (ta - b.a) * (1 + 1.5 * (b.a / T) ** 2) * dt - b.w * 0.3 * c;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += b.w * dt;
    for (const [q, w, L] of [["x", "vx", Lx], ["y", "vy", Ly], ["a", "w", T]]) if (Math.abs(b[q]) > L) {
      b[q] = Math.sign(b[q]) * L;
      if (b[w] * b[q] > 0) b[w] = 0;
    }
  }
  function tow(b, x, y, dt) {
    const lim = (q) => Math.abs(q) < 2 ? 0 : Math.max(-900, Math.min(900, q)), on = b.wx != null && dt > 0 && dt < 0.2;
    b.vx = on ? lim((x - b.wx) / dt) : 0;
    b.vy = on ? lim((y - b.wy) / dt) : 0;
    b.wx = x;
    b.wy = y;
    if (b.vx || b.vy) awake = true;
  }
  function hold(b, dt) {
    if (b.roam && b.up < 0.5) return;
    const [bx, by] = at(b.cx, b.cy), i0 = Math.max(1, Math.ceil((bx - b.bw / 2) / H + 0.5)), i1 = Math.min(N, Math.floor((bx + b.bw / 2) / H + 0.5)), j0 = Math.max(1, Math.ceil((by - b.bh / 2) / H + 0.5)), j1 = Math.min(M, Math.floor((by + b.bh / 2) / H + 0.5));
    const k = 1 - Math.exp(-dt / 0.1), Ux = (b.vx || 0) / H, Uy = (b.vy || 0) / H, w = b.w || 0, ci = bx / H + 0.5, cj = by / H + 0.5;
    let fx = 0, fy = 0, tq = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = IX(i, j), rx = i - ci, ry = j - cj, du = (Ux - w * ry - u[q]) * k, dv = (Uy + w * rx - v[q]) * k;
      u[q] += du;
      v[q] += dv;
      fx += du;
      fy += dv;
      tq += rx * dv - ry * du;
    }
    if (!b.float) return;
    const n = b.bw * b.bh / (H * H), I = n * (b.bw * b.bw + b.bh * b.bh) / (12 * H * H);
    const ms = b.roam ? 7 : MASS;
    b.vx -= fx * H / (n * ms);
    b.vy -= fy * H / (n * ms);
    b.w -= tq * 3 / (I * ms);
  }
  const blocks = [];
  function split(el) {
    const T = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (T.nextNode()) nodes.push(T.currentNode);
    const fine = parseFloat(getComputedStyle(el).fontSize) >= 26, mk = (t, c) => {
      const i = document.createElement("i");
      i.className = c;
      if (t) i.textContent = t;
      return i;
    }, out = [];
    if (fine) {
      el.setAttribute("aria-label", el.textContent);
      el.setAttribute("role", el.tagName === "H1" ? "heading" : "text");
      if (el.tagName === "H1") el.setAttribute("aria-level", 1);
    }
    for (const n of nodes) {
      const f = document.createDocumentFragment();
      for (const m of n.textContent.matchAll(/\s+|[^\s-]+-?|-/g)) {
        if (/^\s/.test(m[0])) {
          f.append(m[0]);
          continue;
        }
        if (!fine) {
          const i = mk(m[0], "w");
          f.append(i);
          out.push(i);
          continue;
        }
        const g = mk("", "ww");
        g.setAttribute("aria-hidden", "true");
        for (const ch of m[0]) {
          const i = mk(ch, "w");
          g.append(i);
          out.push(i);
        }
        f.append(g);
      }
      n.replaceWith(f);
    }
    return out.map((el2) => ({ el: el2, x: 0, y: 0, a: 0, kx: 0, ky: 0, ka: 0 }));
  }
  function measure(B) {
    for (const q of B.words) {
      q.el.style.transform = "";
      q.x = q.y = q.a = q.kx = q.ky = q.ka = 0;
      q.on = false;
    }
    const r = B.el.getBoundingClientRect();
    for (const q of B.words) {
      const s = q.el.getBoundingClientRect();
      q.ox = s.left + s.width / 2 - r.left;
      q.oy = s.top + s.height / 2 - r.top;
      q.w = s.width;
      q.h = s.height;
    }
    const m = new DOMMatrix(getComputedStyle(B.el).transform);
    B.up = Math.abs(m.b) > 0.5;
  }
  function rewrap(el) {
    let B = blocks.find((b) => b.el === el);
    if (!B) {
      B = { el };
      blocks.push(B);
      see.observe(el);
    }
    B.words = split(el);
    measure(B);
    awake = true;
  }
  const css = document.createElement("style");
  css.textContent = "i.w,i.ww{display:inline-block;font-style:normal;white-space:pre}";
  document.head.appendChild(css);
  const TINT = [[176, 112, 122], [196, 140, 116], [150, 132, 178], [120, 150, 178], [198, 170, 112], [204, 160, 168]], LEAF = [[127, 154, 132], [116, 146, 138], [142, 160, 122]], pick = (a) => a[Math.random() * a.length | 0];
  let plants = [], sown = new Set();
  function grow() {
    plants = [];
    sown = new Set();
    for (const el of $(pond)) see.observe(el);
  }
  function sow() {
    const fresh = $(pond).filter((el) => near.has(el) && !sown.has(el) && [...el.querySelectorAll("img")].every((i) => i.complete));
    if (!fresh.length) return;
    const text = [...$(words), ...$(clear)].map((e) => e.getBoundingClientRect()), solid = bodies.map((b) => b.el.getBoundingClientRect()), small = W < 760;
    const far = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    const open = (x, y, R, gap) => text.every((r) => far(r, x, y) > R * 1.12) && solid.every((r) => far(r, x, y) > gap) && plants.every((q) => q.x === null || Math.hypot(q.x + bx0 - x, q.y + by0 - y) > (q.R + R) * 0.8);
    for (const el of fresh) {
      sown.add(el);
      const r = el.getBoundingClientRect(), x0 = X ? r.left : 0, x1 = X ? r.right : W, y0 = X ? wr.top + 34 : r.top, y1 = X ? wr.top + Math.min(Hh, wr.height) - 34 : r.bottom;
      const put2 = (x, y, R, kind) => plants.push(Object.assign(
        {
          el,
          kind,
          R,
          fx: (x - r.left) / (r.width || 1),
          fy: (y - r.top) / (r.height || 1),
          x: x - bx0,
          y: y - by0,
          lx: null,
          vx: 0,
          vy: 0,
          s: rnd(0, TAU),
          w: 0,
          a: rnd(-0.36, 0.36),
          b: rnd(-0.36, 0.36),
          ra: 0,
          rb: 0,
          va: 0,
          vb: 0,
          ph: rnd(0, TAU),
          pr: rnd(5, 9),
          o: 0.06,
          vo: 0
        },
        kind === "pad" ? { c: pick(LEAF), rim: Array.from({ length: 11 + Math.random() * 4 | 0 }, () => rnd(0.93, 1.04)), cut: rnd(0.28, 0.6), a: rnd(-0.2, 0.2), b: rnd(-0.2, 0.2) } : (() => {
          const lily = Math.random() < 0.5, n = lily ? 7 + Math.random() * 3 | 0 : 5 + Math.random() * 3 | 0;
          return { n, rings: lily ? 3 : 2 + Math.random() * 2 | 0, wide: lily ? rnd(0.56, 0.68) : rnd(0.8, 0.92), cup: rnd(0.07, 0.14), full: Math.random() < 0.18 ? rnd(0.25, 0.4) : rnd(0.72, 1), c: pick(TINT), c2: pick(TINT) };
        })()
      ));
      let want = (x1 - x0) * (y1 - y0) / (W * Hh) * (small ? 2.6 : 2.4);
      want = (want | 0) + (Math.random() < want % 1);
      for (let k = 0, tries = 0; k < want && tries < 60; tries++) {
        const R = rnd(36, 68) * (small ? 0.72 : 1), x = rnd(x0, x1), y = rnd(y0, y1);
        if (!open(x, y, R, 10)) continue;
        put2(x, y, R, "flower");
        k++;
        for (let m = Math.random() * 3.4 | 0, a = rnd(0, TAU); m > 0; m--, a += rnd(1.4, 2.6)) {
          const r2 = R * rnd(0.5, 0.95), d = (R + r2) * rnd(0.84, 1.02), px = x + d * Math.cos(a), py = y + d * Math.sin(a);
          if (px > 0 && px < 1e6 && open(px, py, r2, 0)) put2(px, py, r2, "pad");
        }
      }
    }
    plants.sort((a, b) => (a.kind === "flower") - (b.kind === "flower"));
  }
  function resettle() {
    const text = [...$(words), ...$(clear)].map((e) => e.getBoundingClientRect()), solid = bodies.map((b) => b.el.getBoundingClientRect()), box = new Map(), set = [];
    const far = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    for (const q of [...plants].sort((a, b) => (b.kind === "flower") - (a.kind === "flower"))) {
      let r = box.get(q.el);
      if (!r) box.set(q.el, r = q.el.getBoundingClientRect());
      if (!r.width || !r.height) continue;
      const x = r.left + q.fx * r.width, y = r.top + q.fy * r.height, ok = (x2, y2) => text.every((t) => far(t, x2, y2) > q.R * 1.12) && solid.every((t) => far(t, x2, y2) > (q.kind === "flower" ? 10 : 0)) && set.every((o) => Math.hypot(o.x - x2, o.y - y2) > (o.R + q.R) * 0.8);
      let hit = ok(x, y) ? [x, y] : null;
      for (let k = 1; !hit && k < 90; k++) {
        const a = k * 2.39996 + q.ph, d = 26 * Math.sqrt(k), X_ = x + d * Math.cos(a), Y_ = y + d * Math.sin(a);
        if ((X || X_ > 0 && X_ < W) && (!X || Y_ > wr.top + 20 && Y_ < wr.top + Hh - 20) && ok(X_, Y_)) hit = [X_, Y_];
      }
      q.lx = null;
      q.gone = !hit;
      if (hit) {
        q.fx = (hit[0] - r.left) / r.width;
        q.fy = (hit[1] - r.top) / r.height;
        set.push({ x: hit[0], y: hit[1], R: q.R });
      }
    }
  }
  function drift(dt) {
    if (pond) sow();
    const rects = new Map();
    let any = false;
    const signs = wander ? [...$(words), ...$(ink)].map((e) => e.getBoundingClientRect()) : [], out = wander && wander !== "room" ? 170 + Math.min(W, Hh) * 0.3 : 130, room = wander === "room";
    for (const q of plants) {
      if (!near.has(q.el)) {
        q.x = q.lx = null;
        continue;
      }
      let r = rects.get(q.el);
      if (!r) rects.set(q.el, r = q.el.getBoundingClientRect());
      const hx = r.left + q.fx * r.width - bx0, hy = r.top + q.fy * r.height - by0;
      q.on = X ? Math.abs(hx + bx0 - W / 2) < W / 2 + out : Math.abs(hy + by0 - Hh / 2) < Hh / 2 + out;
      if (!q.on) {
        q.x = q.lx = null;
        continue;
      }
      any = true;
      if (q.x === null) {
        q.x = hx;
        q.y = hy;
        q.vx = q.vy = 0;
      }
      if (still) {
        q.o = q.full || 1;
        q.f = q.gone ? 0 : 1;
        continue;
      }
      if (q.lx !== null) {
        const g = wander ? 0.88 : 0.72;
        q.x += (hx - q.lx) * g;
        q.y += (hy - q.ly) * g;
      }
      q.lx = hx;
      q.ly = hy;
      const px = q.x - (X ? O * LINE : 0), py = q.y - (X ? 0 : O * LINE), uc = sample(u, px, py) * H, vc = sample(v, px, py) * H, om = (sample(v, px + H, py) - sample(v, px - H, py) - sample(u, px, py + H) + sample(u, px, py - H)) / 2;
      const kd = 1 - Math.exp(-dt / 0.22), sway = 2.2 * Math.sin(TAU * clock / q.pr + q.ph), d = Math.hypot(hx - q.x, hy - q.y), k = wander ? 0.16 : Math.min(0.55 * (1 + (d / 60) ** 2), 1500 / (d + 1)), ax = (uc - q.vx) * kd, ay = (vc - q.vy) * kd;
      if (wander) {
        const g = Math.min(W, Hh) * 0.3, t = TAU * clock / (q.pr * 13), X_ = q.x + bx0, Y_ = q.y + by0;
        let gx = k * g * Math.sin(t + q.ph), gy = k * g * Math.sin(t * 0.77 + q.ph * 2.3);
        if (room || !X) gx += 1.2 * (Math.max(0, q.R * 0.4 - X_) - Math.max(0, X_ - W + q.R * 0.4));
        if (room || X) gy += 1.2 * (Math.max(0, q.R * 0.4 - Y_) - Math.max(0, Y_ - innerHeight + q.R * 0.4));
        for (const o of plants) if (o !== q && o.x !== null) {
          const dx = q.x - o.x, dy = q.y - o.y, m = (q.R + o.R) * 0.84, e = Math.hypot(dx, dy) || 1;
          if (e < m) {
            gx += dx / e * (m - e) * 1.1;
            gy += dy / e * (m - e) * 1.1;
          }
        }
        for (const s of signs) {
          const cx_ = Math.max(s.left, Math.min(X_, s.right)), cy_ = Math.max(s.top, Math.min(Y_, s.bottom)), dx = X_ - cx_, dy = Y_ - cy_, e = Math.hypot(dx, dy);
          if (e < q.R) {
            const f = (q.R - e) * 1.1;
            gx += (e ? dx / e : 1) * f;
            gy += (e ? dy / e : 1) * f;
          }
        }
        if (!room) {
          for (const b of bodies) if (b.live) {
            const dx = X_ - b.cx, dy = Y_ - b.cy, ix = b.bw / 2 + q.R * 0.5 - Math.abs(dx), iy = b.bh / 2 + q.R * 0.5 - Math.abs(dy);
            if (ix > 0 && iy > 0) {
              if (ix < iy) gx += (dx < 0 ? -1 : 1) * 34;
              else gy += (dy < 0 ? -1 : 1) * 34;
            }
          }
        }
        q.vx += gx * dt;
        q.vy += gy * dt;
      }
      q.vx += ax + (k * (hx - q.x) + sway) * dt;
      q.vy += ay + (k * (hy - q.y) + sway * 0.6) * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.w += (om * 0.5 - q.w) * (1 - Math.exp(-dt / 0.5));
      q.s += (q.w + 0.035 * Math.sin(q.ph)) * dt;
      q.va += (ay * 0.055 / dt * 0.12 - 9 * q.ra - 1.7 * q.va) * dt;
      q.vb += (ax * 0.055 / dt * 0.12 - 9 * q.rb - 1.7 * q.vb) * dt;
      q.ra = Math.max(-0.6, Math.min(0.6, q.ra + q.va * dt));
      q.rb = Math.max(-0.6, Math.min(0.6, q.rb + q.vb * dt));
      q.f = (q.f ?? 1) + ((q.gone ? 0 : 1) - (q.f ?? 1)) * (1 - Math.exp(-dt / 0.45));
      if (q.kind === "flower") {
        const to = Math.min(1.12, q.full + 0.05 * Math.sin(TAU * clock / (q.pr * 1.6) + q.ph) + Math.min(0.2, Math.hypot(uc, vc) * 16e-4));
        q.vo += (2.6 * (to - q.o) - 2.4 * q.vo) * dt;
        q.o += q.vo * dt;
      }
      if (Math.abs(ax) + Math.abs(ay) > 0.02) {
        const ci = Math.round(px / H + 0.5), cj = Math.round(py / H + 0.5), g = 0.1;
        for (let j = Math.max(1, cj - 2); j <= Math.min(M, cj + 2); j++) for (let i = Math.max(1, ci - 2); i <= Math.min(N, ci + 2); i++) {
          const e = IX(i, j);
          u[e] += (q.vx / H - u[e]) * g;
          v[e] += (q.vy / H - v[e]) * g;
        }
      }
    }
    return any;
  }
  const SUN = [-0.42, -0.55, 0.72];
  function facet(P, c, al, edge) {
    const [a, b, d] = P, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = (Math.hypot(...n) || 1) * (n[2] < 0 ? -1 : 1);
    const lit = Math.max(0, (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / l), m = Math.min(1, 0.1 + 0.62 * lit ** 1.6 + 0.5 * lit ** 26), q = c.map((x) => Math.round(x + (255 - x) * m));
    cx.beginPath();
    P.forEach((p2, i) => cx[i ? "lineTo" : "moveTo"](p2[0], p2[1]));
    cx.closePath();
    cx.fillStyle = `rgba(${q},${al})`;
    cx.fill();
    if (edge) {
      cx.strokeStyle = `rgba(44,42,40,${edge})`;
      cx.stroke();
    }
  }
  let gc = null, gx_, glass = null;
  const PANE = 3;
  const stain = (c) => {
    const m = (c[0] + c[1] + c[2]) / 3;
    return c.map((x) => Math.max(0, Math.min(255, m + (x - m) * 2.2 - 14)) | 0).join();
  };
  function panes() {
    if (!deep) return;
    const w = Math.ceil(DW / PANE), e = Math.ceil(DH / PANE);
    if (!gc) {
      gc = document.createElement("canvas");
      gx_ = gc.getContext("2d");
    }
    if (gc.width !== w || gc.height !== e) {
      gc.width = w;
      gc.height = e;
    }
    if (gc.at !== O || ++gc.n >= 3 || gc.n !== gc.n) {
      gc.n = 0;
      gc.at = O;
      gx_.setTransform(1, 0, 0, 1, 0, 0);
      gx_.globalCompositeOperation = "source-over";
      gx_.clearRect(0, 0, w, e);
      gx_.setTransform(1 / PANE, 0, 0, 1 / PANE, 0, 0);
      gx_.globalCompositeOperation = "multiply";
      glass = gx_;
      for (const q of plants) if (q.on && q.x !== null && near.has(q.el)) {
        gx_.globalAlpha = Math.max(0, Math.min(1, q.o * 1.4)) * (q.f ?? 1);
        bloomDraw(q);
      }
      glass = null;
    }
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = "high";
    cx.globalAlpha = 0.8;
    for (const q of plants) if (q.on && q.x !== null && near.has(q.el)) {
      const a = q.R * 1.5, x0 = Math.max(0, Math.floor((q.x - (X ? O * LINE : 0) - a) / PANE)), y0 = Math.max(0, Math.floor((q.y - (X ? 0 : O * LINE) - a) / PANE)), bw = Math.min(w - x0, Math.ceil((2 * a + DEEP) / PANE)), bh = Math.min(e - y0, Math.ceil((2 * a + DEEP) / PANE));
      if (bw > 0 && bh > 0) q.floor = [x0, y0, x0 + bw, y0 + bh];
      else q.floor = null;
    }
    const F = plants.filter((q) => q.on && q.floor && near.has(q.el)).map((q) => q.floor.slice());
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j];
      if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) {
        F[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
        F.splice(j, 1);
        j = i;
      }
    }
    for (const [a, b, c, d] of F) cx.drawImage(gc, a, b, c - a, d - b, a * PANE, b * PANE, (c - a) * PANE, (d - b) * PANE);
    cx.globalAlpha = 1;
  }
  const pane = (P, c, al) => {
    glass.beginPath();
    P.forEach((a, i) => glass[i ? "lineTo" : "moveTo"](a[0], a[1]));
    glass.closePath();
    glass.fillStyle = `rgba(${stain(c)},${al})`;
    glass.fill();
    glass.strokeStyle = "rgba(60,52,54,.13)";
    glass.lineWidth = 1.2;
    glass.stroke();
  };
  function bloomDraw(q) {
    const X0 = q.x - (X ? O * LINE : 0), Y0 = q.y - (X ? 0 : O * LINE), R = q.R, cs = Math.cos(q.s), sn = Math.sin(q.s), A = q.a + q.ra, B = q.b + q.rb, ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B);
    const V = (x, y, z) => {
      const x1 = x * cs - y * sn, y1 = x * sn + y * cs, y2 = y1 * ca - z * sa, z2 = y1 * sa + z * ca, x3 = x1 * cb + z2 * sb, z3 = z2 * cb - x1 * sb, f = 4 / (4 - z3);
      if (glass) {
        const px = X0 + x3 * R, py = Y0 + y2 * R, D = DEEP * 0.5 + z3 * R * 0.45, g = (a, b, c, d) => h && h.length === S ? Math.max(-1, Math.min(1, (sample(h, px + a, py + b) - sample(h, px + c, py + d)) * 0.5)) : 0;
        return [px + D * (LX + g(H, 0, -H, 0) * 0.55), py + D * (LY + g(0, H, 0, -H) * 0.55), z3 * R];
      }
      return [X0 + x3 * R * f, Y0 + y2 * R * f, z3 * R];
    };
    if (!deep) {
      const g = cx.createRadialGradient(X0 + R * 0.1, Y0 + R * 0.16, R * 0.2, X0 + R * 0.1, Y0 + R * 0.16, R * 1.12);
      g.addColorStop(0, "rgba(44,42,40,.12)");
      g.addColorStop(1, "rgba(44,42,40,0)");
      cx.fillStyle = g;
      cx.fillRect(X0 - R * 1.3, Y0 - R * 1.2, R * 2.7, R * 2.7);
    }
    cx.lineWidth = 0.75;
    cx.lineJoin = "round";
    if (q.kind === "pad") {
      const n = q.rim.length, c = V(0, 0, -0.03), at_ = (i) => {
        const a = q.cut / 2 + (TAU - q.cut) * i / (n - 1);
        return V(q.rim[i] * Math.cos(a), q.rim[i] * Math.sin(a), 0.05 + 0.03 * (i % 2));
      }, rim = q.rim.map((_, i) => at_(i));
      if (glass) {
        for (let i = 0; i < n - 1; i++) pane([c, rim[i], rim[i + 1]], q.c.map((x) => x - 34), i % 2 ? 0.42 : 0.34);
        return;
      }
      for (let i = 0; i < n - 1; i++) facet([c, rim[i], rim[i + 1]], q.c, 0.66, 0.13);
      cx.beginPath();
      cx.moveTo(c[0], c[1]);
      for (const p2 of rim) cx.lineTo(p2[0], p2[1]);
      cx.closePath();
      cx.strokeStyle = "rgba(44,42,40,.42)";
      cx.stroke();
      return;
    }
    const L = [], nr = q.rings;
    for (let r = 0; r < nr; r++) {
      const k = nr > 1 ? r / (nr - 1) : 0, el = 1.36 + (0.1 + 0.92 * k - 1.36) * q.o, len = 1 - 0.4 * k, hw = len * q.wide * Math.sin(Math.PI / q.n) * 1.15, col = q.c.map((x, i) => x + (q.c2[i] - x) * k * 0.7);
      const e1 = el + 0.26, e2 = el - 0.12, m = 0.5 * len, mr = 0.08 + m * Math.cos(e1), mz = m * Math.sin(e1), tr = mr + m * Math.cos(e2), tz = mz + m * Math.sin(e2), u_ = q.cup * len, side = (f, h2) => {
        const r_ = f <= 0.5 ? 0.08 + (mr - 0.08) * f * 2 : mr + (tr - mr) * (f * 2 - 1), z_ = f <= 0.5 ? mz * f * 2 : mz + (tz - mz) * (f * 2 - 1);
        return [r_ - u_ * h2 * Math.sin(el), z_ + u_ * h2 * Math.cos(el)];
      }, [r1, z1] = side(0.4, 0.9), [r2, z2] = side(0.68, 0.9);
      for (let i = 0; i < q.n; i++) {
        const a = (i + r % 2 / 2) / q.n * TAU, c = Math.cos(a), s = Math.sin(a), P = (rho, tau, z) => V(rho * c - tau * s, rho * s + tau * c, z);
        const b = P(0.08, 0, 0), mid = P(mr, 0, mz), tip = P(tr, 0, tz), out = [b, P(r1, -hw * 0.84, z1), P(r2, -hw * 0.7, z2), tip, P(r2, hw * 0.7, z2), P(r1, hw * 0.84, z1)];
        L.push({ z: mid[2], out, mid, col, k });
      }
    }
    L.push({ z: 0.1 * R, pod: true });
    L.sort((a, b) => a.z - b.z);
    if (glass) {
      for (const p2 of L) if (!p2.pod) {
        pane(p2.out.slice(0, 4), p2.col, 0.25);
        pane([p2.out[3], p2.out[4], p2.out[5], p2.out[0]], p2.col, 0.19);
      }
      return;
    }
    for (const p2 of L) {
      if (p2.pod) {
        const top = V(0, 0, 0.2), ring2 = Array.from({ length: 6 }, (_, i) => V(0.13 * Math.cos(i * TAU / 6), 0.13 * Math.sin(i * TAU / 6), 0.08));
        ring2.forEach((a, i) => facet([top, a, ring2[(i + 1) % 6]], [190, 156, 84], 0.92, 0.3));
        continue;
      }
      p2.out.forEach((a, i) => facet([a, p2.out[(i + 1) % 6], p2.mid], p2.col, 0.84));
      cx.beginPath();
      for (const a of p2.out) {
        cx.moveTo(a[0], a[1]);
        cx.lineTo(p2.mid[0], p2.mid[1]);
      }
      cx.strokeStyle = "rgba(44,42,40,.12)";
      cx.stroke();
      cx.beginPath();
      p2.out.forEach((a, i) => cx[i ? "lineTo" : "moveTo"](a[0], a[1]));
      cx.closePath();
      cx.strokeStyle = "rgba(44,42,40,.46)";
      cx.stroke();
    }
  }
  const inks = [];
  function spill() {
    for (const el of $(ink)) {
      let I = inks.find((i) => i.el === el);
      if (!I) inks.push(I = { el });
      see.observe(el);
      el.style.color = "";
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(), pad = 8, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }), f = 2, w = Math.ceil(r.width) + pad * 2, h2 = Math.ceil(r.height) + pad * 2;
      c.width = w * f;
      c.height = h2 * f;
      g.scale(f, f);
      g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const up = g.measureText("x").fontBoundingBoxAscent;
      const T = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), R = document.createRange();
      while (T.nextNode()) for (const m of T.currentNode.textContent.matchAll(/\S+/g)) {
        R.setStart(T.currentNode, m.index);
        R.setEnd(T.currentNode, m.index + m[0].length);
        const b = R.getBoundingClientRect();
        g.fillText(m[0], b.left - r.left + pad, b.top - r.top + pad + up);
      }
      const px = g.getImageData(0, 0, c.width, c.height).data, G = [];
      let n = 0;
      for (let k = 3; k < px.length; k += 4) if (px[k] > 50) n++;
      const s = n > 15e3 ? 1.5 : 1;
      for (let y = 0; y < c.height; y += s) for (let x = 0; x < c.width; x += s) {
        const a = px[((y | 0) * c.width + (x | 0)) * 4 + 3];
        if (a > 50) G.push({ ox: x / f - pad, oy: y / f - pad, x: 0, y: 0, t: 9, a: a / 255 });
      }
      Object.assign(I, { G, size: s / f * 1.12, up: false, busy: false, col: cs.color.match(/[\d.]+/g).slice(0, 3).join() });
    }
  }
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2;
  function carryInk(dt) {
    let busy = false;
    for (const I of inks) {
      if (!near.has(I.el)) {
        if (I.up) {
          for (const q of I.G) q.x = q.y = 0, q.t = 9;
          I.el.style.color = "";
          I.up = I.busy = false;
        }
        continue;
      }
      const r = I.el.getBoundingClientRect(), [bx, by] = at(r.left, r.top);
      I.bx = bx;
      I.by = by;
      I.busy = false;
      const back = 1 - Math.exp(-dt / 0.8);
      for (const q of I.G) {
        const px = bx + q.ox + q.x, py = by + q.oy + q.y, k = IX(Math.max(1, Math.min(N, Math.round(px / H + 0.5))), Math.max(1, Math.min(M, Math.round(py / H + 0.5)))), s = Math.abs(u[k]) + Math.abs(v[k]);
        if (s > 0.45) {
          const e = 3.4 * Math.sqrt(Math.min(s, 30) * dt);
          q.t = 0;
          q.x += sample(u, px, py) * H * dt + gauss() * e;
          q.y += sample(v, px, py) * H * dt + gauss() * e;
        } else q.t += dt;
        if (q.x || q.y) {
          const m = back * Math.min(1, Math.max(0, (q.t - 1) / 2.6)) ** 2;
          q.x -= q.x * m;
          q.y -= q.y * m;
          if (Math.abs(q.x) + Math.abs(q.y) < 0.12 && !(s > 0.45)) q.x = q.y = 0;
          else I.busy = true;
        }
      }
      if (I.busy !== I.up) {
        I.up = I.busy;
        I.el.style.color = I.up ? "transparent" : "";
      }
      busy ||= I.busy;
    }
    return busy;
  }
  function drawInk() {
    for (const I of inks) {
      if (!I.up) continue;
      const B = [[], [], [], [], [], []];
      for (const q of I.G) {
        const d2 = q.x * q.x + q.y * q.y, a = q.a * (0.1 + 0.9 / (1 + d2 / 1500));
        B[Math.min(5, a * 6 | 0)].push(q);
      }
      B.forEach((L, i) => {
        cx.fillStyle = `rgba(${I.col},${(i + 0.75) / 6})`;
        for (const q of L) cx.fillRect(I.bx + q.ox + q.x, I.by + q.oy + q.y, I.size, I.size);
      });
    }
  }
  let awake = true;
  function step(dt) {
    u0.set(u);
    v0.set(v);
    advect(1, u, u0, dt);
    advect(2, v, v0, dt);
    for (const b of bodies) if (b.live) hold(b, dt);
    project();
    const damp = Math.exp(-dt * 0.9), kl = 1 - Math.exp(-dt / 0.55);
    let fast = 0, far = 0;
    for (let k = 0; k < S; k++) {
      u[k] *= damp;
      v[k] *= damp;
      const m = Math.abs(u[k]) + Math.abs(v[k]);
      if (m > fast) fast = m;
    }
    for (const g of [hl, vl]) for (let j = 0, k = 0; j < g.r; j++) for (let i = 0; i < g.c; i++, k++) {
      const px = i * g.sx + g.dx[k], py = j * g.sy + g.dy[k];
      g.dx[k] = (g.dx[k] + sample(u, px, py) * H * dt) * (1 - kl);
      g.dy[k] = (g.dy[k] + sample(v, px, py) * H * dt) * (1 - kl);
      far = Math.max(far, Math.abs(g.dx[k]), Math.abs(g.dy[k]));
    }
    return fast > 0.02 || far > 0.05;
  }
  const trail = (q) => 13 * Math.tanh(q / 160);
  function carryWords(dt) {
    const fade = Math.exp(-dt / 0.7), kick = 70 * Math.sqrt(dt);
    let busy = false;
    for (const B of blocks) {
      if (!B.r) continue;
      const [bx, by] = at(B.r.left, B.r.top), fine = B.words.length && B.words[0].el.parentNode.className === "ww";
      let hot = 0;
      B.on = false;
      for (const q of B.words) {
        const px = bx + q.ox + q.x, py = by + q.oy + q.y, uc = sample(u, px, py), vc = sample(v, px, py);
        if (!q.on && !q.kx && !q.ky && !B.vx && !B.vy && Math.abs(uc) + Math.abs(vc) < 0.04) continue;
        const om = (sample(v, px + H, py) - sample(v, px - H, py) - sample(u, px, py + H) + sample(u, px, py - H)) / 2;
        const g = Math.min(1, Math.max(0, Math.hypot(uc, vc) * H - 5) / 45), flow = fine ? 0.8 : 0.6, top = fine ? 0.3 : 0.5, kw = (1 - Math.exp(-dt / 1.6)) * (0.8 + 1.4 * (1 - g));
        hot = Math.max(hot, g);
        if (!fine) {
          q.kx = q.kx * fade + gauss() * g * kick;
          q.ky = q.ky * fade + gauss() * g * kick;
          q.ka = q.ka * fade + gauss() * g * kick * 0.016;
          if (Math.abs(q.kx) + Math.abs(q.ky) < 0.3) q.kx = q.ky = q.ka = 0;
        }
        q.x += (uc * H * flow - trail(B.vx) + q.kx) * dt - q.x * kw;
        q.y += (vc * H * flow - trail(B.vy) + q.ky) * dt - q.y * kw;
        q.a = Math.max(-top, Math.min(top, q.a + (om * 0.35 + q.ka) * dt - q.a * kw));
        q.on = Math.abs(q.x) + Math.abs(q.y) > 0.06 || Math.abs(q.a) > 2e-3 || !!q.kx;
        B.on ||= q.on;
      }
      if (hot && !fine && !B.up) {
        const L = B.words, m = Math.min(0.5, 7 * dt) * hot;
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
          const a = L[i], b = L[j], dx = b.ox + b.x - a.ox - a.x, dy = b.oy + b.y - a.oy - a.y;
          const ox = (a.w + b.w) * 0.48 - Math.abs(dx), oy = (a.h + b.h) * 0.4 - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          if (ox < oy) {
            const s = (dx < 0 ? -1 : 1) * ox * m;
            a.x -= s;
            b.x += s;
          } else {
            const s = (dy < 0 ? -1 : 1) * oy * m;
            a.y -= s;
            b.y += s;
          }
          a.on = b.on = true;
        }
      }
      for (const q of B.words) {
        if (!q.on) {
          if (q.x || q.y || q.a || q.el.style.transform) {
            q.x = q.y = q.a = 0;
            q.el.style.transform = "";
          }
          continue;
        }
        busy = true;
        q.el.style.transform = `translate(${(B.up ? -q.y : q.x).toFixed(2)}px,${(B.up ? q.x : q.y).toFixed(2)}px) rotate(${q.a.toFixed(4)}rad)`;
      }
    }
    return busy;
  }
  let h = null, hv, li, lc, lx;
  const DEEP = 46, LX = 0.42, LY = 0.78, SOFT = 15;
  const FRINGE = 4, bend = (n) => 1 - 1 / n, INDEX = [1.331, 1.335, 1.343].map((n) => 1 + FRINGE * (bend(n) / bend(1.335) - 1)), DRINK = [1.1, 1, 0.93];
  const SWELL = [[210, 0.35, 0.3], [163, 1.52, 0.3], [131, 2.45, 0.27], [109, 0.95, 0.25], [92, 2.02, 0.22], [151, 2.95, 0.24]].map(([len, dir, b], i) => {
    const k = Math.PI * 2 / len;
    return { kx: k * Math.cos(dir), ky: k * Math.sin(dir), w: 3.3 * Math.sqrt(k) * (i % 2 ? 1 : -1), ph: i * 1.7, b, dx: b / k * Math.cos(dir), dy: b / k * Math.sin(dir), xx: b * Math.cos(dir) ** 2, yy: b * Math.sin(dir) ** 2, xy: b * Math.cos(dir) * Math.sin(dir) };
  });
  const SIN = Float32Array.from({ length: 1024 }, (_, i) => Math.sin(i / 1024 * Math.PI * 2)), TO = 1024 / (Math.PI * 2), sin_ = (a) => SIN[a * TO & 1023], cos_ = (a) => SIN[a * TO + 256 & 1023];
  const FLOOR = 2.4, HELD = 0.1;
  let sx_ = null, sy_ = null, sun_ = null, dp_ = null, dn = 0;
  const rgb = (s) => {
    const m = /^#(..)(..)(..)$/.exec((s || "").trim());
    return m ? m.slice(1).map((q) => parseInt(q, 16)) : [44, 42, 40];
  };
  function waves(dt) {
    const w = N + 2, n = 2, d = dt / n, c2 = 24 * 24;
    for (let k = 0; k < S; k++) hv[k] += 2 * Math.tanh(div[k] / 2) * dt * 34;
    for (let q = 0; q < n; q++) {
      for (let j = 1; j <= M; j++) for (let i = 1, k = 1 + w * j; i <= N; i++, k++) hv[k] += d * (c2 * (h[k - 1] + h[k + 1] + h[k - w] + h[k + w] - 4 * h[k]) * 0.25 - 1.5 * hv[k] - 5 * h[k]);
      for (let k = 0; k < S; k++) h[k] += d * hv[k];
      bnd(0, h);
    }
  }
  const glow = (e, tr, qd, lp) => {
    let j = 1 + e * tr + e * e * qd;
    if (j < 0) j = -j;
    const c = lp + ((j < 0.3125 ? 3.2 : 1 / j) - 1) * 0.62;
    return c < -1 ? -1 : c > 1.6 ? 1.6 : c;
  };
  function light() {
    if (!deep) return;
    if (!h || h.length !== S) {
      h = new Float32Array(S);
      hv = new Float32Array(S);
      lc = document.createElement("canvas");
      lc.width = N;
      lc.height = M;
      lx = lc.getContext("2d");
      li = lx.createImageData(N, M);
      sx_ = new Float32Array(S);
      sy_ = new Float32Array(S);
      sun_ = new Float32Array(S);
      dp_ = new Float32Array(S).fill(1);
      dn = 0;
    }
    const w = N + 2, D = li.data, T = clock, base = tone.shade ?? 0.064, drink = tone.drink ?? DRINK, gold = tone.sun ?? 0, wash = tone.wash ?? 0, dark = tone.ink ?? [40, 44, 50], B = [], fall = tone.fall ?? DEEP, soft = tone.soft ?? SOFT, cast = tone.cast ?? 0.25;
    if (depth && dn++ % 6 === 0) {
      const f = depth(at, T);
      for (let j = 1; j <= M; j++) for (let i = 1; i <= N; i++) dp_[i + w * j] = f((i - 0.5) * H, (j - 0.5) * H);
    }
    for (const b of bodies) if (b.live) {
      const [x, y] = at(b.cx, b.cy), a = b.a || 0;
      b.tint ??= rgb(getComputedStyle(b.el).getPropertyValue("--lit"));
      B.push([x, y, Math.cos(a), Math.sin(a), b.bw / 2, b.bh / 2, b.tint, b.el.shade ?? 1]);
    }
    for (const q of SWELL) q.at = q.w * T + q.ph;
    for (let j = 1, z = 0; j <= M; j++) for (let i = 1; i <= N; i++, z += 4) {
      const k = i + w * j, X0 = (i - 0.5) * H, Y0 = (j - 0.5) * H, gx = X0 + (X ? O || 0 : 0) * LINE, gy = Y0 + (X ? 0 : O || 0) * LINE;
      let ux = 0, uy = 0;
      for (let n = 0; n < 6; n++) {
        const q = SWELL[n], c = cos_(q.kx * gx + q.ky * gy + q.at);
        ux += c * q.dx;
        uy += c * q.dy;
      }
      const dp = dp_[k];
      ux *= dp;
      uy *= dp;
      const ax = gx - ux, ay = gy - uy;
      let xx = 0, yy = 0, xy = 0;
      for (let n = 0; n < 6; n++) {
        const q = SWELL[n], c = sin_(q.kx * ax + q.ky * ay + q.at);
        xx -= c * q.xx;
        yy -= c * q.yy;
        xy -= c * q.xy;
      }
      const tr = xx + yy, qd = xx * yy - xy * xy;
      const sx = Math.max(-1.2, Math.min(1.2, (h[k + 1] - h[k - 1]) * 0.5)) * dp + ux * 0.016, sy = Math.max(-1.2, Math.min(1.2, (h[k + w] - h[k - w]) * 0.5)) * dp + uy * 0.016;
      sx_[k] = sx;
      sy_[k] = sy;
      const lap = h[k - 1] + h[k + 1] + h[k - w] + h[k + w] - 4 * h[k], lp = -lap * 3.2 * dp, cau = glow(dp, tr, qd, lp);
      sun_[k] = cau * dp;
      const x = X0 - fall * (LX + sx * 0.55), y = Y0 - fall * (LY + sy * 0.55);
      let sh = 0, C = null;
      for (const b of B) {
        const dx = x - b[0], dy = y - b[1], px = Math.abs(dx * b[2] + dy * b[3]) - b[4], py = Math.abs(dy * b[2] - dx * b[3]) - b[5];
        if (px > soft || py > soft) continue;
        const d = px > 0 && py > 0 ? Math.hypot(px, py) : Math.max(px, py);
        let q = Math.max(0, Math.min(1, (soft - d) / (2 * soft)));
        q = q * q * (3 - 2 * q) * b[7];
        if (q > sh) {
          sh = q;
          C = b[6];
        }
      }
      let R = base * dp * drink[0] * (1 - glow(dp * INDEX[0], tr, qd, lp)), G = base * dp * drink[1] * (1 - cau), U = base * dp * drink[2] * (1 - glow(dp * INDEX[2], tr, qd, lp));
      if (gold && cau > 0) {
        U += gold * cau * dp;
        G += gold * 0.3 * cau * dp;
      }
      if (sh) {
        const a2 = sh * cast * (1 - Math.max(0, cau) * 0.3), m = C ? 0.34 * sh : 0, ink2 = (k0, c) => (1 - (k0 + ((C ? c : k0) - k0) * m) / 255) * a2;
        R += ink2(dark[0], C && C[0]);
        G += ink2(dark[1], C && C[1]);
        U += ink2(dark[2], C && C[2]);
      }
      const a = Math.max(0, Math.min(1, Math.max(R, G, U)));
      if (a > 0) {
        D[z] = 255 * (1 - Math.max(0, R) / a);
        D[z + 1] = 255 * (1 - Math.max(0, G) / a);
        D[z + 2] = 255 * (1 - Math.max(0, U) / a);
      }
      D[z + 3] = a * 255;
      if (wash && cau * dp > 0) {
        let q = Math.min(1, cau * dp / 1.3);
        q = wash * q * q * (3 - 2 * q) * (1 - sh);
        const A = q + a * (1 - q), f = A > 0 ? q / A : 0;
        D[z] += (255 - D[z]) * f;
        D[z + 1] += (255 - D[z + 1]) * f;
        D[z + 2] += (252 - D[z + 2]) * f;
        D[z + 3] = A * 255;
      }
    }
    bnd(0, sx_);
    bnd(0, sy_);
    bnd(0, sun_);
    lx.putImageData(li, 0, 0);
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = "high";
    cx.drawImage(lc, 0, 0, N * H, M * H);
  }
  function draw() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, DW, DH);
    light();
    panes();
    const on = deep && sx_ && sx_.length === S, m = on ? HELD : 1;
    cx.save();
    if (laid) {
      const c = laid(at);
      if (c.r > 0) {
        cx.beginPath();
        cx.rect(0, 0, DW, DH);
        cx.arc(c.x, c.y, c.r, 0, TAU);
        cx.clip("evenodd");
      }
    }
    if (plaid) for (const V of [1, 0]) for (let c = -2, e = (V ? DW : DH) / LINE + 1; c < e; c++) {
      const q = ((c + (V === (X ? 1 : 0) ? O || 0 : 0)) % 6 + 6) % 6, band = (p2, w_, a) => {
        cx.fillStyle = `rgba(136,146,164,${a})`;
        V ? cx.fillRect(p2, 0, w_, DH) : cx.fillRect(0, p2, DW, w_);
      };
      if (q === 0) band(c * LINE, LINE * 2, 0.03);
      if (q === 3) band(c * LINE, LINE * 0.5, 0.025);
      if (q === 4) band(c * LINE + 12, 5, 0.045);
    }
    cx.strokeStyle = plaid ? "rgba(60,76,104,.06)" : "rgba(44,42,40,.085)";
    cx.lineWidth = 1;
    cx.beginPath();
    for (let j = 0; j < hl.r; j++) for (let i = 0; i < hl.c; i++) {
      const k = i + hl.c * j;
      let x = i * STEP + hl.dx[k] * m, y = j * LINE + hl.dy[k] * m;
      if (on) {
        const a = sample(sx_, x, y), b = sample(sy_, x, y);
        x += FLOOR * a;
        y += FLOOR * b;
      }
      cx[i ? "lineTo" : "moveTo"](x, y);
    }
    for (let i = 0; i < vl.c; i++) for (let j = 0; j < vl.r; j++) {
      const k = i + vl.c * j;
      let x = i * LINE + vl.dx[k] * m, y = j * STEP + vl.dy[k] * m;
      if (on) {
        const a = sample(sx_, x, y), b = sample(sy_, x, y);
        x += FLOOR * a;
        y += FLOOR * b;
      }
      cx[j ? "lineTo" : "moveTo"](x, y);
    }
    cx.stroke();
    cx.restore();
    drawInk();
    for (const q of plants) if (q.on && q.x !== null && near.has(q.el) && (q.f ?? 1) > 0.01) {
      cx.globalAlpha = q.f ?? 1;
      bloomDraw(q);
    }
    cx.globalAlpha = 1;
  }
  let last = performance.now();
  function frame(now) {
    if (!still) requestAnimationFrame(frame);
    if (TOUCH && now - last < 27) return;
    const gone = Math.max(1e-3, (now - last) / 1e3), dt = Math.min(0.034, gone);
    last = now;
    follow();
    const s0 = -(X ? bx0 : by0);
    if (last0 !== null && gone > 0) sv += (Math.max(-4e3, Math.min(4e3, (s0 - last0) / gone)) - sv) * (1 - Math.exp(-dt / 0.12));
    last0 = s0;
    for (const B of blocks) {
      B.r = near.has(B.el) ? B.el.getBoundingClientRect() : null;
      if (B.r) tow(B, B.r.left - bx0, B.r.top - by0, gone);
      else B.wx = null;
    }
    for (const b of bodies) if (b.live = near.has(b.el)) {
      const r = b.el.getBoundingClientRect();
      b.cx = r.left + r.width / 2;
      b.cy = r.top + r.height / 2;
      b.bw = b.el.offsetWidth;
      b.bh = b.el.offsetHeight;
      if (!b.float) tow(b, b.cx - bx0, b.cy - by0, gone);
    } else b.wx = null;
    if (still) {
      drift(0);
      draw();
      return;
    }
    stir(dt);
    clock += dt;
    let floats = false;
    for (const b of bodies) if (b.float && b.live) {
      floats = true;
      (b.roam ? roam : moor)(b, dt);
      b.el.style.transform = `translate(${b.x.toFixed(2)}px,${b.y.toFixed(2)}px) rotate(${b.a.toFixed(5)}rad)`;
      if (b.also) b.also.style.transform = b.el.style.transform;
    }
    const alive = drift(dt);
    if (!awake && !floats && !alive) return;
    const a = step(dt);
    if (h && h.length === S) waves(dt);
    const w = carryWords(dt), i = carryInk(dt);
    awake = a || w || i;
    draw();
  }
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    build();
    grow();
    if (!still) spill();
    if (!still) for (const el of $(words)) rewrap(el);
    if (still) {
      addEventListener("scroll", () => frame(performance.now()), { passive: true, capture: true });
    }
    requestAnimationFrame(frame);
  });
  host.addEventListener("load", (e) => {
    const f = e.target.closest?.("figure");
    if (!f || still) return;
    for (const B of blocks) if (f.contains(B.el)) measure(B);
  }, true);
  let rt, was = innerWidth;
  if (!still) setInterval(() => {
    if (W && document.documentElement.clientWidth !== W) {
      was = 0;
      dispatchEvent(new Event("resize"));
    }
  }, 1e3);
  addEventListener("resize", () => {
    if (TOUCH && innerWidth === was) return;
    was = innerWidth;
    clearTimeout(rt);
    rt = setTimeout(() => {
      build();
      blocks.forEach(measure);
      resettle();
      if (!still) spill();
      if (still) requestAnimationFrame(frame);
    }, 150);
  });
  function ring(x, y, r, s) {
    if (still || !hv || hv.length !== S) return;
    const [ax, ay] = at(x, y);
    awake = true;
    for (let j = 1; j <= M; j++) for (let i = 1; i <= N; i++) {
      const d = (Math.hypot((i - 0.5) * H - ax, (j - 0.5) * H - ay) - r) / 15;
      if (d < 3 && d > -3) hv[i + (N + 2) * j] += s * (1 - d * d) * Math.exp(-d * d / 2);
    }
  }
  return { add, drop, ring, still, slip: (px) => {
    slip += px;
  }, get plants() {
    return plants;
  }, rewrap: (el) => still || !blocks.some((b) => b.el === el) ? 0 : rewrap(el), bodies, blocks, get flow() {
    return { u, v, N, M };
  } };
}
