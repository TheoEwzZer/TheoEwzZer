// Mini ray tracer ASCII : une sphère éclairée par une lumière qui tourne autour
// d'elle (diffus Lambert + spéculaire Blinn-Phong), avec son ombre au sol.
// Clin d'œil aux moteurs de rendu de SceneLab et du Raytracer.

/** Rampe de densité, du plus sombre au plus lumineux. */
const RAMP = ".,-~:;=!*#$@";

const norm = ([x, y, z]) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Calcule les images de l'animation.
 * @returns {{char: string, tone: 0|1|2}[][][]} frames → lignes → cellules
 *   (tone : 0 ombre, 1 corps, 2 reflet ; char " " = vide)
 */
export function traceSphere({ rows = 22, cols = 44, frames = 24, cellW = 8.4, cellH = 16 } = {}) {
  const R = 9.4; // rayon en lignes
  const cy = 9.6;
  const cx = (cols - 1) / 2;
  const rc = (R * cellH) / cellW; // rayon en colonnes (cellules non carrées)
  const theta0 = (3 * Math.PI) / 4; // image 0 : lumière en haut à gauche, de face

  const out = [];
  for (let f = 0; f < frames; f++) {
    const th = theta0 - (2 * Math.PI * f) / frames;
    const L = norm([Math.cos(th) * 0.85, 0.55, Math.sin(th) * 0.85]);
    const H = norm([L[0], L[1], L[2] + 1]); // demi-vecteur, caméra en +z
    // Ombre projetée sur le sol, à l'opposé de la lumière.
    const shadowX = cx - (L[0] / L[1]) * rc * 0.45;
    const shadowY = cy + R + 0.8;

    const frame = [];
    for (let r = 0; r < rows; r++) {
      const line = [];
      for (let c = 0; c < cols; c++) {
        const x = (c - cx) / rc;
        const y = (cy - r) / R;
        const d2 = x * x + y * y;
        if (d2 <= 1) {
          const n = [x, y, Math.sqrt(1 - d2)];
          const diffuse = Math.max(0, dot(n, L));
          const spec = Math.max(0, dot(n, H)) ** 28;
          const lum = Math.min(1, 0.05 + 0.82 * diffuse + 0.6 * spec);
          const i = Math.min(RAMP.length - 1, Math.floor(lum * RAMP.length));
          line.push({ char: RAMP[i], tone: i < 4 ? 0 : i < 10 ? 1 : 2 });
        } else {
          const sx = (c - shadowX) / (rc * 0.95);
          const sy = (r - shadowY) / 1.35;
          const s = sx * sx + sy * sy;
          if (r > cy + R * 0.6 && s < 1) {
            line.push({ char: s < 0.45 ? ":" : ".", tone: 0 });
          } else {
            line.push({ char: " ", tone: 0 });
          }
        }
      }
      frame.push(line);
    }
    out.push(frame);
  }
  return out;
}
