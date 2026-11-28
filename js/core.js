/* ===== Умная доска: ядро приложения =====
 * Общие функции: навигация между модулями, звёзды за урок, звуки,
 * всплывающие сообщения, полноэкранный режим, помощники для DOM.
 * Никаких серверов и внешних библиотек: всё работает в браузере.
 */
(function () {
  "use strict";

  var STARS_KEY = "umnaya-doska:stars";
  var MUTE_KEY = "umnaya-doska:mute";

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
    } catch (e) { /* хранилище недоступно: просто работаем без него */ }
  }

  var modules = [];
  var stars = 0;
  var muted = safeGet(MUTE_KEY, "0") === "1";
  var audioCtx = null;

  // Звёзды за урок храним в sessionStorage: переживают обновление страницы,
  // но сбрасываются при закрытии вкладки и кнопкой «Новый урок».
  try {
    stars = parseInt(window.sessionStorage.getItem(STARS_KEY) || "0", 10) || 0;
  } catch (e) {
    stars = 0;
  }

  var Core = {};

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
      else if (key.indexOf("on") === 0) node.addEventListener(key.slice(2), value);
      else if (key === "text") node.textContent = value;
      else if (key === "html") node.innerHTML = value;
      else if (key === "value") node.value = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    var children = Array.prototype.slice.call(arguments, 2);
    children.forEach(function (child) {
      appendChild(node, child);
    });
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

  /* ---------- Случайные числа и массивы ---------- */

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

  Core.isMuted = function () { return muted; };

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

  Core.getStars = function () { return stars; };

  // Звезда «летит» от элемента к счётчику звёзд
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
        star.style.setProperty("--dx", (to.left - from.left) + "px");
        star.style.setProperty("--dy", (to.top - from.top) + "px");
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
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1800);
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

  /* ---------- Модули и навигация ---------- */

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
    if (!id) {
      window.location.hash = "";
      return;
    }
    window.location.hash = "#" + id;
  };

  var currentModule = null;

  Core.currentModule = function () { return currentModule; };

  // Вызывается из app.js: отрисовывает экран по адресу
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

  // Главный экран со списком модулей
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
      Core.el("p", { class: "lead", text: "Выберите задание. Звёзды копятся за правильные ответы в течение урока." }),
      Core.el("div", { class: "tiles" }, tiles),
      Core.el("div", { class: "home-footer" },
        Core.el("button", { class: "btn alt small", text: "Новый урок (сбросить звёзды)", onclick: function () {
          if (window.confirm("Сбросить звёзды и начать новый урок?")) {
            Core.resetStars();
            Core.toast("Звёзды сброшены. Новый урок!");
          }
        } }),
        Core.el("span", { text: "Работает без интернета. Можно открыть на интерактивной панели." })
      )
    ];
  };

  /* ---------- Полный экран ---------- */

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  Core.toggleFullscreen = function () {
    try {
      if (isFullscreen()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        var el = document.documentElement;
        (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      }
    } catch (e) {
      Core.toast("Полный экран недоступен в этом браузере");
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

    document.getElementById("btn-back").addEventListener("click", function () {
      Core.open("");
    });
    document.getElementById("btn-sound").addEventListener("click", function () {
      Core.toggleMute();
      // Первое касание открывает аудио-контекст (требование браузеров)
      getCtx();
    });
    document.getElementById("btn-fullscreen").addEventListener("click", function () {
      Core.toggleFullscreen();
    });
    document.addEventListener("fullscreenchange", function () {
      document.body.classList.toggle("is-fullscreen", isFullscreen());
    });
    window.addEventListener("hashchange", Core.route);
    Core.route();
  };

  if (typeof window !== "undefined") window.Core = Core;

  // Для проверок в Node: чистые функции доступны через module.exports
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Core;
  }
})();
