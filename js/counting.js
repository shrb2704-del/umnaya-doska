/* ===== Устный счёт и таблица умножения =====
 * Быстрая разминка: умножение, деление, пропущенное число, состав числа,
 * сложение и вычитание в пределах 20 и 100.
 * До трёх учеников одновременно, у каждого своя клавиатура и свои примеры.
 * Примеры не повторяются, пока не кончатся все возможные.
 * Режим «Фронтально»: учитель показывает пример, класс отвечает вслух.
 */
(function () {
  "use strict";

  // Все возможные примеры для выбранных настроек: [{text, answer}]
  function allQuestions(kind, tables, comp) {
    var list = [];
    var t, f, part;
    if (kind === "mul") {
      tables.forEach(function (tt) {
        for (f = 2; f <= 10; f++) {
          list.push({ text: tt + " × " + f, answer: tt * f });
          if (f !== tt) list.push({ text: f + " × " + tt, answer: tt * f });
        }
      });
    } else if (kind === "div") {
      tables.forEach(function (tt) {
        for (f = 2; f <= 10; f++) list.push({ text: (tt * f) + " : " + tt, answer: f });
      });
    } else if (kind === "miss") {
      // Пропущенное число: ? × 7 = 42, 6 × ? = 42, 42 : ? = 6, ? : 7 = 6
      tables.forEach(function (tt) {
        for (f = 2; f <= 10; f++) {
          var p = tt * f;
          list.push({ text: "? × " + tt + " = " + p, answer: f, full: true });
          list.push({ text: tt + " × ? = " + p, answer: f, full: true });
          list.push({ text: p + " : ? = " + f, answer: tt, full: true });
          list.push({ text: "? : " + tt + " = " + f, answer: p, full: true });
        }
      });
    } else if (kind === "add20") {
      // Сложение и вычитание в пределах 20
      var a, b;
      for (a = 1; a <= 19; a++) {
        for (b = 1; a + b <= 20; b++) list.push({ text: a + " + " + b, answer: a + b });
      }
      for (a = 2; a <= 20; a++) {
        for (b = 1; b < a; b++) list.push({ text: a + " − " + b, answer: a - b });
      }
    } else if (kind === "add100") {
      // В пределах 100: двузначное ± однозначное и ± круглые десятки
      var x, y;
      for (x = 11; x <= 99; x++) {
        for (y = 2; y <= 9; y++) {
          if (x + y <= 100) list.push({ text: x + " + " + y, answer: x + y });
          if (x - y >= 1) list.push({ text: x + " − " + y, answer: x - y });
        }
        for (y = 10; y <= 90; y += 10) {
          if (x + y <= 100) list.push({ text: x + " + " + y, answer: x + y });
          if (x - y >= 1) list.push({ text: x + " − " + y, answer: x - y });
        }
      }
    } else {
      // Состав числа: a + ? = N и ? + a = N
      for (part = 0; part <= comp; part++) {
        list.push({ text: part + " + ? = " + comp, answer: comp - part, full: true });
        list.push({ text: "? + " + part + " = " + comp, answer: comp - part, full: true });
      }
    }
    // Одинаковые тексты (например 2 × 3 из таблиц на 2 и на 3) оставляем один раз
    var seen = {};
    return list.filter(function (q) {
      if (seen[q.text]) return false;
      seen[q.text] = true;
      return true;
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { allQuestions: allQuestions };
  }
  if (typeof Core === "undefined") return;

  var el = Core.el;
  var cleanup = null;

  Core.register({
    id: "counting",
    title: "Устный счёт и таблица умножения",
    icon: "counting",
    stat: { value: 6, forms: ["вид", "вида", "видов"], label: "устного счёта" },
    color: "linear-gradient(135deg, #2fe0a2, #19a3e6)",
    sub: "Таблица умножения, деление, состав числа, счёт до 20 и до 100. Три ученика одновременно.",
    render: renderCounting,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  function renderCounting(root) {
    var shared = {
      kind: "mul",                       // "mul" | "div" | "miss" | "comp" | "add20" | "add100"
      tables: [2, 3, 4, 5, 6, 7, 8, 9],
      comp: 10,                          // 10 или 20
      work: "indiv",                     // "indiv" | "front"
      timerSec: 0,                       // 0 — без таймера
      questions: [],
      deck: null,
      shown: {}                          // какой пример сейчас у какого игрока
    };

    // Колода примеров: общая на всех игроков, поэтому у соседей примеры разные
    function resetDeck() {
      shared.shown = {};
      shared.questions = allQuestions(shared.kind, shared.tables, shared.comp);
      var name = "counting:" + shared.kind + ":" +
        (shared.kind === "comp" ? shared.comp : (usesTables() ? shared.tables.join("") : "all"));
      shared.deck = Core.deck(name, shared.questions.map(function (q) { return q.text; }));
    }

    function deal(index) {
      var busy = Object.keys(shared.shown).map(function (k) { return shared.shown[k]; });
      var text = shared.deck.next(busy);
      shared.shown[index] = text;
      for (var i = 0; i < shared.questions.length; i++) {
        if (shared.questions[i].text === text) return shared.questions[i];
      }
      return shared.questions[0];
    }

    function usesTables() {
      return shared.kind === "mul" || shared.kind === "div" || shared.kind === "miss";
    }

    var split = Core.createSplit(root, buildPanel);
    split.onRebuild = function () { shared.shown = {}; };

    function apply() {
      resetDeck();
      drawControls();
      split.rebuild();
    }

    function drawControls() {
      var c = split.controls;
      Core.clear(c);
      c.appendChild(Core.seg([
        { value: "mul", label: "Умножение" },
        { value: "div", label: "Деление" },
        { value: "miss", label: "Пропущенное число" },
        { value: "comp", label: "Состав числа" },
        { value: "add20", label: "± до 20" },
        { value: "add100", label: "± до 100" }
      ], shared.kind, function (v) { shared.kind = v; apply(); }));

      if (usesTables()) {
        c.appendChild(el("span", { class: "label", text: "Таблицы" }));
        var tb = el("div", { class: "seg" });
        [2, 3, 4, 5, 6, 7, 8, 9].forEach(function (t) {
          var on = shared.tables.indexOf(t) !== -1;
          tb.appendChild(el("button", {
            class: "btn small " + (on ? "gold active" : "alt"),
            text: String(t),
            onclick: function () {
              var i = shared.tables.indexOf(t);
              if (i === -1) shared.tables.push(t);
              else if (shared.tables.length > 1) shared.tables.splice(i, 1);
              else { Core.toast("Нужна хотя бы одна таблица"); return; }
              shared.tables.sort(function (x, y) { return x - y; });
              apply();
            }
          }));
        });
        c.appendChild(tb);
      } else if (shared.kind === "comp") {
        c.appendChild(el("span", { class: "label", text: "Число" }));
        c.appendChild(Core.seg([
          { value: 10, label: "10" },
          { value: 20, label: "20" }
        ], shared.comp, function (v) { shared.comp = v; apply(); }));
      }

      c.appendChild(Core.seg([
        { value: "indiv", label: "Ученики вводят ответ" },
        { value: "front", label: "Фронтально" }
      ], shared.work, function (v) { shared.work = v; apply(); }));

      c.appendChild(el("span", { class: "label", text: "Время" }));
      c.appendChild(Core.seg([
        { value: 0, label: "Без" },
        { value: 5, label: "5 с" },
        { value: 10, label: "10 с" }
      ], shared.timerSec, function (v) { shared.timerSec = v; apply(); }));
    }

    /* --- Экран одного игрока --- */

    function buildPanel(body, ctx) {
      var st = { q: null, input: "", answered: false, firstTry: true, solved: 0, streak: 0, best: 0 };
      var tick = null;
      var timeLeft = 0;
      var nextTimer = null;

      var statEl = el("div", { class: "label" });
      var timerFill = el("div", { class: "timer-fill" });
      var timerEl = el("div", { class: "timer" + (shared.timerSec ? "" : " hidden") }, timerFill);
      var questionEl = el("div", { class: "big-question" });
      var answerEl = el("div", { class: "answer-line" });
      var feedbackEl = el("div", { class: "feedback" });
      var actions = el("div", { class: "counting-actions" });

      body.appendChild(el("div", { class: "counting-stage" },
        statEl, timerEl, questionEl, answerEl, feedbackEl, actions
      ));

      if (shared.work === "indiv") {
        var pad = el("div", { class: "keypad" });
        [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (k) {
          pad.appendChild(el("button", { class: "btn alt", text: String(k), onclick: function () { typeDigit(String(k)); } }));
        });
        pad.appendChild(el("button", { class: "btn pink", text: "⌫", onclick: function () {
          if (st.answered) return;
          st.input = st.input.slice(0, -1);
          drawAnswer();
        } }));
        pad.appendChild(el("button", { class: "btn alt", text: "0", onclick: function () { typeDigit("0"); } }));
        pad.appendChild(el("button", { class: "btn green", text: "✓", onclick: submit }));
        actions.appendChild(pad);
        actions.appendChild(el("button", { class: "btn alt small", style: "margin-top:10px", text: "Пропустить", onclick: skip }));
      } else {
        actions.appendChild(el("div", { class: "row", style: "justify-content:center" },
          el("button", { class: "btn alt", text: "Показать ответ", onclick: reveal }),
          el("button", { class: "btn green", text: "Верно +1 ★", onclick: function () { frontResult(true); } }),
          el("button", { class: "btn pink small", text: "Неверно", onclick: function () { frontResult(false); } }),
          el("button", { class: "btn violet small", text: "Дальше", onclick: nextQuestion })
        ));
      }

      function drawStat() {
        statEl.textContent = "Решено: " + st.solved + " · подряд " + st.streak + " · рекорд " + st.best;
      }

      function drawAnswer() {
        if (shared.work !== "indiv") { answerEl.textContent = ""; return; }
        answerEl.textContent = st.input === "" ? "Ответ: —" : "Ответ: " + st.input;
      }

      function clearTimer() {
        if (tick) { clearInterval(tick); tick = null; }
      }

      function startTimer() {
        clearTimer();
        if (!shared.timerSec) return;
        timeLeft = shared.timerSec * 10; // десятые доли секунды
        timerFill.style.width = "100%";
        timerFill.classList.remove("low");
        tick = setInterval(function () {
          timeLeft--;
          var pct = Math.max(0, timeLeft / (shared.timerSec * 10)) * 100;
          timerFill.style.width = pct + "%";
          timerFill.classList.toggle("low", pct < 30);
          if (timeLeft <= 0) {
            clearTimer();
            if (st.answered) return;
            st.answered = true;
            st.streak = 0;
            drawStat();
            Core.feedback(feedbackEl, false, "Время вышло. Ответ: " + st.q.answer);
            nextTimer = setTimeout(nextQuestion, 1600);
          }
        }, 100);
      }

      function nextQuestion() {
        clearTimeout(nextTimer);
        st.q = deal(ctx.index);
        st.input = "";
        st.answered = false;
        st.firstTry = true;
        questionEl.textContent = st.q.full ? st.q.text : st.q.text + " = ?";
        Core.clearFeedback(feedbackEl);
        drawStat();
        drawAnswer();
        startTimer();
      }

      function typeDigit(d) {
        if (st.answered || st.input.length >= 3) return;
        st.input += d;
        drawAnswer();
      }

      function win(fromEl, withStar) {
        st.answered = true;
        clearTimer();
        st.solved++;
        st.streak++;
        st.best = Math.max(st.best, st.streak);
        drawStat();
        Core.feedback(feedbackEl, true, withStar ? "Верно! +1 ★" : "Верно!");
        if (withStar) ctx.addStar(1, fromEl);
        nextTimer = setTimeout(nextQuestion, 900);
      }

      function submit() {
        if (st.answered) return;
        if (st.input === "") { Core.feedback(feedbackEl, false, "Введи ответ"); return; }
        if (Number(st.input) === st.q.answer) {
          win(questionEl, st.firstTry);
        } else {
          st.firstTry = false;
          st.streak = 0;
          st.input = "";
          drawStat();
          drawAnswer();
          Core.feedback(feedbackEl, false, "Попробуй ещё");
        }
      }

      function skip() {
        if (st.answered) return;
        st.answered = true;
        st.streak = 0;
        clearTimer();
        drawStat();
        Core.feedback(feedbackEl, false, "Ответ: " + st.q.answer);
        nextTimer = setTimeout(nextQuestion, 1600);
      }

      function reveal() {
        feedbackEl.className = "feedback info";
        feedbackEl.textContent = "Ответ: " + st.q.answer;
      }

      function frontResult(ok) {
        if (st.answered) return;
        if (ok) {
          win(questionEl, true);
        } else {
          st.answered = true;
          st.streak = 0;
          clearTimer();
          drawStat();
          Core.feedback(feedbackEl, false, "Ответ: " + st.q.answer);
          nextTimer = setTimeout(nextQuestion, 1600);
        }
      }

      nextQuestion();
      return {
        destroy: function () {
          clearTimer();
          clearTimeout(nextTimer);
        }
      };
    }

    cleanup = function () { split.destroy(); };
    apply();
  }
})();
