// The game: states, submit flow, feedback, HUD and the deterministic shot
// scenes (?shot=start|play|end&seed=N). One game object owns the chain, the
// comet, the tray and the current word.
(function (global) {
  const CHAIN = global.WO_CHAIN;
  const LETTERS = global.WO_LETTERS;
  const COMET = global.WO_COMET;

  function el(id) { return document.getElementById(id); }

  function makeGame(orbit, seed) {
    const rng = global.WO_RANDOM.mulberry32(seed);
    const game = {
      orbit: orbit,
      screen: 'title', // title | play | win | lose
      chain: CHAIN.newChain(),
      comet: COMET.newComet(),
      tray: [],
      word: [],       // { letter, orb } picked letters, in order
      usedOrbs: new Set(),
      started: false,
    };

    function showOverlay(title, body, rules, button) {
      el('overlayTitle').textContent = title;
      el('overlayBody').textContent = body;
      el('overlayRules').innerHTML = rules;
      el('overlayBtn').textContent = button;
      el('overlay').classList.remove('hidden');
    }
    function hideOverlay() { el('overlay').classList.add('hidden'); }

    const RULES_HTML =
      '<b>The twist:</b> every word must start with the last letter of the previous word.<br>' +
      '<b>Spell:</b> click letter orbs or type. 3+ letters, real words only.<br>' +
      '<b>Score:</b> letter values × your chain multiplier — the longer the chain, the bigger the pay.<br>' +
      '<b>Survive:</b> each word pushes the comet back. A wrong word lets it lurch closer.<br>' +
      '<b>Win:</b> chain 15 words across 3 stages. <b>Lose:</b> the comet reaches the planet.<br>' +
      '<b>Help:</b> the anchor letter is always on the board, and you get 3 tray refreshes.';

    function refreshHud() {
      el('score').textContent = String(game.chain.score);
      el('chain').textContent = game.chain.words.length + ' / ' + CHAIN.WIN_CHAIN;
      el('stageNum').textContent = game.chain.stage + ' / ' + CHAIN.STAGE_COUNT;
      el('refresh').textContent = String(game.chain.refreshes);
      el('refreshBtn').textContent = 'NEW LETTERS (' + game.chain.refreshes + ')';
      el('anchor').textContent = game.chain.anchor || 'ANY';
      el('cometFill').style.width = Math.max(0, Math.min(100, game.comet.distance)) + '%';
      el('wordText').textContent = game.word.map((w) => w.letter).join('');
      el('wordHint').style.display = game.word.length ? 'none' : '';
      const current = game.word.map((w) => w.letter).join('');
      if (current.length >= CHAIN.MIN_WORD) {
        const check = CHAIN.validate(game.chain, current, game.tray);
        el('preview').textContent = check.ok
          ? 'Worth ' + check.points + ' points — launch it!'
          : check.why;
      } else if (current.length > 0) {
        el('preview').textContent = 'Keep going — words need 3+ letters.';
      } else {
        el('preview').textContent = '—';
      }
      el('trail').textContent = game.chain.words.length
        ? 'Chain: ' + game.chain.words.join(' → ')
        : '';
      el('submitBtn').disabled = current.length < CHAIN.MIN_WORD;
    }

    function say(text, good) {
      const m = el('message');
      m.textContent = text;
      m.className = good ? 'good' : 'bad';
    }

    function dealFreshTray() {
      game.tray = LETTERS.dealTray(game.chain.anchor, rng);
      game.orbit.setTray(game.tray);
      game.word = [];
      game.usedOrbs = new Set();
    }

    function startRun() {
      game.chain = CHAIN.newChain();
      game.comet = COMET.newComet();
      game.screen = 'play';
      game.started = true;
      hideOverlay();
      say('Spell your first word — any letter goes.', true);
      dealFreshTray();
      game.orbit.setComet(game.comet.distance);
      refreshHud();
    }

    function tapOrb(index) {
      if (game.screen !== 'play') return;
      if (game.usedOrbs.has(index)) return;
      const letter = game.tray[index];
      if (letter === undefined) return;
      game.word.push({ letter: letter, orb: index });
      game.usedOrbs.add(index);
      game.orbit.setUsed(index, true);
      refreshHud();
    }

    function typeLetter(ch) {
      if (game.screen !== 'play') return;
      for (let i = 0; i < game.tray.length; i++) {
        if (game.tray[i] === ch && !game.usedOrbs.has(i)) { tapOrb(i); return; }
      }
    }

    function undoLetter() {
      const last = game.word.pop();
      if (!last) return;
      game.usedOrbs.delete(last.orb);
      game.orbit.setUsed(last.orb, false);
      refreshHud();
    }

    function clearWord() {
      for (const w of game.word) game.orbit.setUsed(w.orb, false);
      game.word = [];
      game.usedOrbs = new Set();
      refreshHud();
    }

    function submit() {
      if (game.screen !== 'play') return;
      const word = game.word.map((w) => w.letter).join('');
      if (word.length < CHAIN.MIN_WORD) return;
      const check = CHAIN.validate(game.chain, word, game.tray);
      if (!check.ok) {
        say(check.why, false);
        const bar = el('wordBar');
        bar.classList.remove('shake');
        void bar.offsetWidth;
        bar.classList.add('shake');
        if (COMET.lurch(game.comet)) return endRun(false);
        game.orbit.setComet(game.comet.distance);
        clearWord();
        refreshHud();
        return;
      }
      const won = CHAIN.accept(game.chain, word, check.points);
      say('+' + check.points + ' — "' + word + '" launched! The comet falls back.', true);
      game.orbit.launchBurst();
      COMET.pushback(game.comet);
      game.orbit.setComet(game.comet.distance);
      clearWord();
      dealFreshTray();
      if (won) return endRun(true);
      refreshHud();
    }

    function refreshTray() {
      if (game.screen !== 'play') return;
      if (game.chain.refreshes <= 0) { say('No refreshes left.', false); return; }
      game.chain.refreshes--;
      clearWord();
      dealFreshTray();
      say('Fresh letters dealt — the anchor is still on the board.', true);
      refreshHud();
    }

    function endRun(won) {
      game.screen = won ? 'win' : 'lose';
      const score = game.chain.score;
      const chain = game.chain.words.length;
      if (won) {
        showOverlay('PLANET SAVED!',
          'You chained ' + chain + ' words and scored ' + score + ' points. The comet is gone — for now.',
          RULES_HTML, 'PLAY AGAIN');
      } else {
        showOverlay('THE COMET HIT!',
          'The comet reached the planet after ' + chain + ' words and ' + score + ' points. Chain more words, faster, to hold it back.',
          RULES_HTML, 'TRY AGAIN');
      }
      refreshHud();
    }

    function pressOverlay() {
      if (game.screen === 'title' || game.screen === 'win' || game.screen === 'lose') startRun();
    }

    // The autopilot: the first dictionary word the tray can spell (seeded order),
    // used by the ?shot= scenes so a screenshot shows a real game, not a pose.
    function findWord(anchor) {
      const words = global.WO_WORDS.WORDS;
      const start = Math.floor(rng() * words.length);
      for (let n = 0; n < words.length; n++) {
        const w = words[(start + n) % words.length];
        const word = w.toUpperCase();
        if (word.length < CHAIN.MIN_WORD) continue;
        if (anchor && word[0] !== anchor) continue;
        if (LETTERS.trayHas(game.tray, word)) return word;
      }
      return null;
    }

    function autoPlayWord() {
      const word = findWord(game.chain.anchor);
      if (!word) return false;
      for (const ch of word) typeLetter(ch);
      submit();
      return true;
    }

    function tick(dt) {
      if (game.screen !== 'play') return;
      if (COMET.tick(game.comet, game.chain.stage, dt, game.chain.words.length)) {
        game.orbit.setComet(0);
        endRun(false);
        return;
      }
      game.orbit.setComet(game.comet.distance);
    }

    // Deterministic scenes for screenshots.
    function applyShot(shot) {
      if (shot === 'start') {
        game.screen = 'title';
        dealFreshTray();
        game.orbit.setComet(game.comet.distance);
        showOverlay('WORD ORBIT',
          'A comet is coming for your planet. The only shield is your vocabulary — chain words together and launch them back at it.',
          RULES_HTML, 'START');
        refreshHud();
        return;
      }
      startRun();
      if (shot === 'play') {
        for (let i = 0; i < 6; i++) if (!autoPlayWord()) break;
        refreshHud();
        return;
      }
      if (shot === 'end') {
        let guard = 0;
        while (game.screen === 'play' && guard++ < 40) {
          if (!autoPlayWord()) {
            // Shot demo only: a dead tray must not stall the scene. Re-deal
            // directly instead of spending the player's refreshes.
            game.chain.refreshes = 3;
            clearWord();
            dealFreshTray();
          }
        }
        refreshHud();
        return;
      }
    }

    game.refreshHud = refreshHud;
    game.startRun = startRun;
    game.tapOrb = tapOrb;
    game.typeLetter = typeLetter;
    game.undoLetter = undoLetter;
    game.clearWord = clearWord;
    game.submit = submit;
    game.refreshTray = refreshTray;
    game.pressOverlay = pressOverlay;
    game.tick = tick;
    game.applyShot = applyShot;
    game.autoPlayWord = autoPlayWord;

    // Title screen on load.
    dealFreshTray();
    game.orbit.setComet(game.comet.distance);
    showOverlay('WORD ORBIT',
      'A comet is coming for your planet. The only shield is your vocabulary — chain words together and launch them back at it.',
      RULES_HTML, 'START');
    refreshHud();
    return game;
  }

  global.WO_GAME = { makeGame: makeGame };
})(typeof window !== 'undefined' ? window : globalThis);
