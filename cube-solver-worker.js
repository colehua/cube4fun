// Runs the cube solver beside the page, so that the page never stops while it thinks
importScripts('cube-solver-engine.js' + (self.location.search || ''));
self.onmessage = (e) => {
  const { id, job, size, faces } = e.data || {};
  try {
    if (job === 'warm') { self.CubeSolver.warm(size); self.postMessage({ id, warm: size }); }
    else if (job === 'solve') self.postMessage({ id, result: self.CubeSolver.solveCube(size, faces) });
  } catch (err) { self.postMessage({ id, failed: String((err && err.message) || err) }); }
};
