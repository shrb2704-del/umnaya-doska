/* ===== Модуль 3: Исчезающий текст =====
 * Тренажёр беглого чтения: слова постепенно исчезают, скорость и размер
 * шрифта регулируются, есть пауза и кнопка временного просмотра.
 * Можно вставить свой текст или загрузить файл .txt.
 */
(function () {
  "use strict";

  var TEXTS = [
    {
      title: "Лес и грибы",
      text: "Вчера мы ходили в лес. Там было много грибов и ягод. Миша нашёл белый гриб, " +
        "а Катя собрала полную корзинку земляники. Домой мы вернулись вечером, усталые, но довольные."
    },
    {
      title: "Первый снег",
      text: "Зимой в деревне выпал первый снег. Утром Оля выглянула в окно и увидела, что всё вокруг белое. " +
        "Она надела тёплую шубку и выбежала во двор лепить снеговика с морковным носом."
    },
    {
      title: "Скворцы",
      text: "Старый дуб стоял на опушке уже сто лет. Весной на его ветвях поселились скворцы. " +
        "Каждое утро они пели так громко, что будили весь лес. Дети любили слушать их песни по дороге в школу."
    }
  ];

  var MAX_CHARS = 3000;
  var PEEK_MS = 3000;

  var el = Core.el;
  var cleanup = null;

  Core.register({
    id: "reading",
    title: "Исчезающий текст",
    icon: "📖",
    color: "linear-gradient(135deg, #ffd23f, #ff9f43)",
    sub: "Читай быстро: слова исчезают. Скорость, размер шрифта, пауза.",
    render: renderReading,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  // Делит текст на куски: слова и пробелы/знаки между ними
  function tokenize(text) {
    var parts = String(text).split(/(\s+)/);
    var tokens = [];
    var wordIdx = 0;
    parts.forEach(function (p) {
      if (p === "") return;
      if (/^\s+$/.test(p)) {
        tokens.push({ ws: true, text: p.replace(/\n/g, " ") });
      } else {
        tokens.push({ ws: false, text: p, idx: wordIdx++ });
      }
    });
    return { tokens: tokens, words: wordIdx };
  }

  function renderReading(root) {
    var st = {
      title: TEXTS[0].title,
      tokenized: tokenize(TEXTS[0].text),
      hidden: 0,         // сколько слов уже исчезло
      playing: false,
      speed: 50,         // 0 — медленно, 100 — быстро
      fontSize: 30,
      peeking: false,
      starGiven: false,
      finished: false
    };
    var tickTimer = null;
    var peekTimer = null;

    var textEl = el("div", { class: "reading-text" });
    var counterEl = el("span", { class: "label" });
    var startBtn = el("button", { class: "btn gold", text: "Старт", onclick: togglePlay });
    var peekBtn = el("button", { class: "btn violet", text: "Подсмотреть (3 сек)", onclick: peek });
    var speedInput = el("input", { type: "range", min: "0", max: "100", value: String(st.speed), class: "speed",
      oninput: function (e) { st.speed = Number(e.target.value); if (st.playing) restartTimer(); } });
    var fontLabel = el("span", { class: "label", text: String(st.fontSize) });
    var customBox = el("div", { class: "hidden", style: "margin-top:12px" });
    var customInput = el("textarea", { class: "input", placeholder: "Вставьте свой текст (до " + MAX_CHARS + " знаков)", maxlength: String(MAX_CHARS) });
    var fileInput = el("input", { type: "file", accept: ".txt,text/plain", style: "color:#fff; font-size:18px" });

    root.appendChild(el("div", { class: "reading" },
      el("div", { class: "card row" },
        startBtn,
        el("button", { class: "btn alt small", text: "Заново", onclick: function () { reset(); } }),
        peekBtn,
        el("span", { class: "label", text: "Скорость" }),
        speedInput,
        el("span", { class: "label", text: "Шрифт" }),
        el("button", { class: "btn alt small", text: "Аа −", onclick: function () { setFont(-4); } }),
        fontLabel,
        el("button", { class: "btn alt small", text: "Аа +", onclick: function () { setFont(4); } }),
        counterEl
      ),
      el("div", { class: "card reading-card", style: "margin-top:16px" },
        el("div", { class: "row", style: "justify-content:space-between" },
          el("div", { class: "label", id: "reading-title" }),
          el("div", { class: "label", text: "Читай вслух — слова исчезают!" })
        ),
        textEl,
        el("div", { class: "row", style: "margin-top:14px" },
          el("button", { class: "btn green", text: "Я прочитал!", onclick: function () { finish(true); } }),
          el("button", { class: "btn alt", text: "Свой текст", onclick: function () {
            customBox.classList.toggle("hidden");
          } }),
          el("div", { class: "row grow", style: "justify-content:flex-end" },
            TEXTS.map(function (t, i) {
              return el("button", { class: "btn alt small", text: t.title, onclick: function () { loadText(t.text, t.title); } });
            })
          )
        ),
        customBox
      )
    ));

    customBox.appendChild(el("div", { class: "label", text: "Свой отрывок" }));
    customBox.appendChild(el("div", { style: "margin-top:8px" }, customInput));
    customBox.appendChild(el("div", { class: "row", style: "margin-top:10px" },
      el("button", { class: "btn gold small", text: "Использовать текст", onclick: function () {
        var v = customInput.value.trim();
        if (!v) { Core.toast("Вставьте текст"); return; }
        if (tokenize(v).words < 3) { Core.toast("В тексте должно быть хотя бы 3 слова"); return; }
        loadText(v, "Свой текст");
      } }),
      el("span", { class: "label", text: "или файл .txt:" }),
      fileInput
    ));
    fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var text = String(reader.result || "").slice(0, MAX_CHARS);
        customInput.value = text;
        loadText(text, file.name.replace(/\.txt$/i, ""));
      };
      reader.onerror = function () { Core.toast("Не удалось прочитать файл"); };
      reader.readAsText(file, "utf-8");
    });

    /* --- Управление --- */

    function loadText(text, title) {
      stop();
      st.title = title;
      st.tokenized = tokenize(text);
      reset();
    }

    function reset() {
      stop();
      st.hidden = 0;
      st.starGiven = false;
      st.finished = false;
      st.peeking = false;
      clearTimeout(peekTimer);
      draw();
    }

    function ticking() {
      return st.playing && !st.peeking;
    }

    function restartTimer() {
      clearInterval(tickTimer);
      if (!ticking()) return;
      tickTimer = setInterval(tick, intervalMs());
    }

    function intervalMs() {
      // 0 → 3200 мс между словами, 100 → 300 мс
      return Math.round(3200 - st.speed * 29);
    }

    function togglePlay() {
      if (st.finished) reset();
      st.playing = !st.playing;
      if (st.playing) {
        restartTimer();
      } else {
        clearInterval(tickTimer);
      }
      draw();
    }

    function stop() {
      st.playing = false;
      clearInterval(tickTimer);
    }

    function tick() {
      if (!st.playing || st.peeking) return;
      st.hidden++;
      if (st.hidden >= st.tokenized.words) {
        st.hidden = st.tokenized.words;
        stop();
        finish(false);
        return;
      }
      draw();
      Core.sound("tick");
    }

    function peek() {
      if (st.peeking) return;
      st.peeking = true;
      clearInterval(tickTimer);
      clearTimeout(peekTimer);
      draw();
      peekTimer = setTimeout(function () {
        st.peeking = false;
        draw();
        if (st.playing) restartTimer();
      }, PEEK_MS);
    }

    function setFont(delta) {
      st.fontSize = Math.max(18, Math.min(52, st.fontSize + delta));
      fontLabel.textContent = String(st.fontSize);
      textEl.style.fontSize = st.fontSize + "px";
    }

    // Текст прочитан: звезда один раз за текст
    function finish(byHand) {
      if (st.finished) return;
      st.finished = true;
      stop();
      if (!byHand) st.hidden = st.tokenized.words; // сам исчез весь текст
      draw();
      if (!st.starGiven) {
        st.starGiven = true;
        Core.addStar(1, textEl);
      }
      Core.toast(byHand ? "Молодец! Звезда получена" : "Все слова исчезли. Молодец!");
      Core.sound("win");
    }

    /* --- Отрисовка --- */

    function draw() {
      var total = st.tokenized.words;
      var hiddenNow = st.peeking ? 0 : st.hidden;
      textEl.style.fontSize = st.fontSize + "px";
      Core.clear(textEl);

      st.tokenized.tokens.forEach(function (tk) {
        if (tk.ws) {
          textEl.appendChild(document.createTextNode(tk.text));
          return;
        }
        var gone = tk.idx < hiddenNow;
        textEl.appendChild(el("span", {
          class: "rword" + (gone ? " gone" : ""),
          text: tk.text
        }));
      });

      var left = total - st.hidden;
      counterEl.textContent = st.finished
        ? "Все слова прочитаны"
        : "Осталось слов: " + Math.max(0, left) + " из " + total;

      startBtn.textContent = st.finished ? "Ещё раз" : (st.playing ? "Пауза" : (st.hidden > 0 ? "Продолжить" : "Старт"));
      startBtn.className = "btn " + (st.playing ? "alt" : "gold");
      peekBtn.disabled = st.peeking;

      var t = root.querySelector("#reading-title");
      if (t) t.textContent = st.title;
    }

    cleanup = function () {
      clearInterval(tickTimer);
      clearTimeout(peekTimer);
    };

    draw();
  }
})();
