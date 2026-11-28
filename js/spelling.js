/* ===== Модуль 4: Словарные слова и орфограммы =====
 * Слова с пропущенной буквой. Ученик выбирает букву из вариантов.
 * Подсказка — правило. Считаются правильные ответы подряд.
 */
(function () {
  "use strict";

  // t — слово с «_» вместо пропущенной буквы; a — верная буква;
  // o — варианты ответа; r — правило; g — группа (для фильтра)
  var ITEMS = [
    { g: "shi", t: "ж_раф", a: "и", o: ["и", "ы", "е"], r: "Жи и ши пишем с буквой И: ж-и-раф." },
    { g: "shi", t: "ш_шка", a: "и", o: ["и", "ы", "а"], r: "Жи и ши пишем с буквой И: ш-и-шка." },
    { g: "shi", t: "ж_ть", a: "и", o: ["и", "ы", "у"], r: "Жи и ши пишем с буквой И: ж-и-ть." },
    { g: "shi", t: "ш_рокий", a: "и", o: ["и", "ы", "е"], r: "Жи и ши пишем с буквой И: ш-и-рокий." },
    { g: "cha", t: "ч_сы", a: "а", o: ["а", "о", "у"], r: "Ча и ща пишем с буквой А: ч-а-сы." },
    { g: "cha", t: "ч_ща", a: "а", o: ["а", "о", "я"], r: "Ча и ща пишем с буквой А: ч-а-ща." },
    { g: "cha", t: "щ_ка", a: "у", o: ["у", "ю", "а"], r: "Чу и щу пишем с буквой У: щ-у-ка." },
    { g: "cha", t: "ч_до", a: "у", o: ["у", "ю", "а"], r: "Чу и щу пишем с буквой У: ч-у-до." },
    { g: "bezud", t: "л_сок", a: "е", o: ["е", "и", "я"], r: "Проверь: лес (ударное Е). Значит пишем Е: лесок." },
    { g: "bezud", t: "в_рона", a: "о", o: ["о", "а", "е"], r: "Проверь: вороны (ударное О). Значит пишем О: ворона." },
    { g: "bezud", t: "в_сна", a: "е", o: ["е", "и", "я"], r: "Проверь: вёсны (ударное Ё, пишем Е). Значит: весна." },
    { g: "bezud", t: "д_рево", a: "е", o: ["е", "и", "а"], r: "Проверь: деревья (ударное Е). Значит: дерево." },
    { g: "pair", t: "са_", a: "д", o: ["д", "т", "з"], r: "Проверь: сады. Слышим Д, значит пишем Д на конце: сад." },
    { g: "pair", t: "хле_", a: "б", o: ["б", "п", "в"], r: "Проверь: хлеба. Слышим Б, значит пишем Б: хлеб." },
    { g: "pair", t: "гри_", a: "б", o: ["б", "п", "в"], r: "Проверь: грибы. Слышим Б, значит пишем Б: гриб." },
    { g: "pair", t: "дру_", a: "г", o: ["г", "к", "х"], r: "Проверь: друзья. Слышим Г, значит пишем Г: друг." },
    { g: "pair", t: "но_", a: "с", o: ["с", "з", "ш"], r: "Проверь: носа. Слышим С, значит пишем С: нос." },
    { g: "dict", t: "к_рандаш", a: "а", o: ["а", "о", "е"], r: "Словарное слово. Запомни: карандаш." },
    { g: "dict", t: "ш_фёр", a: "о", o: ["о", "а", "е"], r: "Словарное слово. Запомни: шофёр." },
    { g: "dict", t: "пр_здник", a: "а", o: ["а", "о", "е"], r: "Словарное слово. Запомни: праздник." },
    { g: "dict", t: "к_пуста", a: "а", o: ["а", "о", "у"], r: "Словарное слово. Запомни: капуста." },
    { g: "dict", t: "с_бака", a: "о", o: ["о", "а", "и"], r: "Словарное слово. Запомни: собака." }
  ];

  var GROUPS = [
    { id: "all", label: "Все" },
    { id: "shi", label: "жи-ши, ча-ща" },
    { id: "bezud", label: "Безударные" },
    { id: "pair", label: "Парные на конце" },
    { id: "dict", label: "Словарные" }
  ];

  var SESSION = 10;
  var VOWELS = "аоуыиеёюя";
  var CONS = "бвгджзклмнпрстфхцчшщ";

  var el = Core.el;
  var cleanup = null;

  Core.register({
    id: "spelling",
    title: "Словарные слова и орфограммы",
    icon: "✏️",
    color: "linear-gradient(135deg, #9b8cff, #4da3ff)",
    sub: "Вставь пропущенную букву. Подсказки по правилам и счёт правильных подряд.",
    render: renderSpelling,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  function renderSpelling(root) {
    var st = {
      group: "all",
      queue: [],
      index: 0,
      streak: 0,
      best: 0,
      correct: 0,
      answered: false,
      hintShown: false,
      mistakes: 0,
      custom: []
    };
    var nextTimer = null;

    var groupBox = el("div", { class: "seg" });
    var streakEl = el("span", { class: "label" });
    var wordEl = el("div", { class: "spell-word" });
    var ruleEl = el("div", { class: "hint-box hidden" });
    var choicesEl = el("div", { class: "spell-choices" });
    var feedbackEl = el("div", { class: "feedback" });
    var progressEl = el("span", { class: "label" });
    var hintBtn = el("button", { class: "btn alt", text: "Подсказка", onclick: showHint });
    var nextBtn = el("button", { class: "btn gold hidden", text: "Дальше", onclick: nextItem });

    // Свое слово
    var cWord = el("input", { class: "input", type: "text", maxlength: "20", placeholder: "м_локо", style: "width:180px" });
    var cLetter = el("input", { class: "input", type: "text", maxlength: "1", placeholder: "о", style: "width:70px" });
    var cRule = el("input", { class: "input", type: "text", maxlength: "120", placeholder: "Правило (необязательно)", style: "width:280px" });

    root.appendChild(el("div", { class: "spelling" },
      el("div", { class: "card row" },
        el("span", { class: "label", text: "Тема" }),
        groupBox,
        progressEl,
        streakEl
      ),
      el("div", { class: "card spell-card", style: "margin-top:16px" },
        wordEl,
        ruleEl,
        choicesEl,
        el("div", { class: "row", style: "margin-top:14px; justify-content:center" }, hintBtn, nextBtn),
        feedbackEl
      ),
      el("div", { class: "card", style: "margin-top:16px" },
        el("div", { class: "label", text: "Своё слово: вместо пропущенной буквы напишите «_», затем верную букву" }),
        el("div", { class: "row", style: "margin-top:10px" },
          cWord, cLetter, cRule,
          el("button", { class: "btn green small", text: "Добавить", onclick: addCustom })
        ),
        el("div", { class: "label", style: "margin-top:8px", text: "Добавленное слово сразу становится первым в подборке." })
      )
    ));

    function drawGroups() {
      Core.clear(groupBox);
      GROUPS.forEach(function (g) {
        groupBox.appendChild(el("button", {
          class: "btn small " + (st.group === g.id ? "gold active" : "alt"),
          text: g.label,
          onclick: function () { st.group = g.id; startSession(); drawGroups(); }
        }));
      });
    }

    function pool() {
      var base = ITEMS.concat(st.custom);
      return st.group === "all" ? base : base.filter(function (x) { return x.g === st.group; });
    }

    function startSession() {
      clearTimeout(nextTimer);
      var p = Core.shuffle(pool());
      st.queue = p.slice(0, SESSION);
      st.index = 0;
      st.streak = 0;
      st.best = 0;
      st.correct = 0;
      st.answered = false;
      st.hintShown = false;
      st.mistakes = 0;
      showItem();
    }

    function currentItem() {
      return st.queue[st.index];
    }

    function showItem() {
      var it = currentItem();
      Core.clearFeedback(feedbackEl);
      ruleEl.classList.add("hidden");
      nextBtn.classList.add("hidden");
      hintBtn.disabled = false;
      st.answered = false;
      st.hintShown = false;
      st.mistakes = 0;

      if (!it) {
        showSummary();
        return;
      }

      progressEl.textContent = "Слово " + (st.index + 1) + " из " + st.queue.length;
      streakEl.textContent = "Подряд: " + st.streak + " (рекорд " + st.best + ")";

      Core.clear(wordEl);
      it.t.split("").forEach(function (ch) {
        if (ch === "_") wordEl.appendChild(el("span", { class: "gap", text: " " }));
        else wordEl.appendChild(el("span", { class: "letter", text: ch }));
      });

      Core.clear(choicesEl);
      Core.shuffle(it.o).forEach(function (opt) {
        choicesEl.appendChild(el("button", {
          class: "btn letter-btn " + letterClass(opt),
          text: opt,
          onclick: function () { answer(opt); }
        }));
      });
    }

    function letterClass(ch) {
      return VOWELS.indexOf(ch) !== -1 ? "blue" : "pink";
    }

    function showHint() {
      var it = currentItem();
      if (!it || st.answered) return;
      st.hintShown = true;
      ruleEl.classList.remove("hidden");
      ruleEl.textContent = it.r;
      hintBtn.disabled = true;
    }

    function answer(letter) {
      var it = currentItem();
      if (!it || st.answered) return;
      if (letter === it.a) {
        st.answered = true;
        st.correct++;
        st.streak++;
        st.best = Math.max(st.best, st.streak);
        fillGap(it.a);
        var gained = st.hintShown || st.mistakes > 0 ? 1 : 2;
        Core.feedback(feedbackEl, true, "Верно! +" + gained + " ★");
        Core.addStar(gained, feedbackEl);
        markChoice(letter, true);
        hintBtn.disabled = true;
        streakEl.textContent = "Подряд: " + st.streak + " (рекорд " + st.best + ")";
        nextBtn.classList.remove("hidden");
        nextTimer = setTimeout(nextItem, 1500);
      } else {
        st.mistakes++;
        st.streak = 0;
        streakEl.textContent = "Подряд: 0 (рекорд " + st.best + ")";
        markChoice(letter, false);
        Core.feedback(feedbackEl, false, "Не то. Попробуйте ещё");
        if (st.mistakes >= 1 && !st.hintShown) showHint();
      }
    }

    function fillGap(letter) {
      var gap = wordEl.querySelector(".gap");
      if (gap) {
        gap.textContent = letter;
        gap.className = "letter filled";
      }
    }

    function markChoice(letter, ok) {
      Array.prototype.forEach.call(choicesEl.querySelectorAll("button"), function (b) {
        if (b.textContent === letter) {
          b.classList.add(ok ? "ok-choice" : "bad-choice");
          if (!ok) {
            b.classList.add("shake");
            setTimeout(function () { b.classList.remove("shake"); }, 400);
          }
        }
      });
    }

    function nextItem() {
      clearTimeout(nextTimer);
      st.index++;
      showItem();
    }

    function showSummary() {
      Core.clear(wordEl);
      Core.clear(choicesEl);
      ruleEl.classList.add("hidden");
      hintBtn.disabled = true;
      nextBtn.classList.add("hidden");
      wordEl.appendChild(el("div", { class: "lead", text: "Подборка закончена" }));
      choicesEl.appendChild(el("div", { class: "row" },
        el("span", { class: "label", text: "Правильно: " + st.correct + " из " + st.queue.length }),
        el("span", { class: "label", text: "Лучшая серия: " + st.best }),
        el("button", { class: "btn gold", text: "Новая подборка", onclick: startSession })
      ));
      progressEl.textContent = "Готово";
      streakEl.textContent = "";
      Core.clearFeedback(feedbackEl);
      if (st.correct === st.queue.length && st.queue.length > 0) {
        Core.feedback(feedbackEl, true, "Все слова написаны верно!");
        Core.sound("win");
      }
    }

    function addCustom() {
      var t = cWord.value.trim().toLowerCase();
      var a = cLetter.value.trim().toLowerCase();
      var r = cRule.value.trim();
      var gaps = t.split("_").length - 1;
      if (gaps !== 1) { Core.toast("В слове должен быть ровно один знак «_»"); return; }
      if (!/^[а-яё]$/.test(a)) { Core.toast("Введите одну букву"); return; }
      // Варианты: верная буква и две случайные буквы того же типа (гласная или согласная)
      var pool = VOWELS.indexOf(a) !== -1 ? VOWELS : CONS;
      var opts = [a];
      var guard = 0;
      while (opts.length < 3 && guard++ < 100) {
        var c = pool.charAt(Math.floor(Math.random() * pool.length));
        if (opts.indexOf(c) === -1) opts.push(c);
      }
      var item = { g: "dict", t: t, a: a, o: opts, r: r || ("Пишем букву «" + a + "» по правилу или по словарю.") };
      st.custom.push(item);
      cWord.value = "";
      cLetter.value = "";
      cRule.value = "";
      startSession();
      st.queue.unshift(item); // своё слово — первым в подборке
      showItem();
      Core.toast("Слово добавлено и будет первым");
    }

    drawGroups();
    startSession();

    cleanup = function () {
      clearTimeout(nextTimer);
    };
  }
})();
