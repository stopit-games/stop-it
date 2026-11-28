(function (root) {
  'use strict';

  const SIZE = 10000;
  const STAR_GAP = 510;
  const LINE_GAP = 170;
  const distanceSquared = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

  function pointSegmentDistanceSquared(p, a, b) {
    const length = distanceSquared(a, b);
    if (!length) return distanceSquared(p, a);
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / length));
    return distanceSquared(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }

  function relation(a, b, c, d) {
    const u = cross(a, b, c), v = cross(a, b, d);
    const w = cross(c, d, a), x = cross(c, d, b);
    if (u === 0 && v === 0 && w === 0 && x === 0) {
      const axis = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
      const low = Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis]));
      const high = Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis]));
      return low < high ? { overlap: true } : null;
    }
    if (Math.sign(u) * Math.sign(v) !== -1 || Math.sign(w) * Math.sign(x) !== -1) return null;
    const ratio = w / (w - x);
    return { point: [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio] };
  }

  function analyze(points, edges) {
    const badEdges = new Set(), badStars = new Set(), markers = [];
    let contacts = 0;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        if (distanceSquared(points[i], points[j]) < STAR_GAP ** 2) {
          contacts++;
          badStars.add(i);
          badStars.add(j);
        }
      }
      for (const [edgeIndex, [a, b]] of edges.entries()) {
        if (i !== a && i !== b && pointSegmentDistanceSquared(points[i], points[a], points[b]) < LINE_GAP ** 2) {
          contacts++;
          badStars.add(i);
          badEdges.add(edgeIndex);
        }
      }
    }
    const pairs = [];
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const [a, b] = edges[i], [c, d] = edges[j];
        const match = relation(points[a], points[b], points[c], points[d]);
        if (!match) continue;
        badEdges.add(i);
        badEdges.add(j);
        if (match.overlap) contacts++;
        else {
          markers.push(match.point);
          pairs.push([i, j]);
        }
      }
    }
    return { pairs, badEdges, badStars, markers, contacts, solved: pairs.length === 0 && contacts === 0 };
  }

  function suggestion(points, stage) {
    const ideas = stage.solution.map((target, star) => {
      if (distanceSquared(points[star], target) < 1) return null;
      const trial = points.slice();
      trial[star] = target;
      const status = analyze(trial, stage.edges);
      return { star, target, contacts: status.contacts, crosses: status.pairs.length };
    }).filter(Boolean);
    ideas.sort((a, b) => a.contacts - b.contacts || a.crosses - b.crosses);
    return ideas[0] ?? null;
  }

  const api = { SIZE, analyze, suggestion };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.UntangleEngine = api;
})(globalThis);
