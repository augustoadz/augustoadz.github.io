import { setupPreview } from './preview-playback.js';

// Illustrative contour model for the 2D Euler reading group.
// Each scale is shown in its local frame. Timing, zoom and colours are for display.
(() => {
  const canvas = document.getElementById('euler-preview');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const points = 96, stride = 8 * 2 * points, frames = 77;
  const delay = 4.5, period = 3 * delay;
  const unit = canvas.width / 2;
  const smooth = (a,b,t) => {
    const u = Math.max(0, Math.min(1, (t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  let traces;
  // Only one quadrant is stored. Reconstruct the fourfold mode before drawing.
  function curve(scale, line, frame) {
    const i = Math.min(Math.floor(frame), frames-2), mix = frame-i;
    const off = (scale*frames+i)*stride + line*points*2;
    const full = new Path2D();
    for (let k=0;k<4;k++) {
      const c = [1,0,-1,0][k], s = [0,1,0,-1][k];
      for (let l=0;l<points;l++) {
        const a = off + l*2;
        const x = ((1-mix)*traces[a]+mix*traces[a+stride])/20000;
        const y = ((1-mix)*traces[a+1]+mix*traces[a+1+stride])/20000;
        full.lineTo(c*x-s*y,s*x+c*y);
      }
    }
    full.closePath();
    return full;
  }

  const colours = ['#073f59','#126c82','#248e96','#52aaa3','#eab838','#ef9416','#d56216','#a74316'];
  function band(scale, radius, frame, strength, alpha) {
    if (alpha < .005) return;
    ctx.setTransform(radius,0,0,-radius,unit,unit);
    const paths = [];
    for (let l=0;l<8;l++) {
      if (frame===null) {
        const p = new Path2D();
        p.arc(0,0,Math.sqrt(.6)+(1-Math.sqrt(.6))*l/7,0,Math.PI*2);
        paths.push(p);
      } else paths.push(curve(scale,[0,2,3,4,5,6,7,1][l],frame));
    }
    for (let l=0;l<8;l++) {
      if (l<7) {
        const fill = new Path2D(paths[l]);
        fill.addPath(paths[l+1]);
        ctx.globalAlpha = alpha*(.08+.34*strength);
        ctx.fillStyle = colours[l];
        ctx.fill(fill,'evenodd');
      }
      ctx.globalAlpha = alpha*(.68+.32*strength);
      ctx.lineWidth = (l===0 || l===7 ? 3.9 : 2.55) / Math.max(135,radius);
      ctx.strokeStyle = colours[l];
      ctx.stroke(paths[l]);
    }
  }
  // The viewer pulls back by one scale every delay seconds. Repeat the
  // three histories spatially so the next one is already entering the frame
  // as the previous one curls up. Only recycle rings outside the visible range.
  const rim = ctx.createRadialGradient(unit,unit,unit*.89,unit,unit,unit*.99);
  rim.addColorStop(0,'#000');
  rim.addColorStop(1,'transparent');
  function draw(time) {
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.lineJoin='round';
    const zoom = time / delay;
    const current = Math.floor(zoom);
    for (let n=current-3; n<=current+1; n++) {
      const age = zoom-n;
      if (age < -.5 || age >= 3.65) continue;
      const scale = (n+3)%3;
      // Use slightly wider visual spacing than the model so the coils stay legible.
      const radius = unit * 2.58**(-age);
      // Join the near-circular entry to the roll-up at sample 17 with
      // matching speed. Ease towards the final sample as the ring recedes.
      const entry = 17, remaining = frames - 1 - entry;
      const frame = age < 0
        ? entry * Math.max(0, 1 + (2.05*remaining/(2*entry))*age)**2
        : frames - 1 - remaining*Math.exp(-2.05*age);
      const strength = smooth(-.08,.38,age);
      const alpha = 1-smooth(1.72,3.65,age);
      band(scale,radius,traces ? frame : null,strength,alpha);
    }
    // Feather the viewing window, leaving the page background transparent.
    ctx.resetTransform();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = rim;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  const start = delay * .1875;
  const url = new URL('euler-rings.bin', import.meta.url);
  fetch(url).then(response => {
    if (!response.ok) throw new Error(response.statusText);
    return response.arrayBuffer();
  }).then(buffer => {
    if (buffer.byteLength!==3*frames*stride*2) throw new Error('Incomplete Euler contours');
    traces = new Int16Array(buffer);
    setupPreview(canvas, ms => draw((start + ms / 1000) % period), 32);
  }).catch(err => {
    console.warn('Euler preview',err);
    draw(start);
  });
})();
