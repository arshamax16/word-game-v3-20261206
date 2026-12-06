// The comet: the threat that ends the run. Distance 0..100, 100 = far away,
// 0 = impact. It creeps closer over time (faster every stage); an accepted word
// pushes it back, a rejected word makes it lurch closer.
(function (global) {
  const START_DISTANCE = 75;
  const PUSHBACK = 14;      // distance regained per accepted word
  const LURCH = 4;          // distance lost per rejected word
  const SPEED = [0, 0.7, 1.1, 1.7]; // per second, by stage (index 1..3)

  function newComet() {
    return { distance: START_DISTANCE };
  }

  // Pressure ramps inside a stage too: each word already chained in this
  // stage adds 4% speed, so dawdling near a stage's end gets dangerous.
  function tick(comet, stage, dt, chainedInStage) {
    const ramp = 1 + 0.04 * ((chainedInStage || 0) % 5);
    comet.distance = Math.max(0, comet.distance - SPEED[stage] * ramp * dt);
    return comet.distance <= 0;
  }

  function pushback(comet) {
    comet.distance = Math.min(100, comet.distance + PUSHBACK);
  }

  function lurch(comet) {
    comet.distance = Math.max(0, comet.distance - LURCH);
    return comet.distance <= 0;
  }

  global.WO_COMET = {
    START_DISTANCE: START_DISTANCE, PUSHBACK: PUSHBACK, LURCH: LURCH, SPEED: SPEED,
    newComet: newComet, tick: tick, pushback: pushback, lurch: lurch,
  };
})(typeof window !== 'undefined' ? window : globalThis);
