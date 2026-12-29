/** Trazo a lápiz alrededor de una caja: tiembla un poco y al cerrar se pasa de largo, como hecho a mano. */
export function trazo({ x, y, w, h }, u, semilla = 1) {
  const azar = (n) => { const s = Math.sin(n * 127.1 + semilla * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const r = Math.min(26 * u, w / 2, h / 2), recto = [w - 2 * r, h - 2 * r], arco = (Math.PI * r) / 2;
  const largo = 2 * (recto[0] + recto[1]) + 4 * arco;
  const punto = (d) => {
    d = ((d % largo) + largo) % largo;
    const lados = [[x + r, y, 1, 0, recto[0]], [x + w, y + r, 0, 1, recto[1]], [x + w - r, y + h, -1, 0, recto[0]], [x, y + h - r, 0, -1, recto[1]]];
    const centros = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
    for (let i = 0; i < 4; i++) {
      const [px, py, dx, dy, l] = lados[i];
      if (d <= l) return [px + dx * d, py + dy * d];
      d -= l;
      if (d <= arco) { const a = ((centros[i][2] + (d / arco) * 90) * Math.PI) / 180; return [centros[i][0] + Math.cos(a) * r, centros[i][1] + Math.sin(a) * r]; }
      d -= arco;
    }
    return [x + r, y];
  };
  const pasos = Math.max(14, Math.min(44, Math.round(largo / (62 * u)))), vuelta = 1 + Math.min(0.06, (70 * u) / largo), p = [];
  for (let i = 0; i <= pasos; i++) {
    const t = (i / pasos) * vuelta, [a, b] = punto((t - 0.02) * largo), fuera = (t - 0.5) * 7 * u * Math.min(1, h / (150 * u));
    p.push([a + azar(i) * 1.7 * u, b + azar(i + 50) * 1.7 * u - fuera]);
  }
  const f = (n) => n.toFixed(1);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d;
}
