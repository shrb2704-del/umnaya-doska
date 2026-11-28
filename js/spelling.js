/* ===== Словарные слова и орфограммы =====
 * Слово с пропущенной буквой, ученик выбирает букву из вариантов.
 * Подсказка — правило. Считаются правильные ответы подряд.
 * До трёх учеников одновременно, у каждого свои слова без повторов.
 */
(function () {
  "use strict";

  // t — слово с «_» вместо пропущенной буквы; a — верная буква; o — варианты;
  // r — правило или проверочное слово
  function mk(g, t, a, o, r) { return { g: g, t: t, a: a, o: o, r: r }; }

  var SHI = "Жи и ши пишем с буквой И.";
  var CHA = "Ча и ща пишем с буквой А.";
  var CHU = "Чу и щу пишем с буквой У.";
  function check(word) { return "Проверочное слово: " + word + "."; }
  function dict(word) { return "Словарное слово. Запомни: " + word + "."; }

  var ITEMS = [
    // жи-ши
    mk("shi", "ж_раф", "и", ["и", "ы", "е"], SHI), mk("shi", "ш_шка", "и", ["и", "ы", "е"], SHI),
    mk("shi", "ж_ть", "и", ["и", "ы", "е"], SHI), mk("shi", "ш_рокий", "и", ["и", "ы", "е"], SHI),
    mk("shi", "маш_на", "и", ["и", "ы", "е"], SHI), mk("shi", "лыж_", "и", ["и", "ы", "я"], SHI),
    mk("shi", "ш_на", "и", ["и", "ы", "е"], SHI), mk("shi", "ж_знь", "и", ["и", "ы", "е"], SHI),
    mk("shi", "мыш_", "и", ["и", "ы", "я"], SHI), mk("shi", "пруж_на", "и", ["и", "ы", "е"], SHI),
    mk("shi", "карандаш_", "и", ["и", "ы", "я"], SHI), mk("shi", "ёж_к", "и", ["и", "ы", "е"], SHI),
    // ча-ща, чу-щу
    mk("shi", "ч_сы", "а", ["а", "я", "о"], CHA), mk("shi", "ч_ща", "а", ["а", "я", "о"], CHA),
    mk("shi", "ч_йка", "а", ["а", "я", "о"], CHA), mk("shi", "рощ_", "а", ["а", "я", "о"], CHA),
    mk("shi", "туч_", "а", ["а", "я", "о"], CHA), mk("shi", "пищ_", "а", ["а", "я", "о"], CHA),
    mk("shi", "задач_", "а", ["а", "я", "о"], CHA), mk("shi", "щ_ка", "у", ["у", "ю", "а"], CHU),
    mk("shi", "ч_до", "у", ["у", "ю", "о"], CHU), mk("shi", "ч_лок", "у", ["у", "ю", "а"], CHU),
    mk("shi", "ч_гун", "у", ["у", "ю", "о"], CHU),
    // безударные гласные, проверяемые ударением
    mk("bezud", "л_сок", "е", ["е", "и", "я"], check("лес")), mk("bezud", "в_сна", "е", ["е", "и", "я"], check("вёсны")),
    mk("bezud", "дер_во", "е", ["е", "и", "я"], check("дере́вья")), mk("bezud", "в_да", "о", ["о", "а", "у"], check("во́ды")),
    mk("bezud", "тр_ва", "а", ["а", "о", "у"], check("тра́вы")), mk("bezud", "г_ра", "о", ["о", "а", "у"], check("го́ры")),
    mk("bezud", "з_ма", "и", ["и", "е", "я"], check("зи́мы")), mk("bezud", "р_ка", "е", ["е", "и", "я"], check("ре́ки")),
    mk("bezud", "с_сна", "о", ["о", "а", "у"], check("со́сны")), mk("bezud", "з_мля", "е", ["е", "и", "я"], check("зе́мли")),
    mk("bezud", "ст_на", "е", ["е", "и", "я"], check("сте́ны")), mk("bezud", "гр_бы", "и", ["и", "е", "я"], check("гриб")),
    mk("bezud", "д_жди", "о", ["о", "а", "у"], check("дождь")), mk("bezud", "стр_на", "а", ["а", "о", "у"], check("стра́ны")),
    mk("bezud", "м_ря", "о", ["о", "а", "у"], check("мо́ре")), mk("bezud", "п_сьмо", "и", ["и", "е", "я"], check("пи́сьма")),
    mk("bezud", "п_тно", "я", ["я", "и", "е"], check("пя́тна")), mk("bezud", "ч_сло", "и", ["и", "е", "я"], check("чи́сла")),
    mk("bezud", "зв_зда", "е", ["е", "и", "я"], check("звёзды")), mk("bezud", "с_ва", "о", ["о", "а", "у"], check("со́вы")),
    mk("bezud", "л_са", "и", ["и", "я", "ю"], check("ли́сы")),
    // парные согласные
    mk("pair", "са_", "д", ["д", "т", "з"], check("сады")), mk("pair", "хле_", "б", ["б", "п", "д"], check("хлеба")),
    mk("pair", "гри_", "б", ["б", "п", "д"], check("грибы")), mk("pair", "дру_", "г", ["г", "к", "х"], check("друга")),
    mk("pair", "зу_", "б", ["б", "п", "в"], check("зубы")), mk("pair", "моро_", "з", ["з", "с", "ж"], check("морозы")),
    mk("pair", "но_", "ж", ["ж", "ш", "з"], check("ножи")), mk("pair", "шар_", "ф", ["ф", "в", "п"], check("шарфы")),
    mk("pair", "сне_", "г", ["г", "к", "х"], check("снега")), mk("pair", "гла_", "з", ["з", "с", "ж"], check("глаза")),
    mk("pair", "ду_", "б", ["б", "п", "в"], check("дубы")), mk("pair", "рука_", "в", ["в", "ф", "б"], check("рукава")),
    mk("pair", "мор_", "ж", ["ж", "ш", "з"], check("моржи")), mk("pair", "арбу_", "з", ["з", "с", "ж"], check("арбузы")),
    mk("pair", "ска_ка", "з", ["з", "с", "ж"], check("сказочка")), mk("pair", "ло_ка", "ж", ["ж", "ш", "з"], check("ложечка")),
    mk("pair", "шу_ка", "б", ["б", "п", "в"], check("шубы")), mk("pair", "тра_ка", "в", ["в", "ф", "б"], check("трава")),
    mk("pair", "ры_ка", "б", ["б", "п", "д"], check("рыба")),
    // словарные слова
    mk("dict", "к_рандаш", "а", ["а", "о", "е"], dict("карандаш")), mk("dict", "ш_фёр", "о", ["о", "а", "е"], dict("шофёр")),
    mk("dict", "пр_здник", "а", ["а", "о", "е"], dict("праздник")), mk("dict", "к_пуста", "а", ["а", "о", "у"], dict("капуста")),
    mk("dict", "с_бака", "о", ["о", "а", "у"], dict("собака")), mk("dict", "в_рона", "о", ["о", "а", "у"], dict("ворона")),
    mk("dict", "к_рова", "о", ["о", "а", "у"], dict("корова")), mk("dict", "м_локо", "о", ["о", "а", "у"], dict("молоко")),
    mk("dict", "м_роз", "о", ["о", "а", "у"], dict("мороз")), mk("dict", "п_нал", "е", ["е", "я", "а"], dict("пенал")),
    mk("dict", "т_традь", "е", ["е", "и", "я"], dict("тетрадь")), mk("dict", "уч_тель", "и", ["и", "е", "я"], dict("учитель")),
    mk("dict", "уч_ник", "е", ["е", "и", "я"], dict("ученик")), mk("dict", "р_бята", "е", ["е", "и", "я"], dict("ребята")),
    mk("dict", "п_тух", "е", ["е", "и", "я"], dict("петух")), mk("dict", "м_дведь", "е", ["е", "и", "я"], dict("медведь")),
    mk("dict", "за_ц", "я", ["я", "е", "и"], dict("заяц")), mk("dict", "в_робей", "о", ["о", "а", "у"], dict("воробей")),
    mk("dict", "с_рока", "о", ["о", "а", "у"], dict("сорока")), mk("dict", "б_рёза", "е", ["е", "и", "я"], dict("берёза")),
    mk("dict", "дев_чка", "о", ["о", "а", "е"], dict("девочка")), mk("dict", "_зык", "я", ["я", "е", "и"], dict("язык")),
    mk("dict", "_дежда", "о", ["о", "а", "у"], dict("одежда")), mk("dict", "ог_род", "о", ["о", "а", "у"], dict("огород")),
    mk("dict", "п_мидор", "о", ["о", "а", "у"], dict("помидор")), mk("dict", "м_лина", "а", ["а", "о", "у"], dict("малина")),
    mk("dict", "л_пата", "о", ["о", "а", "у"], dict("лопата")), mk("dict", "д_журный", "е", ["е", "и", "я"], dict("дежурный")),
    mk("dict", "р_сунок", "и", ["и", "е", "я"], dict("рисунок")), mk("dict", "з_вод", "а", ["а", "о", "у"], dict("завод")),
    mk("dict", "гор_д", "о", ["о", "а", "у"], dict("город")),
    mk("dict", "л_сица", "и", ["и", "е", "я"], dict("лисица"))
  ];

  var GROUPS = [
    { value: "all", label: "Все" },
    { value: "shi", label: "жи-ши, ча-ща, чу-щу" },
    { value: "bezud", label: "Безударные" },
    { value: "pair", label: "Парные согласные" },
    { value: "dict", label: "Словарные" }
  ];

  var VOWELS = "аоуыэиеёюя";
  var CONS = "бвгджзйклмнпрстфхцчшщ";

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { ITEMS: ITEMS };
  }
  if (typeof Core === "undefined") return;

  var el = Core.el;
  var cleanup = null;

  Core.register({
    id: "spelling",
    title: "Словарные слова и орфограммы",
    icon: "✏️",
    color: "linear-gradient(135deg, #9b8cff, #4da3ff)",
    sub: "Вставь пропущенную букву. Правила-подсказки, счёт правильных подряд, три экрана.",
    render: renderSpelling,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  function renderSpelling(root) {
    var shared = { group: "all", deck: null, shown: {} };

    function pool() {
      return shared.group === "all" ? ITEMS : ITEMS.filter(function (x) { return x.g === shared.group; });
    }

    function resetDeck() {
      shared.shown = {};
      shared.deck = Core.deck("spelling:" + shared.group, pool().map(function (x) { return x.t; }));
    }

    // Игроку не достанется слово, которое сейчас на экране у соседа
    function deal(index) {
      var busy = Object.keys(shared.shown).map(function (k) { return shared.shown[k]; });
      var t = shared.deck.next(busy);
      shared.shown[index] = t;
      for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].t === t) return ITEMS[i];
      return ITEMS[0];
    }

    var split = Core.createSplit(root, buildPanel);
    split.onRebuild = function () { shared.shown = {}; };

    var groupHost = el("div", {});
    function drawGroups() {
      Core.clear(groupHost);
      groupHost.appendChild(Core.seg(GROUPS, shared.group, function (v) {
        shared.group = v;
        resetDeck();
        drawGroups();
        split.rebuild();
      }));
    }

    // Своё слово: сразу показываем его всем игрокам
    var cWord = el("input", { class: "input", type: "text", maxlength: "20", placeholder: "м_локо", style: "width:170px" });
    var cLetter = el("input", { class: "input", type: "text", maxlength: "1", placeholder: "о", style: "width:70px" });

    function addCustom() {
      var t = cWord.value.trim().toLowerCase();
      var a = cLetter.value.trim().toLowerCase();
      if (t.split("_").length - 1 !== 1) { Core.toast("В слове должен быть ровно один знак «_»"); return; }
      if (!/^[а-яё_]+$/.test(t)) { Core.toast("Слово пишем русскими буквами"); return; }
      if (!/^[а-яё]$/.test(a)) { Core.toast("Введите одну верную букву"); return; }
      // Варианты: верная буква и две случайные того же типа (гласные или согласные)
      var letters = VOWELS.indexOf(a) !== -1 ? VOWELS : CONS;
      var opts = [a];
      var guard = 0;
      while (opts.length < 3 && guard++ < 100) {
        var c = letters.charAt(Math.floor(Math.random() * letters.length));
        if (opts.indexOf(c) === -1) opts.push(c);
      }
      var item = mk("custom", t, a, opts, "Верная буква: «" + a + "».");
      cWord.value = "";
      cLetter.value = "";
      split.instances().forEach(function (inst) { if (inst.show) inst.show(item); });
      Core.toast("Слово показано всем игрокам");
    }

    split.controls.appendChild(el("span", { class: "label", text: "Тема" }));
    split.controls.appendChild(groupHost);
    split.controls.appendChild(el("span", { class: "label", text: "Своё слово" }));
    split.controls.appendChild(cWord);
    split.controls.appendChild(cLetter);
    split.controls.appendChild(el("button", { class: "btn green small", text: "Показать", onclick: addCustom }));

    /* --- Экран одного игрока --- */

    function buildPanel(body, ctx) {
      var st = { item: null, streak: 0, best: 0, answered: false, hintShown: false, mistakes: 0 };
      var nextTimer = null;

      var streakEl = el("div", { class: "label spell-streak" });
      var wordEl = el("div", { class: "spell-word" });
      var ruleEl = el("div", { class: "hint-box hidden" });
      var choicesEl = el("div", { class: "spell-choices" });
      var feedbackEl = el("div", { class: "feedback" });
      var hintBtn = el("button", { class: "btn alt small", text: "Подсказка", onclick: showHint });

      body.appendChild(el("div", { class: "spell-card" },
        streakEl, wordEl, choicesEl, feedbackEl, ruleEl,
        el("div", { class: "row", style: "justify-content:center; margin-top:10px" },
          hintBtn,
          el("button", { class: "btn alt small", text: "Другое слово", onclick: function () { st.streak = 0; show(deal(ctx.index)); } })
        )
      ));

      function drawStreak() {
        streakEl.textContent = "Подряд: " + st.streak + " · рекорд " + st.best;
      }

      function show(item) {
        clearTimeout(nextTimer);
        st.item = item;
        st.answered = false;
        st.hintShown = false;
        st.mistakes = 0;
        Core.clearFeedback(feedbackEl);
        ruleEl.classList.add("hidden");
        hintBtn.disabled = false;
        drawStreak();

        Core.clear(wordEl);
        item.t.split("").forEach(function (ch) {
          if (ch === "_") wordEl.appendChild(el("span", { class: "gap", text: " " }));
          else wordEl.appendChild(el("span", { class: "letter", text: ch }));
        });

        Core.clear(choicesEl);
        Core.shuffle(item.o).forEach(function (opt) {
          var b = el("button", {
            class: "btn letter-btn " + (VOWELS.indexOf(opt) !== -1 ? "" : "pink"),
            text: opt,
            onclick: function () { answer(opt, b); }
          });
          choicesEl.appendChild(b);
        });
      }

      function showHint() {
        if (!st.item || st.answered) return;
        st.hintShown = true;
        ruleEl.textContent = st.item.r;
        ruleEl.classList.remove("hidden");
        hintBtn.disabled = true;
      }

      function answer(letter, btn) {
        var it = st.item;
        if (!it || st.answered) return;
        if (letter === it.a) {
          st.answered = true;
          st.streak++;
          st.best = Math.max(st.best, st.streak);
          var gap = wordEl.querySelector(".gap");
          if (gap) { gap.textContent = it.a; gap.className = "letter filled"; }
          btn.classList.add("ok-choice");
          // С первого раза без подсказки — 2 звезды, с подсказкой или одной
          // ошибкой — 1, перебором всех букв — без звезды
          var gained = st.mistakes === 0 && !st.hintShown ? 2 : (st.mistakes <= 1 ? 1 : 0);
          if (gained > 0) {
            Core.feedback(feedbackEl, true, "Верно! +" + gained + " ★");
            ctx.addStar(gained, feedbackEl);
          } else {
            Core.feedback(feedbackEl, true, "Верно. Запомни это слово");
          }
          hintBtn.disabled = true;
          drawStreak();
          nextTimer = setTimeout(function () { show(deal(ctx.index)); }, 1400);
        } else {
          st.mistakes++;
          st.streak = 0;
          drawStreak();
          btn.classList.add("bad-choice", "shake");
          btn.disabled = true; // неверную букву второй раз не нажать
          setTimeout(function () { btn.classList.remove("shake"); }, 400);
          Core.feedback(feedbackEl, false, "Не та буква");
          if (!st.hintShown) showHint();
        }
      }

      show(deal(ctx.index));
      return {
        show: show,
        destroy: function () { clearTimeout(nextTimer); }
      };
    }

    cleanup = function () { split.destroy(); };
    resetDeck();
    drawGroups();
    split.rebuild();
  }
})();
