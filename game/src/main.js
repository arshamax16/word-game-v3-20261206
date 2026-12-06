// Boot: build the scene, the game, the input and the frame loop.
// ?shot=start|play|end&seed=N opens a deterministic scene (screenshots);
// without it, the title screen waits for the player.
(function () {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = params.get('seed');
  const seed = seedParam === null
    ? (Date.now() % 2147483647)
    : (window.WO_RANDOM.hashSeed(seedParam) || 1);

  const canvas = document.getElementById('scene');
  const orbit = window.WO_ORBIT.makeOrbit(canvas);
  const game = window.WO_GAME.makeGame(orbit, seed);
  window.WO_GAME_INSTANCE = game;
  window.WO_ORBIT_INSTANCE = orbit;
  window.WO_INPUT.bindInput(canvas, game);

  function resize() {
    orbit.resize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);
  resize();

  if (shot === 'start' || shot === 'play' || shot === 'end') {
    game.applyShot(shot);
    orbit.render();
  }

  let last = performance.now();
  const startTime = last;
  // Returning to the tab after a while must not jump the clock forward.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) last = performance.now();
  });
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - startTime) / 1000;
    game.tick(dt);
    orbit.update(dt, t);
    orbit.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
