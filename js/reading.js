/* ===== Исчезающий текст =====
 * Тренажёр беглого чтения: слова постепенно исчезают. Скорость и размер
 * шрифта регулируются, есть пауза и «Подсмотреть». Можно вставить свой
 * текст или загрузить файл .txt. До трёх учеников одновременно,
 * у каждого свой текст; тексты идут без повторов.
 */
(function () {
  "use strict";

  var TEXTS = [
    { title: "Лес и грибы", text: "Вчера мы ходили в лес. Там было много грибов и ягод. Миша нашёл белый гриб, а Катя собрала полную корзинку земляники. Домой мы вернулись вечером, усталые, но довольные." },
    { title: "Первый снег", text: "Зимой в деревне выпал первый снег. Утром Оля выглянула в окно и увидела, что всё вокруг белое. Она надела тёплую шубку и выбежала во двор лепить снеговика с морковным носом." },
    { title: "Скворцы", text: "Старый дуб стоял на опушке уже сто лет. Весной на его ветвях поселились скворцы. Каждое утро они пели так громко, что будили весь лес. Дети любили слушать их песни по дороге в школу." },
    { title: "Котёнок", text: "У Маши живёт рыжий котёнок Тимка. Утром он будит хозяйку мягкой лапкой. Днём Тимка гоняет по комнате бумажный шарик, а вечером спит на тёплом подоконнике и видит сны про рыбку." },
    { title: "Ручей", text: "Весной с горы побежал звонкий ручей. Он нёс щепки, сухие листья и маленький бумажный кораблик. Ребята бежали рядом и спорили, доплывёт ли кораблик до большой реки." },
    { title: "В библиотеке", text: "В субботу Дима пришёл в школьную библиотеку. На полках стояли сказки, рассказы о животных и книги о космосе. Дима выбрал книгу про звёзды и читал её до самого вечера." },
    { title: "Дождь", text: "Летом над полем собралась тёмная туча. Сначала упали редкие крупные капли, потом дождь зашумел по листьям. Через час выглянуло солнце, и над рекой встала яркая радуга." },
    { title: "Муравейник", text: "Под старой сосной вырос большой муравейник. Муравьи с утра до вечера носят иголки, травинки и крошки. Каждый знает свою работу, поэтому в их доме всегда порядок." },
    { title: "Письмо бабушке", text: "Аня написала письмо бабушке в деревню. Она рассказала про школу, новую подругу и первую пятёрку по чтению. В конверт Аня положила рисунок: дом, сад и бабушкин кот у крыльца." }
  ];

  var MAX_CHARS = 3000;
  var PEEK_MS = 3000;

  // Делит текст на слова и пробелы между ними
  function tokenize(text) {
    var tokens = [];
    var wordIdx = 0;
    String(text).split(/(\s+)/).forEach(function (p) {
      if (p === "") return;
      if (/^\s+$/.test(p)) tokens.push({ ws: true, text: " " });
      else tokens.push({ ws: false, text: p, idx: wordIdx++ });
    });
    return { tokens: tokens, words: wordIdx };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { tokenize: tokenize, TEXTS: TEXTS };
  }
  if (typeof Core === "undefined") return;

  var el = Core.el;
  var cleanup = null;

  Core.register({
    id: "reading",
    title: "Исчезающий текст",
    icon: "📖",
    color: "linear-gradient(135deg, #ffd23f, #ff9f43)",
    sub: "Читай быстро: слова исчезают. Три ученика читают свои тексты одновременно.",
    render: renderReading,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  function renderReading(root) {
    var deck = Core.deck("reading", TEXTS.map(function (t) { return t.title; }));
    var shared = {
      speed: 50,        // 0 — медленно, 100 — быстро
      fontSize: 26,
      common: null,     // свой текст учителя: один на всех
      shown: {}         // какой текст сейчас у какого игрока
    };

    function deal(index) {
      if (shared.common) return shared.common;
      var busy = Object.keys(shared.shown).map(function (k) { return shared.shown[k]; });
      var title = deck.next(busy);
      shared.shown[index] = title;
      for (var i = 0; i < TEXTS.length; i++) if (TEXTS[i].title === title) return TEXTS[i];
      return TEXTS[0];
    }

    function intervalMs() {
      return Math.round(3200 - shared.speed * 29); // 3,2 с … 0,3 с на слово
    }

    var split = Core.createSplit(root, buildPanel);
    split.onRebuild = function () { shared.shown = {}; };

    function each(fn) {
      split.instances().forEach(function (inst) { if (inst && inst.setFont) fn(inst); });
    }

    var fontLabel = el("span", { class: "label", text: String(shared.fontSize) });
    function setFont(delta) {
      shared.fontSize = Math.max(16, Math.min(52, shared.fontSize + delta));
      fontLabel.textContent = String(shared.fontSize);
      each(function (inst) { inst.setFont(shared.fontSize); });
    }

    var customBox = el("div", { class: "card hidden", style: "margin-top:12px" });
    var customInput = el("textarea", { class: "input", placeholder: "Вставьте свой текст (до " + MAX_CHARS + " знаков)", maxlength: String(MAX_CHARS) });
    var fileInput = el("input", { type: "file", accept: ".txt,text/plain", class: "file-input" });

    function useCustom(text, title) {
      if (tokenize(text).words < 3) { Core.toast("В тексте должно быть хотя бы 3 слова"); return; }
      shared.common = { title: title, text: text };
      split.rebuild();
      Core.toast("Свой текст показан всем игрокам");
    }

    var c = split.controls;
    c.appendChild(el("button", { class: "btn gold small", text: "Старт всем", onclick: function () { each(function (i) { i.play(); }); } }));
    c.appendChild(el("button", { class: "btn alt small", text: "Пауза всем", onclick: function () { each(function (i) { i.pause(); }); } }));
    c.appendChild(el("button", { class: "btn alt small", text: "Новые тексты", onclick: function () { shared.common = null; split.rebuild(); } }));
    c.appendChild(el("span", { class: "label", text: "Скорость" }));
    c.appendChild(el("input", { type: "range", min: "0", max: "100", value: String(shared.speed), class: "speed",
      oninput: function (e) { shared.speed = Number(e.target.value); each(function (i) { i.retime(); }); } }));
    c.appendChild(el("span", { class: "label", text: "Шрифт" }));
    c.appendChild(el("button", { class: "btn alt small", text: "Аа −", onclick: function () { setFont(-2); } }));
    c.appendChild(fontLabel);
    c.appendChild(el("button", { class: "btn alt small", text: "Аа +", onclick: function () { setFont(2); } }));
    c.appendChild(el("button", { class: "btn alt small", text: "Свой текст", onclick: function () { customBox.classList.toggle("hidden"); } }));

    customBox.appendChild(el("div", { class: "label", text: "Свой отрывок: его получат все игроки" }));
    customBox.appendChild(el("div", { style: "margin-top:8px" }, customInput));
    customBox.appendChild(el("div", { class: "row", style: "margin-top:10px" },
      el("button", { class: "btn gold small", text: "Показать текст", onclick: function () {
        var v = customInput.value.trim();
        if (!v) { Core.toast("Вставьте текст"); return; }
        useCustom(v, "Свой текст");
      } }),
      el("span", { class: "label", text: "или файл .txt:" }),
      fileInput
    ));
    fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) return;

      function readAs(encoding, done) {
        var reader = new FileReader();
        reader.onload = function () { done(String(reader.result || "")); };
        reader.onerror = function () { Core.toast("Не удалось прочитать файл"); };
        reader.readAsText(file, encoding);
      }

      function show(text) {
        text = text.slice(0, MAX_CHARS).trim();
        customInput.value = text;
        fileInput.value = ""; // чтобы тот же файл можно было выбрать ещё раз
        useCustom(text, file.name.replace(/\.txt$/i, ""));
      }

      readAs("utf-8", function (text) {
        // Старые файлы Блокнота сохранены в Windows-1251: в UTF-8 они дают «\uFFFD»
        if (text.indexOf("\uFFFD") !== -1) readAs("windows-1251", show);
        else show(text);
      });
    });
    // Поле для своего текста стоит между общей панелью и экранами игроков
    root.insertBefore(customBox, root.children[1]);

    /* --- Экран одного игрока --- */

    function buildPanel(body, ctx) {
      var st = { title: "", total: 0, hidden: 0, playing: false, peeking: false, allGone: false, finished: false };
      var spans = [];      // слова текста: создаём один раз, потом только гасим
      var tickTimer = null;
      var peekTimer = null;

      var titleEl = el("div", { class: "label" });
      var counterEl = el("div", { class: "label" });
      var textEl = el("div", { class: "reading-text" });
      var startBtn = el("button", { class: "btn gold small", text: "Старт", onclick: toggle });
      var peekBtn = el("button", { class: "btn violet small", text: "Подсмотреть", onclick: peek });
      // Звезду даёт только эта кнопка, и включается она, когда исчезла половина слов
      var doneBtn = el("button", { class: "btn green small", text: "Я прочитал!", onclick: finish });

      body.appendChild(el("div", { class: "reading-card" },
        el("div", { class: "row", style: "justify-content:space-between" }, titleEl, counterEl),
        textEl,
        el("div", { class: "row", style: "margin-top:12px" },
          startBtn, peekBtn, doneBtn,
          el("button", { class: "btn alt small", text: "Другой текст", onclick: function () { load(deal(ctx.index)); } })
        )
      ));

      function load(entry) {
        stopTimers();
        var tk = tokenize(entry.text);
        st.title = entry.title;
        st.total = tk.words;
        st.hidden = 0;
        st.playing = false;
        st.peeking = false;
        st.allGone = false;
        st.finished = false;

        spans = [];
        Core.clear(textEl);
        tk.tokens.forEach(function (t) {
          if (t.ws) { textEl.appendChild(document.createTextNode(" ")); return; }
          var span = el("span", { class: "rword", text: t.text });
          spans.push(span);
          textEl.appendChild(span);
        });
        draw();
      }

      function stopTimers() {
        clearInterval(tickTimer);
        clearTimeout(peekTimer);
      }

      function retime() {
        clearInterval(tickTimer);
        if (st.playing && !st.peeking) tickTimer = setInterval(tick, intervalMs());
      }

      function play() {
        if (st.finished || st.allGone) load(deal(ctx.index));
        if (st.playing) return;
        st.playing = true;
        retime();
        draw();
      }

      function pause() {
        st.playing = false;
        clearInterval(tickTimer);
        draw();
      }

      function toggle() {
        if (st.playing) pause(); else play();
      }

      function tick() {
        st.hidden++;
        if (st.hidden >= st.total) {
          // Текст исчез целиком. Звезду ученик берёт сам кнопкой «Я прочитал!»
          st.hidden = st.total;
          st.allGone = true;
          st.playing = false;
          clearInterval(tickTimer);
        }
        draw();
      }

      function peek() {
        if (st.peeking || st.finished) return;
        st.peeking = true;
        clearInterval(tickTimer);
        draw();
        peekTimer = setTimeout(function () {
          st.peeking = false;
          draw();
          retime();
        }, PEEK_MS);
      }

      // Текст прочитан: звезда один раз за текст
      function finish() {
        if (st.finished || st.hidden * 2 < st.total) return;
        st.finished = true;
        st.playing = false;
        st.peeking = false;
        stopTimers();
        draw();
        ctx.addStar(1, textEl);
      }

      function draw() {
        var hiddenNow = st.peeking ? 0 : st.hidden;
        textEl.style.fontSize = shared.fontSize + "px";
        spans.forEach(function (span, i) { span.classList.toggle("gone", i < hiddenNow); });

        titleEl.textContent = st.title;
        if (st.finished) counterEl.textContent = "Прочитано! +1 ★";
        else if (st.allGone) counterEl.textContent = "Текст исчез. Нажми «Я прочитал!»";
        else counterEl.textContent = "Осталось слов: " + (st.total - st.hidden) + " из " + st.total;

        var over = st.finished || st.allGone;
        startBtn.textContent = over ? "Новый текст" : (st.playing ? "Пауза" : (st.hidden > 0 ? "Дальше" : "Старт"));
        startBtn.className = "btn small " + (st.playing ? "alt" : "gold");
        peekBtn.disabled = st.peeking || st.finished;
        doneBtn.disabled = st.finished || st.hidden * 2 < st.total;
      }

      load(deal(ctx.index));
      return {
        play: play,
        pause: pause,
        retime: retime,
        setFont: function (px) { textEl.style.fontSize = px + "px"; },
        destroy: stopTimers
      };
    }

    cleanup = function () { split.destroy(); };
    split.rebuild();
  }
})();
