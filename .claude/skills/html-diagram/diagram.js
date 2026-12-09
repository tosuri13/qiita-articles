const edges = [];

function edge(from, to, label, opts = {}) {
  edges.push({ from, to, label, ...opts });
}

function parse(spec) {
  const [id, side] = spec.split(":");
  return { el: document.getElementById(id), side };
}

function rectOf(el, origin) {
  const r = el.getBoundingClientRect();
  return { l: r.left - origin.left, r: r.right - origin.left, t: r.top - origin.top, b: r.bottom - origin.top };
}

function anchorRect(el, origin) {
  const outer = rectOf(el, origin);
  const img = el.classList.contains("node") && el.querySelector("img");
  return img ? { ...rectOf(img, origin), b: outer.b } : outer;
}

function autoSides(a, b) {
  if (b.l >= a.r) return ["r", "l"];
  if (a.l >= b.r) return ["l", "r"];
  if (b.t >= a.b) return ["b", "t"];
  return ["t", "b"];
}

const horizontal = (s) => s === "l" || s === "r";
const cx = (r) => (r.l + r.r) / 2;
const cy = (r) => (r.t + r.b) / 2;

function point(r, side, along) {
  if (side === "l") return [r.l, along ?? cy(r)];
  if (side === "r") return [r.r, along ?? cy(r)];
  if (side === "t") return [along ?? cx(r), r.t];
  return [along ?? cx(r), r.b];
}

function align(lo, hi, centers) {
  return centers.find((c) => c >= lo && c <= hi) ?? (lo + hi) / 2;
}

const area = (r) => (r.r - r.l) * (r.b - r.t);

function route(a, sa, b, sb) {
  const [small, large] = area(a) < area(b) ? [a, b] : [b, a];
  if (horizontal(sa) && horizontal(sb)) {
    const t = Math.max(a.t, b.t);
    const bt = Math.min(a.b, b.b);
    if (bt > t) {
      const y = align(t, bt, [cy(small), cy(large)]);
      return [point(a, sa, y), point(b, sb, y)];
    }
    const p = point(a, sa);
    const q = point(b, sb);
    const m = (p[0] + q[0]) / 2;
    return [p, [m, p[1]], [m, q[1]], q];
  }
  if (!horizontal(sa) && !horizontal(sb)) {
    const l = Math.max(a.l, b.l);
    const r = Math.min(a.r, b.r);
    if (r > l) {
      const x = align(l, r, [cx(small), cx(large)]);
      return [point(a, sa, x), point(b, sb, x)];
    }
    const p = point(a, sa);
    const q = point(b, sb);
    const m = (p[1] + q[1]) / 2;
    return [p, [p[0], m], [q[0], m], q];
  }
  const p = point(a, sa);
  const q = point(b, sb);
  return horizontal(sa) ? [p, [q[0], p[1]], q] : [p, [p[0], q[1]], q];
}

function segRect([x1, y1], [x2, y2]) {
  return { l: Math.min(x1, x2), r: Math.max(x1, x2), t: Math.min(y1, y2), b: Math.max(y1, y2) };
}

const len = ([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const longest = (segs) => segs.reduce((x, y) => (len(y) > len(x) ? y : x));

function hit(a, b, m = 0) {
  return a.l < b.r - m && b.l < a.r - m && a.t < b.b - m && b.t < a.b - m;
}

function draw() {
  const root = document.querySelector(".diagram");
  const origin = root.getBoundingClientRect();
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.classList.add("edges");
  svg.innerHTML =
    '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#000000"/></marker></defs>';
  root.append(svg);

  const drawn = edges.map((e) => {
    const f = parse(e.from);
    const t = parse(e.to);
    const a = anchorRect(f.el, origin);
    const b = anchorRect(t.el, origin);
    const [sa, sb] = autoSides(a, b);
    let pts = route(a, f.side ?? sa, b, t.side ?? sb);
    // 同じ要素の間に複数の線を引くときは、offset で進行方向の右側(負なら左側)へ平行にずらす
    if (e.offset) {
      const normal = (p, q) => [-Math.sign(q[1] - p[1]), Math.sign(q[0] - p[0])];
      const segNormals = pts.slice(1).map((q, i) => normal(pts[i], q));
      pts = pts.map(([x, y], i) => {
        const ns_ = [segNormals[i - 1], segNormals[i]].filter(Boolean);
        const dx = ns_.find((n) => n[0])?.[0] ?? 0;
        const dy = ns_.find((n) => n[1])?.[1] ?? 0;
        return [x + dx * e.offset, y + dy * e.offset];
      });
    }
    const line = document.createElementNS(ns, "polyline");
    line.setAttribute("points", pts.map((p) => p.join(",")).join(" "));
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", "#000000");
    line.setAttribute("stroke-width", "2");
    line.setAttribute("marker-end", "url(#arrow)");
    if (e.both) line.setAttribute("marker-start", "url(#arrow)");
    if (e.dash) line.setAttribute("stroke-dasharray", "6 4");
    svg.append(line);

    const segs = pts.slice(1).map((p, i) => [pts[i], p]);
    let label;
    if (e.label) {
      const [p, q] = longest(segs);
      label = document.createElement("div");
      label.className = "edge-label";
      label.textContent = e.label;
      root.append(label);
      const x = (p[0] + q[0]) / 2;
      const y = (p[1] + q[1]) / 2;
      // 線と重ならないように、横線なら上に、縦線なら右に置く
      // offset でずらしたときは、ずらした側にラベルを置く(指定がなければ横線は上、縦線は右)
      const n = [-Math.sign(q[1] - p[1]), Math.sign(q[0] - p[0])].map((v) => v * Math.sign(e.offset ?? 0));
      if (p[1] === q[1]) {
        const dir = n[1] || -1;
        label.style.left = `${x}px`;
        label.style.top = `${y + dir * (label.offsetHeight / 2 + 6)}px`;
      } else {
        const dir = n[0] || 1;
        label.style.left = `${x + dir * (label.offsetWidth / 2 + 6)}px`;
        label.style.top = `${y}px`;
      }
    }
    return { e, f, t, segs, label };
  });

  const warn = [];
  const nodes = [...root.querySelectorAll(".node")];
  const labels = drawn.filter((d) => d.label).map((d) => ({ d, r: rectOf(d.label, origin) }));
  for (const { e, f, t, segs } of drawn) {
    for (const n of nodes) {
      if (n === f.el || n === t.el || n.contains(f.el) || n.contains(t.el)) continue;
      if (segs.some((s) => hit(segRect(...s), rectOf(n, origin), 1))) warn.push(`線 ${e.from}->${e.to} が ${n.id || n.textContent.trim()} に重なっている`);
    }
    for (const l of labels) {
      if (l.d.e === e) continue;
      if (segs.some((s) => hit(segRect(...s), l.r, 1))) warn.push(`線 ${e.from}->${e.to} がラベル「${l.d.e.label}」に重なっている`);
    }
  }
  for (const l of labels) {
    const [p, q] = longest(l.d.segs);
    const size = p[1] === q[1] ? l.r.r - l.r.l : l.r.b - l.r.t;
    if (len([p, q]) < size + 24) warn.push(`ラベル「${l.d.e.label}」に対して線が短い`);
    for (const n of nodes) if (hit(l.r, rectOf(n, origin))) warn.push(`ラベル「${l.d.e.label}」が ${n.id || n.textContent.trim()} に重なっている`);
    for (const m of labels) if (m !== l && hit(l.r, m.r)) warn.push(`ラベル「${l.d.e.label}」と「${m.d.e.label}」が重なっている`);
  }

  document.body.dataset.size = `${Math.ceil(origin.width)},${Math.ceil(origin.height)}`;
  document.body.dataset.warn = [...new Set(warn)].join("\n");
}

window.addEventListener("load", draw);
