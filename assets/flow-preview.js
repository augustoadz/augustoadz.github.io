import { setupPreview } from './preview-playback.js';

// One period of the alternating Rossby–Haurwitz flow, without diffusion.
// Render only the visible hemisphere for the small preview.
(() => {
  const canvas = document.getElementById('flow-preview');
  const ctx = canvas.getContext('2d');
  const radius = canvas.width / 2;
  const tilt = Math.PI / 10;
  const sin = Math.sin(tilt), cos = Math.cos(tilt);
  const colors = ['#b73726', '#244ea6'];
  const points = new Float32Array(16000 * 3);
  for (let i = 0; i < points.length; i += 3) {
    const phi = (i / 3 % 8) * Math.PI / 4 + .2 * (Math.random() - .5);
    const z = 2 * Math.random() - 1;
    const r = Math.sqrt(1 - z * z);
    points[i] = r * Math.sin(phi);
    points[i + 1] = -r * Math.cos(phi);
    points[i + 2] = z;
  }

  ctx?.translate(radius, radius);
  function draw(t) {
    if (!ctx) return;
    ctx.clearRect(-radius, -radius, 2 * radius, 2 * radius);
    const shearZ = 2.8 * Math.min(1, t);
    const shearY = -2.4 * Math.max(0, t - 1);
    for (let band = 0; band < 2; band++) {
      ctx.fillStyle = colors[band];
      for (let i = 3 * band; i < points.length; i += 6) {
        const x = points[i], y = points[i + 1], z = points[i + 2];
        const c = Math.cos(shearZ * z), s = Math.sin(shearZ * z);
        const u = c * x - s * y, v = s * x + c * y;
        const a = Math.cos(shearY * v), b = Math.sin(shearY * v);
        const X = a * u + b * z, Z = a * z - b * u;
        if (Z * sin - v * cos < 0) continue;
        ctx.fillRect(radius * X - 1.8, -radius * (Z * cos + v * sin) - 1.8, 3.6, 3.6);
      }
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * sin, 0, 0, Math.PI);
    ctx.strokeStyle = '#382c2080';
    ctx.lineWidth = 2;
    ctx.setLineDash([9, 7]);
    ctx.stroke();
  }

  // Start at maximum shear, then reverse smoothly at each end.
  setupPreview(canvas, ms => draw(1 + Math.cos(ms * Math.PI / 6000)), 30);
})();
