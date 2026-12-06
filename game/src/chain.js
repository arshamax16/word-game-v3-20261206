// The chain: anchor letters, stages, scoring. One word per link; every word
// after the first must start with the last letter of the previous word.
(function (global) {
  const WIN_CHAIN = 15;
  const WORDS_PER_STAGE = 5;
  const STAGE_COUNT = 3;
  const MIN_WORD = 3;

  // Multiplier grows with the chain: x1.00, x1.25, x1.50 ... capped at x4.
  function multiplier(chain) {
    return Math.min(4, 1 + 0.25 * (chain - 1));
  }

  function newChain() {
    return {
      words: [],          // accepted words, in order
      anchor: null,       // letter the next word must start with (null = any)
      score: 0,
      refreshes: 3,
      stage: 1,
    };
  }

  function stageOf(chain) {
    return Math.min(STAGE_COUNT, 1 + Math.floor(chain.words.length / WORDS_PER_STAGE));
  }

  // Validate a candidate word. Returns { ok: true, points } or { ok: false, why }.
  function validate(state, word, tray) {
    const W = global.WO_WORDS;
    const L = global.WO_LETTERS;
    if (word.length < MIN_WORD) return { ok: false, why: 'Too short — words need 3+ letters.' };
    if (state.anchor && word[0] !== state.anchor) {
      return { ok: false, why: 'Must start with ' + state.anchor + ' — the anchor letter.' };
    }
    if (!L.trayHas(tray, word)) return { ok: false, why: 'A letter is not on the board.' };
    if (state.words.includes(word)) return { ok: false, why: '"' + word + '" is already in your chain.' };
    if (!W.WORD_SET.has(word.toLowerCase())) return { ok: false, why: '"' + word + '" is not a word I know.' };
    const points = Math.round(L.wordPoints(word) * multiplier(state.words.length + 1));
    return { ok: true, points: points };
  }

  // Accept a word: score it, advance the anchor and the stage.
  function accept(state, word, points) {
    state.words.push(word);
    state.score += points;
    state.anchor = word[word.length - 1];
    state.stage = stageOf(state);
    return state.words.length >= WIN_CHAIN;
  }

  global.WO_CHAIN = {
    WIN_CHAIN: WIN_CHAIN, WORDS_PER_STAGE: WORDS_PER_STAGE, STAGE_COUNT: STAGE_COUNT,
    MIN_WORD: MIN_WORD, multiplier: multiplier, newChain: newChain, stageOf: stageOf,
    validate: validate, accept: accept,
  };
})(typeof window !== 'undefined' ? window : globalThis);
