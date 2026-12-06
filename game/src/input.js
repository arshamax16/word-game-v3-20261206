// Input: mouse clicks on orbs, keyboard typing, and the HUD buttons.
// All input flows into the game object (window.WO_GAME) the boot wires up.
(function (global) {
  function bindInput(canvas, game) {
    canvas.addEventListener('click', (ev) => {
      if (game.screen !== 'play') return;
      const index = game.orbit.pick(ev.clientX, ev.clientY);
      if (index >= 0) game.tapOrb(index);
    });
    window.addEventListener('keydown', (ev) => {
      if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (game.screen !== 'play') return;
      if (ev.key === 'Enter') { game.submit(); return; }
      if (ev.key === 'Backspace') { game.undoLetter(); return; }
      if (ev.key === 'Escape') { game.clearWord(); return; }
      const ch = ev.key.toUpperCase();
      if (/^[A-Z]$/.test(ch)) game.typeLetter(ch);
    });
    document.getElementById('submitBtn').addEventListener('click', () => game.submit());
    document.getElementById('clearBtn').addEventListener('click', () => game.clearWord());
    document.getElementById('refreshBtn').addEventListener('click', () => game.refreshTray());
    document.getElementById('overlayBtn').addEventListener('click', () => game.pressOverlay());
  }
  global.WO_INPUT = { bindInput: bindInput };
})(typeof window !== 'undefined' ? window : globalThis);
