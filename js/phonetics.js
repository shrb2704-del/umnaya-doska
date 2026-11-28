/* ===== Модуль 2: Фонетический разбор =====
 * Разбор слова по буквам: ударение, слоги, звуки столбиком,
 * характеристика звуков (гласный/согласный, ударный/безударный,
 * звонкий/глухой, парный/непарный, твёрдый/мягкий). Можно ввести своё слово.
 *
 * Ограничение: разбор по буквам. Оглушение на конце слова и уподобление
 * (например, «сад» → [сат], «сказка» → [ск]) не учитываются.
 */
(function () {
  "use strict";

  var VOWEL_LETTERS = "аоуыэиеёюя";
  var VOWEL_SOUND = { "а": "а", "о": "о", "у": "у", "ы": "ы", "э": "э", "и": "и",
                      "е": "э", "ё": "о", "ю": "у", "я": "а" };
  var IOTATED = "еёюя";
  var CONSONANTS = "бвгджзйклмнпрстфхцчшщ";
  var VOICED = "бвгджзйлмнр";       // звонкие
  var PAIRED_VOICE = "бвгджзпфктшс"; // парные по звонкости-глухости
  var PAIRED_HARD = "бвгдзклмнпрстфх"; // парные по твёрдости-мягкости
  var ALWAYS_HARD = "жшц";
  var ALWAYS_SOFT = "чщй";

  function isVowel(ch) { return VOWEL_LETTERS.indexOf(ch) !== -1; }
  function isCons(ch) { return CONSONANTS.indexOf(ch) !== -1; }

  /* ---------- Разбор слова (без DOM) ---------- */

  // Возвращает { letters, sounds, syllables, cuts, vowelLetterIdx }
  function analyze(raw) {
    var word = String(raw).toLowerCase();
    var letters = word.split("");
    var sounds = [];

    for (var i = 0; i < letters.length; i++) {
      var ch = letters[i];
      var prev = i > 0 ? letters[i - 1] : "";
      var next = i + 1 < letters.length ? letters[i + 1] : "";

      if (ch === "ь" || ch === "ъ") continue; // знаки не дают звука

      if (isVowel(ch)) {
        // Йотированные е, ё, ю, я в начале, после гласной или после ь/ъ дают два звука: [й] + гласный
        if (IOTATED.indexOf(ch) !== -1 && (i === 0 || isVowel(prev) || prev === "ь" || prev === "ъ")) {
          // буква «ё» даёт звуки [й] и [о]: показываем оба в одной строке буквы
          sounds.push(consonantSound(i, ch, "й", true));
        }
        sounds.push({
          li: i, letter: ch, sym: VOWEL_SOUND[ch], kind: "vowel",
          stressed: false, voiced: null, paired: null, soft: null, hardPaired: null
        });
        continue;
      }

      if (isCons(ch)) {
        var softNext = (next === "ь") || (next !== "" && "еёюяи".indexOf(next) !== -1);
        var soft;
        if (ALWAYS_HARD.indexOf(ch) !== -1) soft = false;
        else if (ALWAYS_SOFT.indexOf(ch) !== -1) soft = true;
        else soft = softNext;
        sounds.push(consonantSound(i, ch, ch, soft));
      }
    }

    // Слоги: гласные — ядра слогов
    var nuclei = [];
    for (var j = 0; j < letters.length; j++) if (isVowel(letters[j])) nuclei.push(j);

    var cuts = [];
    for (var k = 0; k + 1 < nuclei.length; k++) {
      var a = nuclei[k], b = nuclei[k + 1];
      var consPos = [];
      for (var m = a + 1; m < b; m++) if (isCons(letters[m])) consPos.push(m);
      if (consPos.length === 0) cuts.push(b);
      else if (consPos.length === 1) cuts.push(consPos[0]);
      else cuts.push(consPos[0] + 1);
    }

    var syllables = [];
    var start = 0;
    cuts.forEach(function (c) {
      syllables.push(word.slice(start, c));
      start = c;
    });
    syllables.push(word.slice(start));

    return {
      word: word,
      letters: letters,
      sounds: sounds,
      cuts: cuts,
      syllables: syllables,
      vowelLetterIdx: nuclei
    };
  }

  // letter — буква в тексте, sym — звук (для ё это [й] из буквы ё)
  function consonantSound(li, letter, sym, soft) {
    var hardPaired = PAIRED_HARD.indexOf(sym) !== -1;
    return {
      li: li,
      letter: letter,
      sym: sym,
      kind: "cons",
      stressed: false,
      voiced: VOICED.indexOf(sym) !== -1,
      paired: PAIRED_VOICE.indexOf(sym) !== -1,
      soft: soft,
      hardPaired: hardPaired,
      symbol: sym + (soft && hardPaired ? "'" : "")
    };
  }

  // Ставит ударение по индексу буквы. Возвращает признак, что это гласная
  function setStress(an, letterIdx) {
    an.sounds.forEach(function (s) { s.stressed = false; });
    var found = false;
    an.sounds.forEach(function (s) {
      if (s.kind === "vowel" && s.li === letterIdx) { s.stressed = true; found = true; }
    });
    return found;
  }

  // Какие признаки спрашивать у звука, по порядку
  function questionsFor(s) {
    if (s.kind === "vowel") {
      return [
        { name: "гласный", opts: ["гласный", "согласный"], ans: "гласный", hint: "гласный или согласный" },
        { name: "ударный", opts: ["ударный", "безударный"], ans: s.stressed ? "ударный" : "безударный", hint: "ударный или безударный" }
      ];
    }
    return [
      { name: "согласный", opts: ["гласный", "согласный"], ans: "согласный", hint: "гласный или согласный" },
      { name: "звонкий", opts: ["звонкий", "глухой"], ans: s.voiced ? "звонкий" : "глухой", hint: "звонкий или глухой" },
      { name: "парный", opts: ["парный", "непарный"], ans: s.paired ? "парный" : "непарный", hint: "парный или непарный" },
      { name: "твёрдый", opts: ["твёрдый", "мягкий"], ans: s.soft ? "мягкий" : "твёрдый", hint: "твёрдый или мягкий" }
    ];
  }

  var Phon = {
    analyze: analyze,
    setStress: setStress,
    questionsFor: questionsFor,
    isVowel: isVowel,
    isCons: isCons
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Phon;
  }

  /* ---------- Экран модуля ---------- */

  if (typeof Core === "undefined") return;

  var el = Core.el;
  var cleanup = null;

  // Слова с ударением: expected — индекс буквы с ударной гласной
  var WORDS = [
    { w: "парус", stress: 1 },
    { w: "кошка", stress: 1 },
    { w: "лодка", stress: 1 },
    { w: "собака", stress: 3 },
    { w: "медведь", stress: 4 },
    { w: "дерево", stress: 1 },
    { w: "ёлка", stress: 0 },
    { w: "мороз", stress: 3 },
    { w: "окно", stress: 3 },
    { w: "книга", stress: 2 },
    { w: "школа", stress: 2 },
    { w: "ветер", stress: 1 }
  ];

  Core.register({
    id: "phonetics",
    title: "Фонетический разбор",
    icon: "🔊",
    color: "linear-gradient(135deg, #ff7ac6, #9b8cff)",
    sub: "Слог, ударение, звуки и их признаки. Можно ввести своё слово.",
    render: renderPhonetics,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  function renderPhonetics(root) {
    var st = {
      entry: null,        // { word, stress (ожидаемый индекс буквы или null), custom }
      an: null,
      phase: "stress",    // "stress" | "sounds" | "done"
      soundIdx: 0,
      qIdx: 0,
      mistakes: 0
    };

    var wordLine = el("div", { class: "phon-word" });
    var sheet = el("div", { class: "phon-sheet" });
    var prompt = el("div", { class: "phon-prompt" });
    var promptSub = el("div", { class: "phon-sub" });
    var choices = el("div", { class: "phon-choices" });
    var feedbackEl = el("div", { class: "feedback" });
    var summary = el("div", { class: "phon-summary" });
    var wordInput = el("input", { class: "input", type: "text", maxlength: "14", placeholder: "Своё слово", style: "width:220px" });
    var listHost = el("div", { class: "row" });

    root.appendChild(el("div", { class: "phon" },
      el("div", { class: "card row" },
        el("span", { class: "label", text: "Слово" }),
        wordInput,
        el("button", { class: "btn gold small", text: "Разобрать", onclick: function () {
          var v = wordInput.value.trim().toLowerCase();
          if (!/^[а-яё]{1,14}$/.test(v)) { Core.toast("Введите слово русскими буквами (до 14 букв)"); return; }
          startWord({ word: v, stress: null, custom: true });
        } }),
        el("button", { class: "btn alt small", text: "Случайное", onclick: function () {
          startWord(pickRandom());
        } })
      ),
      el("div", { class: "card", style: "margin-top:16px" },
        el("div", { class: "label", text: "Готовые слова" }),
        el("div", { class: "row", style: "margin-top:10px" }, WORDS.map(function (it) {
          return el("button", { class: "btn alt small", text: it.w, onclick: function () { startWord(it); } });
        }))
      ),
      el("div", { class: "card phon-board", style: "margin-top:16px" },
        wordLine,
        el("div", { class: "row", style: "margin-top:6px" }, summary),
        sheet
      ),
      el("div", { class: "phon-task" },
        el("div", { class: "phon-task-head" }, prompt, promptSub),
        choices,
        feedbackEl
      )
    ));

    function pickRandom() {
      return WORDS[Math.floor(Math.random() * WORDS.length)];
    }

    /* --- Слово --- */

    function startWord(item) {
      if (!item) return;
      // Готовые слова хранятся как {w, stress}, своё слово — как {word, custom}
      var entry = {
        word: item.word || item.w,
        stress: item.stress === undefined ? null : item.stress,
        custom: !!item.custom
      };
      var an = analyze(entry.word);
      st.entry = entry;
      st.an = an;
      st.phase = "stress";
      st.soundIdx = 0;
      st.qIdx = 0;
      st.mistakes = 0;
      // Ударение ученик отмечает сам; для готовых слов оно известно заранее
      Core.clearFeedback(feedbackEl);
      draw();
    }

    function draw() {
      drawWord();
      drawSheet();
      drawTask();
      summary.textContent = "";
      if (st.an) {
        summary.appendChild(el("span", { class: "label",
          text: "Букв: " + st.an.letters.length + ", звуков: " + st.an.sounds.length +
                ", слогов: " + st.an.syllables.length }));
      }
    }

    // Слово с буквами. В фазе ударения гласные нажимаются
    function drawWord() {
      Core.clear(wordLine);
      if (!st.an) {
        wordLine.appendChild(el("div", { class: "lead", text: "Выберите слово или введите своё." }));
        return;
      }
      var an = st.an;
      var stressedLi = null;
      an.sounds.forEach(function (s) { if (s.stressed) stressedLi = s.li; });

      an.letters.forEach(function (ch, i) {
        if (an.cuts.indexOf(i) !== -1) wordLine.appendChild(el("span", { class: "phon-cut", text: "|" }));
        var isV = isVowel(ch);
        var cls = "phon-letter" + (isV ? " vowel" : "") + (i === stressedLi ? " stressed" : "");
        var text = ch + (i === stressedLi ? "́" : "");
        var canPick = st.phase === "stress" && isV;
        wordLine.appendChild(el("button", {
          class: cls + (canPick ? " pickable" : ""),
          text: text,
          disabled: !canPick,
          onclick: canPick ? function () { onStressPick(i); } : null
        }));
      });
    }

    /* --- Звуки столбиком --- */

    function drawSheet() {
      Core.clear(sheet);
      if (!st.an) return;
      sheet.appendChild(el("div", { class: "label", text: "Звуки столбиком" }));
      st.an.sounds.forEach(function (s, idx) {
        var active = st.phase === "sounds" && idx === st.soundIdx;
        // Сколько признаков уже записано в строку звука
        var answered = st.phase === "done" || (st.phase === "sounds" && idx < st.soundIdx)
          ? questionsFor(s).length
          : (active ? st.qIdx : 0);
        var row = el("div", { class: "phon-row" + (active ? " active" : "") + (answered > 0 && !active ? " done" : "") });
        row.appendChild(el("div", { class: "phon-letter-block", text: s.letter }));
        row.appendChild(el("div", { class: "phon-arrow", text: "→" }));
        row.appendChild(el("div", { class: "phon-sound-block " + s.kind, text: "[" + (s.symbol || s.sym) + "]" }));
        var chips = el("div", { class: "phon-chips" });
        questionsFor(s).slice(0, answered).forEach(function (q) {
          chips.appendChild(el("span", { class: "phon-chip " + chipClass(q.ans), text: q.ans }));
        });
        row.appendChild(chips);
        sheet.appendChild(row);
      });
    }

    function chipClass(text) {
      if (text === "гласный" || text === "согласный") return "c-type";
      if (text === "ударный" || text === "безударный") return "c-stress";
      if (text === "звонкий" || text === "глухой") return "c-voice";
      if (text === "парный" || text === "непарный") return "c-pair";
      return "c-soft";
    }

    /* --- Задание --- */

    function drawTask() {
      Core.clear(choices);
      if (!st.an) {
        prompt.textContent = "Выберите слово, чтобы начать разбор";
        promptSub.textContent = "";
        return;
      }
      if (st.phase === "stress") {
        prompt.textContent = "Найдите ударный гласный и нажмите на него в слове";
        promptSub.textContent = st.entry.custom
          ? "Слово своё: отметьте ударение любой гласной."
          : "Ударение ставится на одну гласную букву.";
        return;
      }
      if (st.phase === "sounds") {
        var s = st.an.sounds[st.soundIdx];
        var q = questionsFor(s)[st.qIdx];
        prompt.textContent = "Нажми на признак звука [" + (s.symbol || s.sym) + "] — запись вылетит!";
        promptSub.textContent = "Сейчас нужен признак: " + q.hint + ".";
        q.opts.forEach(function (opt) {
          choices.appendChild(el("button", {
            class: "btn " + chipBtnClass(opt),
            text: opt,
            onclick: function () { onChoice(opt, q.ans); }
          }));
        });
        return;
      }
      // done
      prompt.textContent = "Слово разобрано!";
      promptSub.textContent = "[" + transcription(st.an) + "]";
      choices.appendChild(el("button", { class: "btn gold", text: "Следующее слово", onclick: function () {
        startWord(st.entry.custom ? pickRandom() : nextWord(st.entry));
      } }));
      choices.appendChild(el("button", { class: "btn alt", text: "Тот же разбор заново", onclick: function () {
        startWord(st.entry);
      } }));
    }

    function chipBtnClass(opt) {
      return chipClass(opt) === "c-type" ? "alt" : (opt === "парный" || opt === "непарный" ? "violet" : "blue");
    }

    function transcription(an) {
      return an.sounds.map(function (s) { return s.symbol || s.sym; }).join(" ");
    }

    function nextWord(entry) {
      var i = -1;
      WORDS.forEach(function (x, idx) { if (x.w === entry.word) i = idx; });
      return WORDS[(i + 1) % WORDS.length];
    }

    /* --- Ответы --- */

    function onStressPick(letterIdx) {
      var entry = st.entry;
      if (!entry.custom && entry.stress !== null && letterIdx !== entry.stress) {
        st.mistakes++;
        Core.feedback(feedbackEl, false, "Не то. Ударение в другой гласной");
        return;
      }
      setStress(st.an, letterIdx);
      st.phase = "sounds";
      st.soundIdx = 0;
      st.qIdx = 0;
      Core.feedback(feedbackEl, true, "Верно! Ударение найдено. Теперь звуки.");
      draw();
    }

    function onChoice(picked, expected) {
      if (picked !== expected) {
        st.mistakes++;
        Core.feedback(feedbackEl, false, "Попробуйте ещё");
        return;
      }
      var s = st.an.sounds[st.soundIdx];
      var qs = questionsFor(s);
      st.qIdx++;
      if (st.qIdx >= qs.length) {
        // звук разобран полностью
        st.qIdx = 0;
        st.soundIdx++;
        if (st.soundIdx >= st.an.sounds.length) {
          finishWord();
          return;
        }
      }
      Core.feedback(feedbackEl, true, "Запись вылетела!");
      draw();
    }

    function finishWord() {
      st.phase = "done";
      var gained = st.mistakes === 0 ? 2 : 1;
      Core.feedback(feedbackEl, true, "Молодцы! +" + gained + " ★");
      Core.addStar(gained, feedbackEl);
      draw();
    }

    /* --- Старт --- */

    startWord(WORDS[0]);
  }
})();
