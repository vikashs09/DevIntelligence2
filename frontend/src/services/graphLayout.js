export const W = 960;
export const H = 610;

// Stable relationship-aware layout with collision resolution so nodes and labels do not overlap.
export function layout(nodes, edges, mode) {
  const map = {};
  if (!nodes.length) return map;

  const order = ["member", "project", "github", "task", "file", "note", "report", "risk"];
  const groups = order.map((type) => nodes.filter((n) => n.type === type)).filter((g) => g.length);

  if (mode === "hierarchical") {
    groups.forEach((g, c) =>
      g.forEach((n, i) => {
        const baseX = 75 + (c * 810) / Math.max(1, groups.length - 1);
        const stagger = g.length > 6 ? (i % 2 === 0 ? -16 : 16) : 0;
        map[n.id] = {
          x: Math.max(48, Math.min(W - 48, baseX + stagger)),
          y: 48 + ((i + 1) * 514) / (g.length + 1),
        };
      })
    );
    return map;
  }

  if (mode === "radial" || nodes.length > 180) {
    let offset = 0;
    let ring = 0;
    while (offset < nodes.length) {
      const radius = ring === 0 ? 0 : Math.min(265, ring * 70);
      const count = ring === 0 ? 1 : Math.min(nodes.length - offset, Math.max(8, ring * 12));
      for (let i = 0; i < count; i++) {
        const angle = (i * Math.PI * 2) / count + ring * 0.4;
        map[nodes[offset + i].id] = {
          x: W / 2 + Math.cos(angle) * radius * 1.55,
          y: H / 2 + Math.sin(angle) * radius,
        };
      }
      offset += count;
      ring++;
    }
    return map;
  }

  const items = nodes.map((n, i) => {
    const a = i * 2.399963;
    return {
      id: n.id,
      x: W / 2 + Math.cos(a) * Math.sqrt(i + 1) * 32,
      y: H / 2 + Math.sin(a) * Math.sqrt(i + 1) * 32,
      dx: 0,
      dy: 0,
    };
  });

  const byId = new Map(items.map((p) => [p.id, p]));
  const links = edges.map((e) => [byId.get(e.source), byId.get(e.target)]).filter(([a, b]) => a && b);

  for (let step = 0; step < 130; step++) {
    for (const a of items) {
      a.dx = (W / 2 - a.x) * 0.011;
      a.dy = (H / 2 - a.y) * 0.011;
    }
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const x = a.x - b.x;
        const y = a.y - b.y;
        const d = Math.max(1, Math.hypot(x, y));
        const f = Math.min(18, 7800 / (d * d));
        a.dx += (x / d) * f;
        a.dy += (y / d) * f;
        b.dx -= (x / d) * f;
        b.dy -= (y / d) * f;
      }
    }
    for (const [a, b] of links) {
      const x = b.x - a.x;
      const y = b.y - a.y;
      const d = Math.max(1, Math.hypot(x, y));
      const f = (d - 135) * 0.032;
      a.dx += (x / d) * f;
      a.dy += (y / d) * f;
      b.dx -= (x / d) * f;
      b.dy -= (y / d) * f;
    }
    const cooling = 1 - step / 145;
    for (const a of items) {
      a.x = Math.max(48, Math.min(W - 48, a.x + a.dx * cooling));
      a.y = Math.max(46, Math.min(H - 38, a.y + a.dy * cooling));
    }
  }

  // Collision resolution pass to prevent nodes from overlapping each other.
  const minDist = items.length > 60 ? 52 : 68;
  for (let pass = 0; pass < 18; pass++) {
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.max(0.5, Math.hypot(dx, dy));
        if (d < minDist) {
          const push = ((minDist - d) / 2) * 0.85;
          const ux = dx / d;
          const uy = dy / d;
          a.x = Math.max(48, Math.min(W - 48, a.x + ux * push));
          a.y = Math.max(46, Math.min(H - 38, a.y + uy * push));
          b.x = Math.max(48, Math.min(W - 48, b.x - ux * push));
          b.y = Math.max(46, Math.min(H - 38, b.y - uy * push));
        }
      }
    }
  }

  for (const a of items) map[a.id] = { x: a.x, y: a.y };
  return map;
}
