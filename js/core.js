/* ===== Умная доска: ядро приложения =====
 * Общие функции: навигация между заданиями, звёзды за урок, звуки,
 * сообщения, полный экран, экраны игроков (до трёх учеников у доски),
 * колоды без повторов. Сервер и внешние библиотеки не нужны.
 */
(function () {
  "use strict";

  var STARS_KEY = "umnaya-doska:stars";
  var MUTE_KEY = "umnaya-doska:mute";
  var PLAYERS_KEY = "umnaya-doska:players";
  var DECK_KEY = "umnaya-doska:deck:";

  function safeGet(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) { /* хранилище недоступно: работаем без него */ }
  }

  var modules = [];
  var stars = 0;
  var muted = safeGet(MUTE_KEY, "0") === "1";
  var audioCtx = null;

  // Звёзды за урок: переживают обновление страницы, сбрасываются
  // при закрытии вкладки и кнопкой «Новый урок».
  try {
    stars = parseInt(window.sessionStorage.getItem(STARS_KEY) || "0", 10) || 0;
  } catch (e) {
    stars = 0;
  }

  var Core = {};

  /* ---------- Нажатия: несколько учеников одновременно ----------
   * Обычный click браузер отменяет, если экрана касаются два пальца сразу.
   * Поэтому касания считаем по каждому пальцу отдельно (pointer events),
   * а click оставляем для мыши и клавиатуры.
   */
  var recentTaps = []; // недавние касания: {t, x, y}

  // После касания браузер присылает ещё и click. Если обработчик уже
  // перерисовал экран, этот click попал бы в НОВУЮ кнопку под пальцем
  // и ответил бы за ученика. Такие click гасим здесь, до всех обработчиков.
  if (typeof document !== "undefined") {
    document.addEventListener("click", function (e) {
      if (!e.isTrusted || e.detail === 0) return; // клавиатура и программные нажатия
      var now = Date.now();
      for (var i = 0; i < recentTaps.length; i++) {
        var tp = recentTaps[i];
        if (now - tp.t < 800 && Math.abs(e.clientX - tp.x) < 40 && Math.abs(e.clientY - tp.y) < 40) {
          e.stopPropagation();
          e.preventDefault();
          return;
        }
      }
    }, true);
  }

  Core.tap = function (node, handler) {
    var touches = {};
    var lastTouchTap = 0;

    node.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      touches[e.pointerId] = { x: e.clientX, y: e.clientY };
    });
    node.addEventListener("pointerup", function (e) {
      var start = touches[e.pointerId];
      delete touches[e.pointerId];
      if (!start || node.disabled) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (dx * dx + dy * dy > 20 * 20) return; // палец уехал: это прокрутка
      lastTouchTap = Date.now();
      var rec = { t: lastTouchTap, x: e.clientX, y: e.clientY };
      recentTaps.push(rec);
      if (recentTaps.length > 12) recentTaps.shift();
      try {
        handler(e);
      } finally {
        // обработчик мог надолго остановить страницу (окно подтверждения)
        rec.t = lastTouchTap = Date.now();
      }
    });
    node.addEventListener("pointercancel", function (e) { delete touches[e.pointerId]; });
    node.addEventListener("pointerleave", function (e) { delete touches[e.pointerId]; });
    node.addEventListener("click", function (e) {
      if (Date.now() - lastTouchTap < 700) return; // это касание уже обработано
      handler(e);
    });
  };

  /* ---------- Помощники DOM ---------- */

  // Core.el("div", {class: "card", onclick: fn}, child1, "text", [child2, child3])
  Core.el = function (tag, attrs) {
    var node = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (key) {
      var value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key === "class") node.className = value;
      else if (key === "style") node.setAttribute("style", value);
      else if (key === "onclick") Core.tap(node, value);
      else if (key.indexOf("on") === 0) node.addEventListener(key.slice(2), value);
      else if (key === "text") node.textContent = value;
      else if (key === "value") node.value = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    var children = Array.prototype.slice.call(arguments, 2);
    children.forEach(function (child) { appendChild(node, child); });
    return node;
  };

  function appendChild(parent, child) {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) {
      child.forEach(function (c) { appendChild(parent, c); });
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }

  Core.clear = function (node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  };

  // Переключатель из кнопок: items = [{value, label}]
  Core.seg = function (items, current, onPick) {
    var wrap = Core.el("div", { class: "seg" });
    items.forEach(function (it) {
      wrap.appendChild(Core.el("button", {
        class: "btn small " + (current === it.value ? "gold active" : "alt"),
        text: it.label,
        onclick: function () { onPick(it.value); }
      }));
    });
    return wrap;
  };

  /* ---------- Случайности ---------- */

  Core.randInt = function (min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  };

  Core.pick = function (arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  };

  Core.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  };

  /* Колода без повторов. Задания выдаются в случайном порядке и не
   * повторяются, пока не закончится вся колода, в том числе после
   * обновления страницы и на следующем уроке.
   *   var deck = Core.deck("phonetics", ["парус", "кошка"]);
   *   deck.next() → "кошка"
   */
  var deckCache = {}; // имя → колода: живёт, даже если хранилище браузера недоступно

  Core.deck = function (name, ids) {
    var sig = ids.join("\n");
    if (deckCache[name] && deckCache[name].sig === sig) return deckCache[name].deck;

    var key = DECK_KEY + name;
    var left = [];
    var last = null;

    try {
      var saved = JSON.parse(safeGet(key, "null"));
      if (saved && Array.isArray(saved.left)) {
        var seen = {};
        left = saved.left.filter(function (id) {
          if (ids.indexOf(id) === -1 || seen[id]) return false; // чужое или дубль
          seen[id] = true;
          return true;
        });
        last = saved.last;
      }
    } catch (e) {
      left = [];
    }

    function save() {
      safeSet(key, JSON.stringify({ left: left, last: last }));
    }

    function refill() {
      left = Core.shuffle(ids);
      // Новая колода не начинается с того, чем закончилась прошлая
      if (left.length > 1 && left[left.length - 1] === last) {
        var t = left[0];
        left[0] = left[left.length - 1];
        left[left.length - 1] = t;
      }
    }

    // Ближайшая к концу карта, которой нет в списке exclude
    function pickIndex(exclude) {
      for (var i = left.length - 1; i >= 0; i--) {
        if (!exclude || exclude.indexOf(left[i]) === -1) return i;
      }
      return -1;
    }

    var deck = {
      // exclude — задания, которые сейчас на экранах других игроков
      next: function (exclude) {
        if (ids.length === 0) return null;
        if (left.length === 0) refill();
        var idx = pickIndex(exclude);
        if (idx === -1) {
          refill();
          idx = pickIndex(exclude);
          if (idx === -1) idx = left.length - 1; // заданий меньше, чем игроков
        }
        last = left.splice(idx, 1)[0];
        save();
        return last;
      },
      size: function () { return ids.length; }
    };
    deckCache[name] = { sig: sig, deck: deck };
    return deck;
  };

  /* ---------- Звуки (WebAudio, без файлов) ---------- */

  function getCtx() {
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, dur, when, type, vol) {
    var ctx = getCtx();
    if (!ctx) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(vol || 0.2, ctx.currentTime + when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur + 0.05);
  }

  Core.sound = function (kind) {
    if (muted) return;
    try {
      if (kind === "ok") {
        tone(660, 0.12, 0, "triangle", 0.2);
        tone(880, 0.18, 0.1, "triangle", 0.2);
      } else if (kind === "bad") {
        tone(220, 0.25, 0, "sawtooth", 0.08);
        tone(180, 0.3, 0.12, "sawtooth", 0.08);
      } else if (kind === "star") {
        tone(784, 0.12, 0, "triangle", 0.2);
        tone(988, 0.12, 0.08, "triangle", 0.2);
        tone(1319, 0.2, 0.16, "triangle", 0.2);
      } else if (kind === "click") {
        tone(520, 0.05, 0, "square", 0.05);
      } else if (kind === "tick") {
        tone(900, 0.04, 0, "square", 0.04);
      } else if (kind === "win") {
        [523, 659, 784, 1046].forEach(function (f, i) {
          tone(f, 0.25, i * 0.14, "triangle", 0.2);
        });
      }
    } catch (e) { /* звук не обязателен */ }
  };

  Core.toggleMute = function () {
    muted = !muted;
    safeSet(MUTE_KEY, muted ? "1" : "0");
    refreshSoundButton();
    return muted;
  };


  /* ---------- Типографика ----------
   * Неразрывный пробел после однобуквенных слов (в, к, с, о, у, и, а, я),
   * перед тире и между числом и словом: так короткое слово не остаётся
   * в конце строки, а тире не переносится в начало следующей.
   */
  Core.typo = function (text) {
    var s = String(text);
    for (var i = 0; i < 2; i++) {
      s = s.replace(/(^|[\s(«„ ])([аАвВиИкКоОсСуУяЯ]) (?=\S)/g, "$1$2 ");
    }
    return s
      .replace(/ —/g, " —")
      .replace(/(\d) (?=[а-яёА-ЯЁ])/g, "$1 ");
  };

  // Применяет типографику ко всем текстам страницы, в том числе появившимся позже.
  // Текст для чтения не трогаем: он выводится по словам и обрабатывается отдельно.
  function typoNode(node) {
    if (node.nodeType === 3) {
      var p = node.parentNode;
      if (!p || (p.closest && p.closest(".reading-text, script, style, textarea"))) return;
      var fixed = Core.typo(node.nodeValue);
      if (fixed !== node.nodeValue) node.nodeValue = fixed;
      return;
    }
    if (node.nodeType !== 1) return;
    var walker = document.createTreeWalker(node, 4 /* NodeFilter.SHOW_TEXT */, null);
    var t;
    while ((t = walker.nextNode())) typoNode(t);
  }

  function watchTypography() {
    if (!window.MutationObserver) return;
    typoNode(document.body);
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        if (r.type === "characterData") typoNode(r.target);
        else Array.prototype.forEach.call(r.addedNodes, typoNode);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* ---------- Звёзды ---------- */

  function renderStars() {
    var node = document.getElementById("stars-count");
    if (node) node.textContent = String(stars);
  }

  function saveStars() {
    try {
      window.sessionStorage.setItem(STARS_KEY, String(stars));
    } catch (e) { /* без сохранения */ }
  }

  // Звезда «летит» от элемента к общему счётчику
  Core.addStar = function (count, fromEl) {
    var n = count || 1;
    stars += n;
    saveStars();
    renderStars();
    var counter = document.getElementById("stars");
    if (counter) {
      counter.classList.remove("bump");
      void counter.offsetWidth;
      counter.classList.add("bump");
    }
    Core.sound("star");
    if (fromEl && counter) {
      try {
        var from = fromEl.getBoundingClientRect();
        var to = counter.getBoundingClientRect();
        var star = Core.el("div", { class: "fly-star", text: "★" });
        star.style.left = (from.left + from.width / 2 - 20) + "px";
        star.style.top = (from.top + from.height / 2 - 20) + "px";
        star.style.setProperty("--dx", (to.left + to.width / 2 - from.left - from.width / 2) + "px");
        star.style.setProperty("--dy", (to.top + to.height / 2 - from.top - from.height / 2) + "px");
        document.body.appendChild(star);
        setTimeout(function () { star.remove(); }, 950);
      } catch (e) { /* анимация не обязательна */ }
    }
    return stars;
  };

  Core.resetStars = function () {
    stars = 0;
    saveStars();
    renderStars();
  };

  /* ---------- Обратная связь ---------- */

  var toastTimer = null;

  Core.toast = function (text) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2000);
  };

  // Показывает текст в элементе «feedback» и играет звук
  Core.feedback = function (node, ok, text) {
    if (!node) return;
    node.className = "feedback " + (ok ? "ok" : "bad");
    node.textContent = text || (ok ? "Верно!" : "Попробуй ещё");
    Core.sound(ok ? "ok" : "bad");
  };

  Core.clearFeedback = function (node) {
    if (!node) return;
    node.className = "feedback";
    node.textContent = "";
  };

  /* ---------- Экраны игроков ----------
   * Делит задание на 1–3 одинаковых экрана, чтобы у доски одновременно
   * работали до трёх учеников. Общие настройки задания лежат в split.controls.
   *
   *   var split = Core.createSplit(root, function (body, ctx) {
   *     ... рисуем задание в body; ctx.addStar(1, el) даёт звезду игроку ...
   *     return { destroy: function () {} };
   *   });
   *   split.rebuild();
   */
  var PLAYER_NAMES = ["Ученик 1", "Ученик 2", "Ученик 3"];

  Core.createSplit = function (root, buildPanel) {
    var saved = parseInt(safeGet(PLAYERS_KEY, ""), 10);
    var count = saved >= 1 && saved <= 3 ? saved : 3;
    if (window.innerWidth < 700) count = 1; // на телефоне три экрана не помещаются

    var controls = Core.el("div", { class: "row grow" });
    var playersHost = Core.el("div", { class: "row" });
    var grid = Core.el("div", { class: "split" });
    var panels = [];
    var scores = [0, 0, 0]; // звёзды игроков: живут, пока открыто задание

    root.appendChild(Core.el("div", { class: "card row split-bar" }, controls, playersHost));
    root.appendChild(grid);

    function drawPlayersSwitch() {
      Core.clear(playersHost);
      playersHost.appendChild(Core.el("span", { class: "label", text: "Экраны" }));
      playersHost.appendChild(Core.seg([
        { value: 1, label: "1" },
        { value: 2, label: "2" },
        { value: 3, label: "3" }
      ], count, function (v) {
        count = v;
        safeSet(PLAYERS_KEY, String(v));
        split.rebuild();
      }));
    }

    function destroyPanels() {
      panels.forEach(function (p) {
        if (p.inst && p.inst.destroy) {
          try { p.inst.destroy(); } catch (e) { /* ignore */ }
        }
      });
      panels = [];
    }

    var split = {
      controls: controls,
      count: function () { return count; },
      // Все экраны: [{inst, index}] — чтобы, например, запустить всех разом
      instances: function () { return panels.map(function (p) { return p.inst; }); },
      onRebuild: null, // задание сбрасывает здесь общее состояние раунда
      rebuild: function () {
        destroyPanels();
        if (split.onRebuild) split.onRebuild();
        Core.clear(grid);
        grid.className = "split split-" + count;
        drawPlayersSwitch();
        for (var i = 0; i < count; i++) {
          (function (index) {
            var scoreEl = Core.el("span", { class: "player-score", text: "★ " + scores[index] });
            var body = Core.el("div", { class: "player-body" });
            var panel = Core.el("section", { class: "player player-" + (index + 1) + (count === 1 ? " solo" : "") },
              Core.el("header", { class: "player-head" },
                Core.el("span", { class: "player-name", text: PLAYER_NAMES[index] }),
                scoreEl
              ),
              body
            );
            grid.appendChild(panel);
            var ctx = {
              index: index,
              count: count,
              compact: count > 1,
              addStar: function (n, fromEl) {
                scores[index] += n || 1;
                scoreEl.textContent = "★ " + scores[index];
                scoreEl.classList.remove("bump");
                void scoreEl.offsetWidth;
                scoreEl.classList.add("bump");
                Core.addStar(n || 1, fromEl);
              }
            };
            var inst = {};
            try {
              inst = buildPanel(body, ctx) || {};
            } catch (err) {
              // Сбой на одном экране не должен ломать соседние
              if (window.console) console.error(err);
              Core.clear(body);
              body.appendChild(Core.el("p", { class: "lead", text: "Не удалось показать задание. Выберите другое." }));
            }
            panels.push({ index: index, inst: inst });
          })(i);
        }
      },
      destroy: destroyPanels
    };

    return split;
  };

  /* ---------- Задания и навигация ---------- */

  Core.register = function (mod) {
    modules.push(mod);
  };

  Core.modules = function () { return modules.slice(); };

  Core.getModule = function (id) {
    for (var i = 0; i < modules.length; i++) {
      if (modules[i].id === id) return modules[i];
    }
    return null;
  };

  Core.open = function (id) {
    window.location.hash = id ? "#" + id : "";
  };

  var currentModule = null;

  // Отрисовывает экран по адресу (#spelling и т. п.)
  Core.route = function () {
    var app = document.getElementById("app");
    var backBtn = document.getElementById("btn-back");
    var title = document.getElementById("topbar-title");
    var id = (window.location.hash || "").replace(/^#/, "");
    var mod = id ? Core.getModule(id) : null;

    if (currentModule && currentModule.leave) {
      try { currentModule.leave(); } catch (e) { /* ignore */ }
    }
    currentModule = mod;

    Core.clear(app);
    document.body.dataset.module = mod ? mod.id : "home";
    window.scrollTo(0, 0);

    if (mod) {
      backBtn.classList.remove("hidden");
      title.textContent = mod.title;
      var screen = Core.el("section", { class: "screen" });
      app.appendChild(screen);
      try {
        mod.render(screen);
      } catch (err) {
        // Ошибка в одном задании не должна ломать всю доску
        if (window.console) console.error(err);
        Core.clear(screen);
        screen.appendChild(Core.el("div", { class: "card" },
          Core.el("p", { class: "lead", text: "Не удалось открыть задание. Нажмите «Назад» и попробуйте снова." })
        ));
      }
    } else {
      backBtn.classList.add("hidden");
      title.textContent = "Умная доска";
      app.appendChild(Core.el("section", { class: "screen" }, Core.homeScreen()));
    }
  };

  /* ---------- Иконки (свои, без внешних файлов) ---------- */

  var ICONS = {
    phonetics: '<path d="M4 18 8.5 6h1L14 18"/><path d="M5.6 14h6.8"/><path d="M17 9a4 4 0 0 1 0 6"/><path d="M19.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    reading: '<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5Z"/><path d="M12 6v13.5"/>',
    spelling: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/>',
    counting: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7.5h8"/><path d="m8.5 12.5 3 3m0-3-3 3"/><path d="M14 14h3"/><path d="M15.5 12.5v3"/>',
    players: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/>',
    shuffle: '<path d="M3 7h3.5c2 0 3.2 1 4.3 2.7l2.4 4.6C14.3 16 15.5 17 17.5 17H21"/><path d="M3 17h3.5c1.3 0 2.3-.5 3.1-1.3"/><path d="M14.4 8.3C15.2 7.5 16.2 7 17.5 7H21"/><path d="m18 4 3 3-3 3"/><path d="m18 14 3 3-3 3"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6Z"/><path d="m9 12 2 2 4-4"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m6 6 2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'
  };

  // Иконка-SVG; разметка берётся только из ICONS выше
  Core.icon = function (name) {
    var span = document.createElement("span");
    span.className = "icon";
    span.setAttribute("aria-hidden", "true");
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.star) + "</svg>";
    return span;
  };

  // Склонение: Core.plural(173, ["слово", "слова", "слов"]) → "слова"
  Core.plural = function (n, forms) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return forms[0];
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
    return forms[2];
  };

  function newLesson() {
    if (window.confirm("Сбросить звёзды и начать новый урок?")) {
      Core.resetStars();
      Core.toast("Звёзды сброшены. Новый урок!");
    }
  }

  // Главный экран: приветствие, особенности, цифры и задания
  Core.homeScreen = function () {
    var el = Core.el;

    var tilesBox = el("div", { class: "tiles", id: "tasks" }, modules.map(function (mod) {
      return el("button", {
        class: "tile",
        style: "--tile-grad:" + mod.color,
        onclick: function () { Core.open(mod.id); }
      },
        el("span", { class: "tile-icon" }, Core.icon(mod.icon)),
        el("span", { class: "tile-title", text: mod.title }),
        el("span", { class: "tile-sub", text: mod.sub }),
        el("span", { class: "tile-go" }, "Открыть", Core.icon("arrow"))
      );
    }));

    function feature(icon, title, sub) {
      return el("div", { class: "feature" },
        el("span", { class: "feature-icon" }, Core.icon(icon)),
        el("div", {},
          el("div", { class: "feature-title", text: title }),
          el("div", { class: "feature-sub", text: sub })
        )
      );
    }

    var hero = el("section", { class: "hero glass" },
      el("div", { class: "hero-text" },
        el("span", { class: "pill-badge" }, Core.icon("sparkle"), "Умная доска · Империя Знаний"),
        el("h1", { class: "hero-title" },
          "Читай.", el("br"), "Считай.", el("br"),
          el("span", { class: "grad-text", text: "Побеждай." })
        ),
        el("p", { class: "hero-sub", text: "Тренажёры на интерактивной доске для начальной школы. " +
          "У доски работают до трёх учеников сразу." }),
        el("div", { class: "hero-cta" },
          el("button", { class: "btn gold", onclick: function () {
            var t = document.getElementById("tasks");
            if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
          } }, "Выбрать задание", Core.icon("arrow")),
          el("button", { class: "btn alt", onclick: newLesson }, Core.icon("star"), "Начать новый урок")
        ),
        el("div", { class: "features glass" },
          feature("players", "Три ученика", "у каждого свой экран"),
          feature("shuffle", "Без повторов", "задания каждый раз новые"),
          feature("shield", "Без интернета", "запускается из файла на компьютере")
        )
      ),
      el("div", { class: "hero-art", "aria-hidden": "true" },
        el("div", { class: "orb" },
          el("div", { class: "orb-ring" }),
          el("div", { class: "orb-ring r2" }),
          el("img", { class: "orb-logo", src: "img/logo.webp", width: "228", height: "256", alt: "" })
        ),
        el("span", { class: "float-chip c1", text: "А" }),
        el("span", { class: "float-chip c2", text: "7" }),
        el("span", { class: "float-chip c3", text: "Ё" }),
        el("span", { class: "float-chip c4", text: "+" }),
        el("span", { class: "float-chip c5", text: "Б" })
      )
    );

    var stats = el("div", { class: "stats glass" }, modules.filter(function (m) { return m.stat; }).map(function (mod) {
      var n = mod.stat.value;
      return el("div", { class: "stat" },
        el("span", { class: "stat-icon", style: "background:" + mod.color }, Core.icon(mod.icon)),
        el("div", {},
          el("div", { class: "stat-value", text: String(n) }),
          el("div", { class: "stat-label", text: Core.plural(n, mod.stat.forms) + " " + mod.stat.label })
        )
      );
    }));

    return [
      hero,
      stats,
      el("h2", { class: "section-title", text: "Задания" }),
      tilesBox,
      el("div", { class: "home-footer" },
        el("span", { text: "Звёзды копятся за правильные ответы в течение урока" })
      )
    ];
  };

  /* ---------- Полный экран ---------- */

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  Core.toggleFullscreen = function () {
    var failed = function () { Core.toast("В этом браузере режим «Во весь экран» не работает"); };
    try {
      var result;
      if (isFullscreen()) {
        result = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        var node = document.documentElement;
        result = (node.requestFullscreen || node.webkitRequestFullscreen).call(node);
      }
      if (result && result.catch) result.catch(failed);
    } catch (e) {
      failed();
    }
  };

  function refreshSoundButton() {
    var b = document.getElementById("btn-sound");
    if (!b) return;
    b.textContent = muted ? "🔇" : "🔊";
    b.classList.toggle("off", muted);
    b.setAttribute("aria-label", muted ? "Включить звук" : "Выключить звук");
  }

  /* ---------- Старт ---------- */

  Core.init = function () {
    renderStars();
    refreshSoundButton();

    Core.tap(document.getElementById("btn-back"), function () { Core.open(""); });
    Core.tap(document.getElementById("btn-sound"), function () {
      Core.toggleMute();
      getCtx(); // первое касание открывает звук (требование браузеров)
    });
    Core.tap(document.getElementById("btn-fullscreen"), function () { Core.toggleFullscreen(); });
    ["fullscreenchange", "webkitfullscreenchange"].forEach(function (name) {
      document.addEventListener(name, function () {
        document.body.classList.toggle("is-fullscreen", isFullscreen());
      });
    });
    // Долгое касание на доске открывает меню браузера и мешает ученикам
    document.addEventListener("contextmenu", function (e) {
      var tag = e.target && e.target.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA") e.preventDefault();
    });
    window.addEventListener("hashchange", Core.route);
    Core.route();
    watchTypography();
  };

  if (typeof window !== "undefined") window.Core = Core;

  // Для проверок в Node
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Core;
  }
})();
