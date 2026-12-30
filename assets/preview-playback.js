// Hover is temporary. The button controls continuous playback independently.
export function setupPreview(canvas, render, fps) {
  const card = canvas.closest('.motion-card');
  const link = card.querySelector('a');
  const button = card.querySelector('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false, hovering = false, visible = false, ignoreHover = false;
  let elapsed = 0, last = 0, frame;

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 1000 / fps) return;
    elapsed += now - last;
    last = now;
    render(elapsed);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && (playing || hovering)) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function setPlaying(value) {
    playing = value;
    hovering = false;
    button.classList.toggle('paused', !playing);
    button.title = (playing ? 'Pause ' : 'Play ') + button.dataset.label;
    button.setAttribute('aria-label', button.title);
    sync();
  }

  // Wait for actual mouse motion so a pointer parked over the link at
  // page load cannot start playback. Touch and keyboard use the button.
  link.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches || ignoreHover || hovering || playing) return;
    hovering = true;
    sync();
  });
  link.addEventListener('pointerleave', () => {
    hovering = false;
    sync();
  });
  card.addEventListener('pointerleave', () => { ignoreHover = false; });
  button.addEventListener('click', event => {
    // Moving back across the image after pressing Pause must not restart it.
    ignoreHover = playing && event.pointerType === 'mouse';
    setPlaying(!playing);
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) setPlaying(false);
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);

  render(0);
  setPlaying(false);
  button.hidden = false;
}
