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
  var PLAYER_NAMES = ["Игрок 1", "Игрок 2", "Игрок 3"];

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
      playersHost.appendChild(Core.el("span", { class: "label", text: "Экранов" }));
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
          Core.el("p", { class: "lead", text: "Не удалось открыть задание. Вернитесь назад и попробуйте снова." })
        ));
      }
    } else {
      backBtn.classList.add("hidden");
      title.textContent = "Умная доска";
      app.appendChild(Core.el("section", { class: "screen" }, Core.homeScreen()));
    }
  };

  // Главный экран со списком заданий
  Core.homeScreen = function () {
    var tiles = modules.map(function (mod) {
      return Core.el("button", {
        class: "tile",
        style: "background:" + mod.color,
        onclick: function () { Core.open(mod.id); }
      },
        Core.el("div", { class: "tile-icon", text: mod.icon }),
        Core.el("div", { class: "tile-title", text: mod.title }),
        Core.el("div", { class: "tile-sub", text: mod.sub })
      );
    });

    return [
      Core.el("div", { class: "home-brand" },
        Core.el("img", { src: "img/logo.webp", width: "228", height: "256", alt: "" }),
        Core.el("div", {},
          Core.el("div", { class: "home-brand-name", text: "Империя Знаний" }),
          Core.el("div", { class: "home-brand-sub", text: "Умная доска: тренажёры для начальной школы" })
        )
      ),
      Core.el("p", { class: "lead", text: "Выберите задание. У доски могут работать сразу три ученика: у каждого свой экран." }),
      Core.el("div", { class: "tiles" }, tiles),
      Core.el("div", { class: "home-footer" },
        Core.el("button", { class: "btn alt small", text: "Новый урок (сбросить звёзды)", onclick: function () {
          if (window.confirm("Сбросить звёзды и начать новый урок?")) {
            Core.resetStars();
            Core.toast("Звёзды сброшены. Новый урок!");
          }
        } }),
        Core.el("span", { text: "Работает без интернета. Задания каждый раз идут в новом порядке." })
      )
    ];
  };

  /* ---------- Полный экран ---------- */

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  Core.toggleFullscreen = function () {
    var failed = function () { Core.toast("Полный экран недоступен в этом браузере"); };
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
  };

  if (typeof window !== "undefined") window.Core = Core;

  // Для проверок в Node
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Core;
  }
})();
