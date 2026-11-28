/* ===== Модуль 5: Устный счёт и таблица умножения =====
 * Быстрая разминка: умножение, деление, состав числа.
 * Фронтальный режим (учитель показывает доску, класс отвечает вслух)
 * и индивидуальный (ученик вводит ответ на клавиатуре).
 */
(function () {
  "use strict";

  var SESSION = 20;

  var el = Core.el;
  var cleanup = null;

  Core.register({
    id: "counting",
    title: "Устный счёт и таблица умножения",
    icon: "✖️",
    color: "linear-gradient(135deg, #ff9f43, #ff5d6c)",
    sub: "Умножение, деление и состав числа. Фронтально у доски или каждому на клавиатуре.",
    render: renderCounting,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  // Вопрос: { text, answer, big } — text показываем, answer — верный ответ
  function makeQuestion(kind, tables, comp) {
    if (kind === "mul") {
      var t = tables[Math.floor(Math.random() * tables.length)];
      var f = 2 + Math.floor(Math.random() * 9); // 2..10
      var flip = Math.random() < 0.5;
      var a = flip ? f : t, b = flip ? t : f;
      return { text: a + " × " + b + " = ?", answer: t * f };
    }
    if (kind === "div") {
      var t2 = tables[Math.floor(Math.random() * tables.length)];
      var f2 = 2 + Math.floor(Math.random() * 9);
      return { text: (t2 * f2) + " : " + t2 + " = ?", answer: f2 };
    }
    // Состав числа: a + ? = N или ? + b = N
    var N = comp;
    var part = Math.floor(Math.random() * (N + 1));
    var rest = N - part;
    if (Math.random() < 0.5) {
      return { text: part + " + ? = " + N, answer: rest };
    }
    return { text: "? + " + part + " = " + N, answer: rest };
  }

  function renderCounting(root) {
    var st = {
      kind: "mul",           // "mul" | "div" | "comp"
      tables: [2, 3, 4, 5, 6, 7, 8, 9],
      comp: 10,              // 10 или 20
      work: "indiv",         // "front" | "indiv"
      timerSec: 0,           // 0 — без таймера
      queue: [],
      index: 0,
      correct: 0,
      streak: 0,
      best: 0,
      input: "",
      answered: false,
      firstTry: true,
      mistakes: 0
    };
    var tick = null;
    var timeLeft = 0;
    var nextTimer = null;

    var controls = el("div", { class: "card counting-controls" });
    var stage = el("div", { class: "card counting-stage" });
    root.appendChild(el("div", { class: "counting" }, controls, stage));

    function seg(items, current, onPick) {
      var wrap = el("div", { class: "seg" });
      items.forEach(function (it) {
        wrap.appendChild(el("button", {
          class: "btn small " + (current === it.value ? "gold active" : "alt"),
          text: it.label,
          onclick: function () { onPick(it.value); }
        }));
      });
      return wrap;
    }

    function drawControls() {
      Core.clear(controls);
      controls.appendChild(el("span", { class: "label", text: "Задание" }));
      controls.appendChild(seg([
        { value: "mul", label: "Умножение" },
        { value: "div", label: "Деление" },
        { value: "comp", label: "Состав числа" }
      ], st.kind, function (v) { st.kind = v; restart(); drawControls(); }));

      if (st.kind !== "comp") {
        controls.appendChild(el("span", { class: "label", text: "Таблицы" }));
        var tb = el("div", { class: "seg" });
        [2, 3, 4, 5, 6, 7, 8, 9].forEach(function (t) {
          var on = st.tables.indexOf(t) !== -1;
          tb.appendChild(el("button", {
            class: "btn small " + (on ? "gold active" : "alt"),
            text: String(t),
            onclick: function () {
              var i = st.tables.indexOf(t);
              if (i === -1) st.tables.push(t); else st.tables.splice(i, 1);
              if (st.tables.length === 0) st.tables.push(t);
              st.tables.sort(function (x, y) { return x - y; });
              restart();
              drawControls();
            }
          }));
        });
        controls.appendChild(tb);
      } else {
        controls.appendChild(el("span", { class: "label", text: "Числа до" }));
        controls.appendChild(seg([
          { value: 10, label: "10" },
          { value: 20, label: "20" }
        ], st.comp, function (v) { st.comp = v; restart(); drawControls(); }));
      }

      controls.appendChild(el("span", { class: "label", text: "Режим" }));
      controls.appendChild(seg([
        { value: "front", label: "Фронтально" },
        { value: "indiv", label: "Индивидуально" }
      ], st.work, function (v) { st.work = v; restart(); drawControls(); }));

      controls.appendChild(el("span", { class: "label", text: "Время" }));
      controls.appendChild(seg([
        { value: 0, label: "Без" },
        { value: 5, label: "5 с" },
        { value: 10, label: "10 с" }
      ], st.timerSec, function (v) { st.timerSec = v; restart(); drawControls(); }));
    }

    function restart() {
      clearTimer();
      clearTimeout(nextTimer);
      st.queue = [];
      for (var i = 0; i < SESSION; i++) st.queue.push(makeQuestion(st.kind, st.tables, st.comp));
      st.index = 0;
      st.correct = 0;
      st.streak = 0;
      st.best = 0;
      st.mistakes = 0;
      showQuestion();
    }

    function clearTimer() {
      if (tick) { clearInterval(tick); tick = null; }
    }

    function startTimer() {
      clearTimer();
      if (!st.timerSec) return;
      timeLeft = st.timerSec * 10; // десятые доли секунды
      tick = setInterval(function () {
        timeLeft--;
        drawTimer();
        if (timeLeft <= 0) {
          clearTimer();
          onTimeout();
        }
      }, 100);
    }

    function drawTimer() {
      var bar = stage.querySelector(".timer-fill");
      if (bar) {
        var pct = st.timerSec ? Math.max(0, timeLeft / (st.timerSec * 10)) * 100 : 0;
        bar.style.width = pct + "%";
        bar.classList.toggle("low", pct < 30);
      }
    }

    function showQuestion() {
      clearTimer();
      clearTimeout(nextTimer);
      st.answered = false;
      st.input = "";
      st.firstTry = true;
      st.mistakes = 0;

      if (st.index >= st.queue.length) {
        showSummary();
        return;
      }
      var q = st.queue[st.index];
      Core.clear(stage);

      stage.appendChild(el("div", { class: "row", style: "justify-content:space-between" },
        el("span", { class: "label", text: "Пример " + (st.index + 1) + " из " + SESSION }),
        el("span", { class: "label", text: "Подряд: " + st.streak + " · рекорд " + st.best })
      ));

      if (st.timerSec) {
        stage.appendChild(el("div", { class: "timer" }, el("div", { class: "timer-fill" })));
      }

      stage.appendChild(el("div", { class: "big-question", text: q.text }));

      var answerEl = el("div", { class: "answer-line", text: "" });
      stage.appendChild(answerEl);
      stage.appendChild(el("div", { class: "feedback" }));

      if (st.work === "indiv") {
        var pad = el("div", { class: "keypad" });
        [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (k) {
          pad.appendChild(el("button", { class: "btn alt", text: String(k), onclick: function () { typeDigit(String(k)); } }));
        });
        pad.appendChild(el("button", { class: "btn pink", text: "⌫", onclick: function () {
          st.input = st.input.slice(0, -1); updateAnswer();
        } }));
        pad.appendChild(el("button", { class: "btn alt", text: "0", onclick: function () { typeDigit("0"); } }));
        pad.appendChild(el("button", { class: "btn green", text: "✓", onclick: submit }));
        stage.appendChild(el("div", { class: "row", style: "justify-content:center" }, pad));
        stage.appendChild(el("div", { class: "row", style: "justify-content:center; margin-top:10px" },
          el("button", { class: "btn alt small", text: "Пропустить", onclick: function () { skip(); } })
        ));
        startTimer();
      } else {
        stage.appendChild(el("div", { class: "row", style: "justify-content:center; margin-top:14px" },
          el("button", { class: "btn alt", text: "Показать ответ", onclick: revealFront }),
          el("button", { class: "btn green", text: "Верно +1 ★", onclick: function () { frontResult(true); } }),
          el("button", { class: "btn pink small", text: "Неверно", onclick: function () { frontResult(false); } }),
          el("button", { class: "btn violet small", text: "Дальше", onclick: nextQuestion })
        ));
        startTimer();
      }
      updateAnswer();
    }

    function updateAnswer() {
      var line = stage.querySelector(".answer-line");
      if (line) line.textContent = st.work === "indiv" ? (st.input === "" ? "Ваш ответ: —" : "Ваш ответ: " + st.input) : "";
    }

    function typeDigit(d) {
      if (st.answered || st.input.length >= 3) return;
      st.input += d;
      updateAnswer();
    }

    function submit() {
      if (st.answered) return;
      if (st.input === "") { Core.toast("Введите ответ"); return; }
      var q = st.queue[st.index];
      var value = Number(st.input);
      if (value === q.answer) {
        st.answered = true;
        clearTimer();
        st.correct++;
        st.streak++;
        st.best = Math.max(st.best, st.streak);
        var gained = st.firstTry ? 1 : 0;
        Core.feedback(stage.querySelector(".feedback"), true, gained ? "Верно! +1 ★" : "Верно!");
        if (gained) Core.addStar(1, stage.querySelector(".big-question"));
        nextTimer = setTimeout(nextQuestion, 900);
      } else {
        st.firstTry = false;
        st.mistakes++;
        st.input = "";
        updateAnswer();
        Core.feedback(stage.querySelector(".feedback"), false, "Попробуйте ещё");
      }
    }

    function skip() {
      if (st.answered) return;
      st.streak = 0;
      st.answered = true;
      clearTimer();
      Core.feedback(stage.querySelector(".feedback"), false, "Ответ: " + st.queue[st.index].answer);
      nextTimer = setTimeout(nextQuestion, 1600);
    }

    function onTimeout() {
      if (st.answered) return;
      st.answered = true;
      st.streak = 0;
      Core.feedback(stage.querySelector(".feedback"), false, "Время вышло. Ответ: " + st.queue[st.index].answer);
      nextTimer = setTimeout(nextQuestion, 1600);
    }

    function revealFront() {
      var fb = stage.querySelector(".feedback");
      Core.clearFeedback(fb);
      fb.className = "feedback info";
      fb.textContent = "Ответ: " + st.queue[st.index].answer;
    }

    function frontResult(ok) {
      if (st.answered) return;
      st.answered = true;
      clearTimer();
      if (ok) {
        st.correct++;
        st.streak++;
        st.best = Math.max(st.best, st.streak);
        Core.addStar(1, stage.querySelector(".big-question"));
        Core.feedback(stage.querySelector(".feedback"), true, "Верно!");
      } else {
        st.streak = 0;
        Core.feedback(stage.querySelector(".feedback"), false, "Ответ: " + st.queue[st.index].answer);
      }
      nextTimer = setTimeout(nextQuestion, 700);
    }

    function nextQuestion() {
      clearTimeout(nextTimer);
      st.index++;
      showQuestion();
    }

    function showSummary() {
      Core.clear(stage);
      stage.appendChild(el("div", { class: "lead", text: "Разминка закончена" }));
      stage.appendChild(el("div", { class: "big-question", text: "Верно: " + st.correct + " из " + SESSION }));
      stage.appendChild(el("div", { class: "row", style: "justify-content:center; margin-top:14px" },
        el("span", { class: "label", text: "Лучшая серия: " + st.best }),
        el("button", { class: "btn gold", text: "Новая разминка", onclick: restart })
      ));
      if (st.correct === SESSION) Core.sound("win");
    }

    // Клавиатура компьютера для индивидуального режима
    function onKey(e) {
      if (st.work !== "indiv" || st.answered) return;
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (/^[0-9]$/.test(e.key)) { typeDigit(e.key); e.preventDefault(); }
      else if (e.key === "Backspace") { st.input = st.input.slice(0, -1); updateAnswer(); e.preventDefault(); }
      else if (e.key === "Enter") { submit(); e.preventDefault(); }
    }
    document.addEventListener("keydown", onKey);

    cleanup = function () {
      clearTimer();
      clearTimeout(nextTimer);
      document.removeEventListener("keydown", onKey);
    };

    drawControls();
    restart();
  }
})();
