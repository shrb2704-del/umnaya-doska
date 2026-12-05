/* ===== Фонетический разбор =====
 * Разбор слова: ударение, слоги, звуки столбиком и их признаки
 * (гласный/согласный, ударный/безударный, звонкий/глухой,
 * парный/непарный, твёрдый/мягкий). До трёх учеников одновременно.
 *
 * Транскрипция строится по школьным правилам:
 *  - безударные о → [а], е и я → [и] (на конце слова е → [э], я → [а]);
 *  - после ж, ш, ц: и → [ы], безударная е → [ы];
 *  - парные звонкие оглушаются на конце слова и перед глухими,
 *    парные глухие озвончаются перед б, г, д, ж, з.
 *  - ь перед и, о даёт [й']: воробьи → [вараб'й'и], бульон → [бул'й'он].
 * Не учитываются: непроизносимые согласные (солнце), -тся/-ться,
 * «что», -ого/-его, сч/зч, удвоенные согласные.
 */
(function () {
  "use strict";

  var VOWEL_LETTERS = "аоуыэиеёюя";
  var VOWEL_SOUND = { "а": "а", "о": "о", "у": "у", "ы": "ы", "э": "э", "и": "и",
                      "е": "э", "ё": "о", "ю": "у", "я": "а" };
  var IOTATED = "еёюя";
  var CONSONANTS = "бвгджзйклмнпрстфхцчшщ";
  var VOICED = "бвгджзйлмнр";          // звонкие
  var PAIRED_VOICE = "бвгджзпфктшс";   // парные по звонкости-глухости
  var ALWAYS_HARD = "жшц";
  var ALWAYS_SOFT = "чщй";
  var TO_VOICELESS = { "б": "п", "в": "ф", "г": "к", "д": "т", "ж": "ш", "з": "с" };
  var TO_VOICED = { "п": "б", "ф": "в", "к": "г", "т": "д", "ш": "ж", "с": "з" };
  var VOICING_TRIGGERS = "бгджз";      // перед ними глухой становится звонким

  function isVowel(ch) { return VOWEL_LETTERS.indexOf(ch) !== -1; }
  function isCons(ch) { return CONSONANTS.indexOf(ch) !== -1; }

  /* ---------- Разбор слова (без DOM, проверяется в Node) ---------- */

  function makeCons(li, letter, sym, soft) {
    return { li: li, letter: letter, kind: "cons", sym: sym, soft: soft, stressed: false };
  }

  function finishCons(s) {
    s.voiced = VOICED.indexOf(s.sym) !== -1;
    s.paired = PAIRED_VOICE.indexOf(s.sym) !== -1;
    s.symbol = s.sym + (s.soft ? "'" : "");
  }

  // Слоги: каждая гласная — слог, слог стремится быть открытым (ко|шка, со|сна).
  // К предыдущему слогу отходят только й (чай|ник) и сонорные л, м, н, р
  // перед шумной согласной (пар|та, сум|ка, конь|ки).
  var SONORANT = "лмнр";

  function splitSyllables(letters) {
    var nuclei = [];
    for (var j = 0; j < letters.length; j++) if (isVowel(letters[j])) nuclei.push(j);

    var cuts = [];
    for (var k = 0; k + 1 < nuclei.length; k++) {
      var a = nuclei[k], b = nuclei[k + 1];
      var consPos = [];
      for (var m = a + 1; m < b; m++) if (isCons(letters[m])) consPos.push(m);
      var cut;
      var first = consPos.length ? letters[consPos[0]] : "";
      var second = consPos.length > 1 ? letters[consPos[1]] : "";
      if (consPos.length === 0) cut = b;
      else if (first === "й") cut = consPos[0] + 1;
      else if (SONORANT.indexOf(first) !== -1 && second !== "" &&
               SONORANT.indexOf(second) === -1 && second !== "й") cut = consPos[0] + 1;
      else cut = consPos[0];
      // ь и ъ остаются со своей согласной: конь|ки
      while (cut < b && (letters[cut] === "ь" || letters[cut] === "ъ")) cut++;
      cuts.push(cut);
    }

    var syllables = [];
    var start = 0;
    cuts.forEach(function (c) {
      syllables.push(letters.slice(start, c).join(""));
      start = c;
    });
    syllables.push(letters.slice(start).join(""));
    return { cuts: cuts, syllables: syllables, nuclei: nuclei };
  }

  /* Полный разбор. stressLi — номер буквы с ударной гласной (или null:
   * тогда безударные гласные не меняются).
   */
  function analyze(raw, stressLi) {
    var word = String(raw).toLowerCase();
    var letters = word.split("");
    var sounds = [];
    var hasStress = stressLi !== null && stressLi !== undefined;
    var i, s;

    for (i = 0; i < letters.length; i++) {
      var ch = letters[i];
      var prev = i > 0 ? letters[i - 1] : "";
      var next = i + 1 < letters.length ? letters[i + 1] : "";

      if (ch === "ь" || ch === "ъ") continue; // знаки звука не дают

      if (isVowel(ch)) {
        // е, ё, ю, я в начале слова, после гласной и после ь/ъ дают два звука: [й'] + гласный
        var iot = IOTATED.indexOf(ch) !== -1 && (i === 0 || isVowel(prev) || prev === "ь" || prev === "ъ");
        // разделительный ь перед и, о: воробьи, бульон
        if (iot || ((ch === "и" || ch === "о") && prev === "ь")) {
          sounds.push(makeCons(i, ch, "й", true));
        }
        sounds.push({ li: i, letter: ch, kind: "vowel", sym: VOWEL_SOUND[ch],
                      stressed: hasStress && i === stressLi });
        continue;
      }

      if (isCons(ch)) {
        var soft;
        if (ALWAYS_HARD.indexOf(ch) !== -1) soft = false;
        else if (ALWAYS_SOFT.indexOf(ch) !== -1) soft = true;
        else soft = next === "ь" || (next !== "" && "еёюяи".indexOf(next) !== -1);
        sounds.push(makeCons(i, ch, ch, soft));
      }
    }

    // Гласные: и → [ы] после ж, ш, ц; безударные о, е, я, а меняются
    for (i = 0; i < sounds.length; i++) {
      s = sounds[i];
      if (s.kind !== "vowel") continue;
      var before = i > 0 && sounds[i - 1].kind === "cons" ? sounds[i - 1].letter : "";
      var afterHard = before !== "" && ALWAYS_HARD.indexOf(before) !== -1 && sounds[i - 1].sym !== "й";
      var isLast = s.li === letters.length - 1;

      if (s.letter === "и" && afterHard) s.sym = "ы";
      if (!hasStress || s.stressed) continue;

      if (s.letter === "о") s.sym = "а";
      else if (s.letter === "е") s.sym = isLast ? "э" : (afterHard ? "ы" : "и");
      else if (s.letter === "я") s.sym = isLast ? "а" : "и";
      else if (s.letter === "а" && (before === "ч" || before === "щ") && s.li < stressLi) s.sym = "и";
    }

    // Согласные: оглушение и озвончение, идём с конца слова
    for (i = sounds.length - 1; i >= 0; i--) {
      s = sounds[i];
      if (s.kind !== "cons") continue;
      var nx = sounds[i + 1];
      if (!nx) {
        if (TO_VOICELESS[s.sym]) s.sym = TO_VOICELESS[s.sym];
      } else if (nx.kind === "cons") {
        var nextVoiced = VOICED.indexOf(nx.sym) !== -1;
        if (!nextVoiced && TO_VOICELESS[s.sym]) s.sym = TO_VOICELESS[s.sym];
        else if (VOICING_TRIGGERS.indexOf(nx.sym) !== -1 && TO_VOICED[s.sym]) s.sym = TO_VOICED[s.sym];
      }
    }

    sounds.forEach(function (x) {
      if (x.kind === "cons") finishCons(x);
      else x.symbol = x.sym;
    });

    var syl = splitSyllables(letters);
    return {
      word: word,
      letters: letters,
      sounds: sounds,
      cuts: syl.cuts,
      syllables: syl.syllables,
      vowelLetterIdx: syl.nuclei
    };
  }

  // Какие признаки спрашивать у звука, по порядку
  function questionsFor(s) {
    if (s.kind === "vowel") {
      return [
        { opts: ["гласный", "согласный"], ans: "гласный", hint: "гласный или согласный" },
        { opts: ["ударный", "безударный"], ans: s.stressed ? "ударный" : "безударный", hint: "ударный или безударный" }
      ];
    }
    return [
      { opts: ["гласный", "согласный"], ans: "согласный", hint: "гласный или согласный" },
      { opts: ["звонкий", "глухой"], ans: s.voiced ? "звонкий" : "глухой", hint: "звонкий или глухой" },
      { opts: ["парный", "непарный"], ans: s.paired ? "парный" : "непарный", hint: "парный или непарный по звонкости-глухости" },
      { opts: ["твёрдый", "мягкий"], ans: s.soft ? "мягкий" : "твёрдый", hint: "твёрдый или мягкий" }
    ];
  }

  // Ударение ставим, если в слове больше одного слога
  function transcription(an) {
    var mark = an.vowelLetterIdx.length > 1;
    return an.sounds.map(function (s) {
      return s.symbol + (mark && s.stressed ? "\u0301" : "");
    }).join("");
  }

  // Слова для разбора: ударная гласная написана заглавной буквой (пАрус, Ёлка).
  // Подобраны так, чтобы транскрипция строилась по правилам выше.
  var MARKED = [
    "пАрус", "кОшка", "лОдка", "собАка", "медвЕдь", "дЕрево", "Ёлка", "морОз", "окнО", "кнИга",
    "шкОла", "вЕтер", "зимА", "лисА", "водА", "рекА", "травА", "совА", "грИб", "дУб", "сАд",
    "Ёжик", "Яма", "юлА", "мЯч", "чАшка", "щУка", "жирАф", "шИшка", "лЫжи", "ежИ", "конькИ",
    "письмО", "дЕнь", "пЕнь", "кОнь", "сОль", "зУб", "нОж", "глАз", "скАзка", "лОжка", "трАвка",
    "берЁза", "ворОна", "корОва", "зАяц", "пятнО", "часЫ", "язЫк", "пОле", "мОре", "дЫня",
    "рЫба", "мАма", "кАша", "лунА", "гУсь", "кОт", "дОм", "сЫр", "мАк", "сОк", "слОн", "вОлк",
    "жУк", "рукА", "ногА", "горА", "игрА", "соснА", "веснА", "метлА", "пилА", "тИгр", "крАб",
    "хлЕб", "лУг", "мЁд", "лЁд", "дрУг", "флАг", "сапОг", "утЮг", "клЮч", "мЫшь", "нОчь", "пЕчь",
    "тЕнь", "лОсь", "рЫсь", "бОбр", "вЕтка", "сУмка", "бЕлка", "мАйка", "чАйник", "рЫбка",
    "шУбка", "дорОжка", "кнИжка", "берЁзка", "малИна", "капУста", "моркОвь", "молокО", "сорОка",
    "ворОта", "машИна", "цИрк", "цыплЁнок", "огурЕц", "улИтка", "ромАшка", "лягУшка", "петУх",
    "верблЮд", "кабАн", "барсУк", "Юбка", "Якорь", "Ёрш", "вьЮга", "семьЯ", "плАтье", "ружьЁ",
    "воробЕй", "соловЕй", "чАйка", "щенОк", "щЁтка", "чулОк", "пальтО", "тетрАдь", "учИтель",
    "ученИк", "урОк", "пАрта", "доскА", "пенАл", "рУчка", "мЕл", "глОбус", "рисУнок", "рАдуга",
    "Облако", "тУча", "грозА", "Иней", "сугрОб", "катОк", "сАнки", "гОрка", "шАпка", "шАрф",
    "вАрежки", "вАленки", "лопАта", "ведрО", "грибЫ", "Ягода", "землянИка", "орЕх", "жЁлудь",
    "бАбочка", "стрекозА", "муравЕй", "пчелА", "осА", "паУк", "дЯтел", "фИлин", "лАсточка"
  ];

  // { w: "парус", stress: 1 } — stress: номер ударной буквы (счёт с нуля)
  var WORDS = MARKED.map(function (m) {
    var stress = -1;
    for (var i = 0; i < m.length; i++) {
      if (m.charAt(i) !== m.charAt(i).toLowerCase()) stress = i;
    }
    return { w: m.toLowerCase(), stress: stress };
  });

  var Phon = {
    analyze: analyze,
    questionsFor: questionsFor,
    transcription: transcription,
    splitSyllables: splitSyllables,
    WORDS: WORDS,
    isVowel: isVowel
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Phon;
  }

  /* ---------- Экран задания ---------- */

  if (typeof Core === "undefined") return;

  var el = Core.el;
  var cleanup = null;

  Core.register({
    id: "phonetics",
    title: "Фонетический разбор",
    icon: "phonetics",
    stat: { value: WORDS.length, forms: ["слово", "слова", "слов"], label: "для разбора" },
    color: "linear-gradient(135deg, #ff6fb5, #8b5cf6)",
    sub: "Ударение, слоги, звуки и их признаки. Три ученика разбирают слова одновременно.",
    render: renderPhonetics,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  function chipClass(text) {
    if (text === "гласный" || text === "согласный") return "c-type";
    if (text === "ударный" || text === "безударный") return "c-stress";
    if (text === "звонкий" || text === "глухой") return "c-voice";
    if (text === "парный" || text === "непарный") return "c-pair";
    return "c-soft";
  }

  function renderPhonetics(root) {
    var deck = Core.deck("phonetics", WORDS.map(function (x) { return x.w; }));
    var shared = {
      same: false,     // одно слово на всех или каждому своё
      common: null,    // общее слово (в том числе своё слово учителя)
      finished: 0,     // сколько игроков уже закончили общее слово
      shown: {}        // какое слово сейчас у какого игрока
    };
    var roundTimer = null;

    // index — номер игрока: ему не достанется слово, которое сейчас у соседа
    function dealEntry(index) {
      var busy = Object.keys(shared.shown).map(function (k) { return shared.shown[k]; });
      var w = deck.next(busy);
      if (index !== undefined) shared.shown[index] = w;
      for (var i = 0; i < WORDS.length; i++) {
        if (WORDS[i].w === w) return { word: w, stress: WORDS[i].stress, custom: false };
      }
      return { word: w, stress: null, custom: true };
    }

    var split = Core.createSplit(root, function (body, ctx) {
      return buildPanel(body, ctx);
    });

    // Любая перерисовка экранов (в том числе смена их числа) — новый круг
    split.onRebuild = function () {
      shared.finished = 0;
      shared.shown = {};
    };

    var wordInput = el("input", { class: "input", type: "text", maxlength: "14", placeholder: "Своё слово", style: "width:200px" });
    var modeHost = el("div", {});

    function drawMode() {
      Core.clear(modeHost);
      modeHost.appendChild(Core.seg([
        { value: false, label: "Каждому своё слово" },
        { value: true, label: "Одно слово на всех" }
      ], shared.same, function (v) { shared.same = v; newRound(null); }));
    }

    // Новый круг: всем раздаём слова заново
    function newRound(customEntry) {
      clearTimeout(roundTimer);
      shared.finished = 0;
      shared.shown = {};
      shared.common = customEntry || (shared.same ? dealEntry() : null);
      drawMode();
      split.rebuild();
    }

    split.controls.appendChild(modeHost);
    split.controls.appendChild(el("button", { class: "btn gold small", text: "Новые слова", onclick: function () { newRound(null); } }));
    split.controls.appendChild(wordInput);
    split.controls.appendChild(el("button", { class: "btn alt small", text: "Разобрать", onclick: function () {
      var v = wordInput.value.trim().toLowerCase();
      if (!/^[а-яё]{1,14}$/.test(v)) { Core.toast("Введите слово русскими буквами (до 14 букв)"); return; }
      if (analyze(v, null).sounds.length === 0) { Core.toast("В этом слове нет звуков"); return; }
      wordInput.value = "";
      newRound({ word: v, stress: null, custom: true });
    } }));

    /* --- Экран одного игрока --- */

    function buildPanel(body, ctx) {
      var st = {
        entry: null,
        an: null,
        phase: "stress",   // "stress" | "sounds" | "done"
        soundIdx: 0,
        qIdx: 0,
        mistakes: 0,
        place: 0
      };

      var wordLine = el("div", { class: "phon-word" });
      var info = el("div", { class: "phon-info label" });
      var sheet = el("div", { class: "phon-sheet" });
      var prompt = el("div", { class: "phon-prompt" });
      var promptSub = el("div", { class: "phon-sub" });
      var choices = el("div", { class: "phon-choices" });
      var feedbackEl = el("div", { class: "feedback" });

      body.appendChild(el("div", { class: "phon" },
        wordLine,
        info,
        el("div", { class: "phon-task" }, prompt, promptSub, choices, feedbackEl),
        sheet
      ));

      function start(entry) {
        st.entry = entry;
        st.an = analyze(entry.word, null);
        st.phase = st.an.vowelLetterIdx.length ? "stress" : "sounds";
        st.soundIdx = 0;
        st.qIdx = 0;
        st.mistakes = 0;
        st.place = 0;
        Core.clearFeedback(feedbackEl);
        draw();
      }

      function draw() {
        drawWord();
        drawSheet();
        drawTask();
        var an = st.an;
        info.textContent = "Букв: " + an.letters.length +
          (st.phase === "stress" ? "" : ", звуков: " + an.sounds.length) +
          ", слогов: " + an.vowelLetterIdx.length;
      }

      // Слово по буквам. Пока ищем ударение, гласные нажимаются
      function drawWord() {
        Core.clear(wordLine);
        var an = st.an;
        var stressedLi = null;
        an.sounds.forEach(function (s) { if (s.stressed) stressedLi = s.li; });

        an.letters.forEach(function (ch, i) {
          if (an.cuts.indexOf(i) !== -1) wordLine.appendChild(el("span", { class: "phon-cut", text: "|" }));
          var canPick = st.phase === "stress" && isVowel(ch);
          var cls = "phon-letter" + (isVowel(ch) ? " vowel" : "") +
            (i === stressedLi ? " stressed" : "") + (canPick ? " pickable" : "");
          wordLine.appendChild(el("button", {
            class: cls,
            text: ch + (i === stressedLi ? "́" : ""),
            disabled: !canPick,
            onclick: canPick ? function () { onStressPick(i); } : null
          }));
        });
      }

      // Звуки столбиком: признаки появляются по мере ответов
      function drawSheet() {
        Core.clear(sheet);
        if (st.phase === "stress") return;
        st.an.sounds.forEach(function (s, idx) {
          var active = st.phase === "sounds" && idx === st.soundIdx;
          var qs = questionsFor(s);
          var answered = st.phase === "done" || idx < st.soundIdx ? qs.length : (active ? st.qIdx : 0);
          var row = el("div", { class: "phon-row" + (active ? " active" : "") });
          row.appendChild(el("div", { class: "phon-letter-block", text: s.letter }));
          row.appendChild(el("div", { class: "phon-sound-block " + s.kind, text: "[" + s.symbol + "]" }));
          var chips = el("div", { class: "phon-chips" });
          qs.slice(0, answered).forEach(function (q) {
            chips.appendChild(el("span", { class: "phon-chip " + chipClass(q.ans), text: q.ans }));
          });
          row.appendChild(chips);
          sheet.appendChild(row);
        });
      }

      function drawTask() {
        Core.clear(choices);
        if (st.phase === "stress") {
          prompt.textContent = "Найди ударную гласную и нажми на неё";
          promptSub.textContent = st.entry.custom ? "Своё слово: ударение не проверяется" : "";
          return;
        }
        if (st.phase === "sounds") {
          var s = st.an.sounds[st.soundIdx];
          if (!s) {
            prompt.textContent = "В этом слове нет звуков";
            promptSub.textContent = "";
            return;
          }
          var q = questionsFor(s)[st.qIdx];
          prompt.textContent = "Звук [" + s.symbol + "] — выбери признак";
          promptSub.textContent = "Сейчас: " + q.hint + "?";
          q.opts.forEach(function (opt) {
            choices.appendChild(el("button", {
              class: "btn chip-btn " + chipClass(opt),
              text: opt,
              onclick: function () { onChoice(opt, q.ans); }
            }));
          });
          return;
        }
        prompt.textContent = "Слово разобрано: [" + transcription(st.an) + "]";
        if (st.entry.custom) {
          // Своё слово модуль разбирает по правилам; исключения он не знает
          promptSub.textContent = "Транскрипция построена автоматически, проверьте её";
          choices.appendChild(el("button", { class: "btn gold", text: "Следующее слово", onclick: function () { start(dealEntry(ctx.index)); } }));
        } else if (shared.common) {
          promptSub.textContent = st.place === 1 ? "Первое место!" : st.place + "-е место. Ждём новое слово.";
        } else {
          promptSub.textContent = "";
          choices.appendChild(el("button", { class: "btn gold", text: "Следующее слово", onclick: function () { start(dealEntry(ctx.index)); } }));
        }
      }

      function onStressPick(letterIdx) {
        var entry = st.entry;
        if (!entry.custom && entry.stress !== null && letterIdx !== entry.stress) {
          st.mistakes++;
          Core.feedback(feedbackEl, false, "Ударение падает на другую гласную");
          return;
        }
        st.an = analyze(entry.word, letterIdx);
        st.phase = "sounds";
        st.soundIdx = 0;
        st.qIdx = 0;
        Core.feedback(feedbackEl, true, entry.custom ? "Ударение отмечено. Теперь звуки" : "Верно! Теперь звуки");
        draw();
      }

      function onChoice(picked, expected) {
        if (st.phase !== "sounds") return;
        if (picked !== expected) {
          st.mistakes++;
          Core.feedback(feedbackEl, false, "Попробуй ещё");
          return;
        }
        st.qIdx++;
        if (st.qIdx >= questionsFor(st.an.sounds[st.soundIdx]).length) {
          st.qIdx = 0;
          st.soundIdx++;
          if (st.soundIdx >= st.an.sounds.length) {
            finishWord();
            return;
          }
        }
        Core.feedback(feedbackEl, true, "Верно!");
        draw();
      }

      function finishWord() {
        st.phase = "done";
        if (shared.common) {
          shared.finished++;
          st.place = shared.finished;
        }
        // Без ошибок — 2 звезды, до трёх ошибок — 1, наугад — без звезды
        var gained = st.mistakes === 0 ? 2 : (st.mistakes <= 3 ? 1 : 0);
        if (gained > 0) {
          Core.feedback(feedbackEl, true, "Молодец! +" + gained + " ★");
          ctx.addStar(gained, feedbackEl);
        } else {
          Core.feedback(feedbackEl, true, "Готово. Много ошибок — в этот раз без звезды");
        }
        draw();
        // Общее слово разобрали все: через несколько секунд раздаём новое
        if (shared.same && shared.common && !shared.common.custom && shared.finished >= split.count()) {
          clearTimeout(roundTimer);
          roundTimer = setTimeout(function () { newRound(null); }, 4000);
        }
      }

      start(shared.common || dealEntry(ctx.index));
      return {};
    }

    cleanup = function () {
      clearTimeout(roundTimer);
      split.destroy();
    };
    newRound(null);
  }
})();
