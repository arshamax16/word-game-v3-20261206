// Letter values and tray dealing. Values follow rarity (Scrabble-like): common
// letters are worth 1, rare ones up to 10. The tray always holds the anchor
// letter, so a run can never reach a dead end.
(function (global) {
  const VALUES = {
    E: 1, A: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1,
    D: 2, G: 2,
    B: 3, C: 3, M: 3, P: 3,
    F: 4, H: 4, V: 4, W: 4, Y: 4,
    K: 5,
    J: 8, X: 8,
    Q: 10, Z: 10,
  };
  // Weighted pool: common letters appear more often (rough English frequency).
  const POOL = 'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';
  const TRAY_SIZE = 12;

  function randomLetter(rng) {
    return POOL[Math.floor(rng() * POOL.length)];
  }

  // Deal a fresh tray: it always contains the letters of one real word, so a
  // run can never reach a dead end. The word starts with the anchor (or with
  // any letter for the first word, when anchor is null); the rest of the tray
  // is weighted-random letters for variety.
  function dealTray(anchor, rng) {
    const words = (global.WO_WORDS && global.WO_WORDS.WORDS) || [];
    let pool = words;
    if (anchor) {
      pool = words.filter((w) => w.length >= 3 && w.length <= 6 && w[0] === anchor.toLowerCase());
    } else {
      pool = words.filter((w) => w.length >= 3 && w.length <= 6);
    }
    const tray = [];
    if (pool.length > 0) {
      const pick = pool[Math.floor(rng() * pool.length)].toUpperCase();
      for (const ch of pick) tray.push(ch);
    } else if (anchor) {
      tray.push(anchor);
    }
    while (tray.length < TRAY_SIZE) tray.push(randomLetter(rng));
    return global.WO_RANDOM.shuffle(tray, rng);
  }

  // Can `word` be spelled from `tray` (each orb used at most once)?
  function trayHas(tray, word) {
    const counts = {};
    for (const ch of tray) counts[ch] = (counts[ch] || 0) + 1;
    for (const ch of word) {
      if (!counts[ch]) return false;
      counts[ch]--;
    }
    return true;
  }

  function wordPoints(word) {
    let sum = 0;
    for (const ch of word) sum += VALUES[ch] || 1;
    return sum;
  }

  global.WO_LETTERS = {
    VALUES: VALUES, TRAY_SIZE: TRAY_SIZE,
    dealTray: dealTray, trayHas: trayHas, wordPoints: wordPoints,
  };
})(typeof window !== 'undefined' ? window : globalThis);
