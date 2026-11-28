/* ===== Модуль 1: Сложение и вычитание в столбик =====
 * Примеры по разрядам, подсказки шаг за шагом, памятка,
 * две темы оформления (тетрадь и космос), свой пример.
 */
(function () {
  "use strict";

  var NAMES = ["единицы", "десятки", "сотни", "тысячи", "десятки тысяч"];
  var NAMES_CAP = ["Единицы", "Десятки", "Сотни", "Тысячи", "Десятки тысяч"];

  /* ---------- Логика (без DOM, проверяется в Node) ---------- */

  // Цифра числа на позиции p (0 — единицы)
  function digitAt(str, p) {
    var i = str.length - 1 - p;
    return i >= 0 ? Number(str.charAt(i)) : 0;
  }

  function addText(p, da, db, cin, total, d, cout) {
    var head = NAMES_CAP[p] + ": " + da + " + " + db + (cin ? " + " + cin : "") + " = " + total + ". ";
    return head + (cout
      ? "Пишем " + d + ", 1 переносим в " + NAMES[p + 1] + "."
      : "Пишем " + d + ".");
  }

  function subText(p, da, db, bin, top, d, bout) {
    var t = NAMES_CAP[p] + ": ";
    var eff = da - bin;
    if (bin && da === 0) {
      // Цифра 0 сама занимает десяток у соседа слева
      t += "здесь 0, поэтому занимаем 1 у " + NAMES[p + 1] + ": 10 − 1 = 9. ";
      t += "Теперь 9 − " + db + " = " + d + ". Пишем " + d + ".";
      return t;
    }
    if (bin) {
      t += "мы уже отдали 1 соседу, поэтому " + da + " − 1 = " + eff + ". ";
    }
    if (eff < db) {
      t += eff + " меньше " + db + ", занимаем 1 у " + NAMES[p + 1] + ": " +
        (eff + 10) + " − " + db + " = " + d + ". Пишем " + d + ".";
    } else {
      t += eff + " − " + db + " = " + d + ". Пишем " + d + ".";
    }
    return t;
  }

  /* Разбор примера по разрядам, от единиц к старшим.
   * Сложение: cout — перенос в следующий разряд.
   * Вычитание: bout — занимаем 1 у соседа слева; top — верхняя цифра с учётом займа.
   */
  function columnSteps(a, b, op) {
    var A = String(a), B = String(b);
    var n = Math.max(A.length, B.length);
    var steps = [];
    var carry = 0, borrow = 0;

    for (var p = 0; p < n; p++) {
      var da = digitAt(A, p);
      var db = digitAt(B, p);
      if (op === "+") {
        var total = da + db + carry;
        var d = total % 10;
        var cout = Math.floor(total / 10);
        steps.push({
          pos: p, da: da, db: db, cin: carry, total: total, digit: d,
          cout: cout, bin: 0, bout: 0, top: da,
          text: addText(p, da, db, carry, total, d, cout)
        });
        carry = cout;
      } else {
        var top = da - borrow;
        var bout = 0;
        if (top < db) { top += 10; bout = 1; }
        var d2 = top - db;
        steps.push({
          pos: p, da: da, db: db, cin: 0, total: 0, digit: d2,
          cout: 0, bin: borrow, bout: bout, top: top,
          text: subText(p, da, db, borrow, top, d2, bout)
        });
        borrow = bout;
      }
    }

    if (op === "+" && carry > 0) {
      steps.push({
        pos: n, da: 0, db: 0, cin: carry, total: carry, digit: carry,
        cout: 0, bin: 0, bout: 0, top: carry,
        text: "Последняя цифра ответа — перенесённая единица: пишем 1 в разряде «" + NAMES[n] + "»."
      });
    }
    return steps;
  }

  function hasCarry(a, b) {
    return columnSteps(a, b, "+").some(function (s) { return s.cout === 1; });
  }

  function hasBorrow(a, b) {
    return columnSteps(a, b, "-").some(function (s) { return s.bout === 1; });
  }

  // Случайное число с заданным количеством цифр (первая цифра не 0)
  function randNum(digits) {
    var s = String(1 + Math.floor(Math.random() * 9));
    for (var i = 1; i < digits; i++) s += String(Math.floor(Math.random() * 10));
    return Number(s);
  }

  function makeProblem(op, a, b) {
    var result = op === "+" ? a + b : a - b;
    return { op: op, a: a, b: b, result: result };
  }

  // Случайный пример. level: 1 — двузначные, 2 — трёхзначные; thousands — тысячи
  function generate(op, level, thousands) {
    var d = level === 1 ? 2 : 3;
    if (thousands) d = level === 1 ? 3 : 4;
    var needTrick = level === 2 || Math.random() < 0.6; // нужен перенос или заём
    var has = op === "+" ? hasCarry : hasBorrow;

    for (var tries = 0; tries < 400; tries++) {
      var a = randNum(d);
      var b = randNum(d - (Math.random() < 0.4 ? 1 : 0));
      if (op === "-") {
        if (a < b) { var t = a; a = b; b = t; }
        if (a === b) continue;
      }
      if (needTrick && !has(a, b)) continue;
      return makeProblem(op, a, b);
    }
    return makeProblem(op, 47, 58);
  }

  // Проверка введённого примера. Возвращает текст ошибки или null
  function validateCustom(aStr, bStr, op) {
    if (!/^\d{1,4}$/.test(aStr) || !/^\d{1,4}$/.test(bStr)) return "Введите числа из 1–4 цифр";
    if (op === "-" && Number(aStr) < Number(bStr)) return "Для вычитания первое число должно быть больше";
    return null;
  }

  var Arith = {
    NAMES: NAMES,
    NAMES_CAP: NAMES_CAP,
    digitAt: digitAt,
    columnSteps: columnSteps,
    generate: generate,
    makeProblem: makeProblem,
    validateCustom: validateCustom,
    hasCarry: hasCarry,
    hasBorrow: hasBorrow
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Arith;
  }

  /* ---------- Экран модуля ---------- */

  if (typeof Core === "undefined") return;

  var el = Core.el;
  var cleanup = null;

  Core.register({
    id: "arith",
    title: "Сложение и вычитание в столбик",
    icon: "➕",
    color: "linear-gradient(135deg, #5fe39a, #4da3ff)",
    sub: "Разряды, переносы и заимствования. Два уровня, свой пример, подсказки.",
    render: renderArith,
    leave: function () {
      if (cleanup) cleanup();
      cleanup = null;
    }
  });

  function renderArith(root) {
    var st = {
      mode: "+",          // "+", "-", "mix"
      level: 1,
      thousands: false,
      theme: "notebook",  // "notebook" | "space"
      problem: null,
      W: 2,               // число клеток ответа (разрядов + 1)
      ans: [],            // ответ по позициям: ans[0] — единицы
      activePos: 0,
      steps: [],
      hintK: 0,           // сколько шагов подсказки открыто
      usedHint: false,
      wrong: [],
      solved: false,
      showMemo: false
    };
    var nextTimer = null;

    var controls = el("div", { class: "card row" });
    var boardHost = el("div", { class: "board-host" });
    var hintHost = el("div", { class: "hint-host" });
    var feedbackEl = el("div", { class: "feedback" });
    var keypadHost = el("div", { class: "keypad" });
    var hintBtn = el("button", { class: "btn alt", text: "Подсказка", onclick: nextHint });
    var memo = el("div", { class: "memo hidden" },
      el("b", { text: "Памятка" }),
      el("ul", { style: "margin:8px 0 0 18px; padding:0" },
        el("li", { text: "Пишем столбиком: единицы под единицами, десятки под десятками." }),
        el("li", { text: "Сложение: складываем справа налево. Если сумма 10 и больше — пишем последнюю цифру, а первую переносим в соседний разряд." }),
        el("li", { text: "Вычитание: если верхняя цифра меньше нижней, занимаем 1 десяток у соседа слева (в нашем разряде станет на 10 больше)." }),
        el("li", { text: "Проверка: сложение проверяем вычитанием, вычитание — сложением." })
      )
    );

    /* --- Свой пример --- */

    var aInput = el("input", { class: "input", type: "text", inputmode: "numeric", maxlength: "4", placeholder: "первое", style: "width:140px" });
    var bInput = el("input", { class: "input", type: "text", inputmode: "numeric", maxlength: "4", placeholder: "второе", style: "width:140px" });
    var customOp = "+";
    var opBtnPlus = el("button", { class: "btn small gold active", text: "+", onclick: function () { setCustomOp("+"); } });
    var opBtnMinus = el("button", { class: "btn small alt", text: "−", onclick: function () { setCustomOp("-"); } });

    function setCustomOp(v) {
      customOp = v;
      opBtnPlus.className = "btn small " + (v === "+" ? "gold active" : "alt");
      opBtnMinus.className = "btn small " + (v === "-" ? "gold active" : "alt");
    }

    var customCard = el("div", { class: "card" },
      el("div", { class: "label", text: "Свой пример (числа до 4 цифр)" }),
      el("div", { class: "row", style: "margin-top:10px" },
        aInput,
        el("div", { class: "seg" }, opBtnPlus, opBtnMinus),
        bInput,
        el("button", { class: "btn green small", text: "Решить", onclick: function () {
          var a = aInput.value.trim(), b = bInput.value.trim();
          var err = validateCustom(a, b, customOp);
          if (err) { Core.toast(err); return; }
          setProblem(makeProblem(customOp, Number(a), Number(b)));
        } })
      )
    );

    root.appendChild(el("div", { class: "arith" },
      controls,
      el("div", { class: "arith-main" },
        el("div", { class: "card board-card" }, boardHost, hintHost),
        el("div", { class: "side" },
          feedbackEl,
          keypadHost,
          el("div", { class: "row", style: "margin-top:12px" },
            el("button", { class: "btn gold", text: "Проверить", onclick: check }),
            hintBtn
          ),
          el("div", { class: "row", style: "margin-top:12px" },
            el("button", { class: "btn alt small", text: "Памятка", onclick: function () {
              st.showMemo = !st.showMemo;
              memo.classList.toggle("hidden", !st.showMemo);
            } }),
            el("button", { class: "btn alt small", text: "Новый пример", onclick: newProblem })
          ),
          memo
        )
      ),
      customCard
    ));

    /* --- Панель настроек --- */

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
      controls.appendChild(el("span", { class: "label", text: "Режим" }));
      controls.appendChild(seg([
        { value: "+", label: "Сложение" },
        { value: "-", label: "Вычитание" },
        { value: "mix", label: "Вперемешку" }
      ], st.mode, function (v) { st.mode = v; newProblem(); drawControls(); }));

      controls.appendChild(el("span", { class: "label", text: "Уровень" }));
      controls.appendChild(seg([
        { value: 1, label: "1 (двузначные)" },
        { value: 2, label: "2 (трёхзначные)" }
      ], st.level, function (v) { st.level = v; newProblem(); drawControls(); }));

      controls.appendChild(el("button", {
        class: "btn small " + (st.thousands ? "violet active" : "alt"),
        text: st.thousands ? "Тысячи: да" : "Тысячи: нет",
        onclick: function () { st.thousands = !st.thousands; newProblem(); drawControls(); }
      }));

      controls.appendChild(el("span", { class: "label", text: "Тема" }));
      controls.appendChild(seg([
        { value: "notebook", label: "Тетрадь" },
        { value: "space", label: "Космос" }
      ], st.theme, function (v) { st.theme = v; drawBoard(); drawControls(); }));
    }

    /* --- Пример --- */

    function setProblem(pr) {
      clearTimeout(nextTimer);
      st.problem = pr;
      var D = Math.max(String(pr.a).length, String(pr.b).length);
      st.W = D + 1;
      st.ans = [];
      for (var i = 0; i < st.W; i++) st.ans.push(null);
      st.activePos = 0;
      st.steps = columnSteps(pr.a, pr.b, pr.op);
      st.hintK = 0;
      st.usedHint = false;
      st.wrong = [];
      st.solved = false;
      Core.clearFeedback(feedbackEl);
      drawBoard();
      drawHints();
    }

    function newProblem() {
      var op = st.mode === "mix" ? Core.pick(["+", "-"]) : st.mode;
      setProblem(generate(op, st.level, st.thousands));
    }

    /* --- Доска --- */

    function drawBoard() {
      Core.clear(boardHost);
      var pr = st.problem;
      if (!pr) return;
      var W = st.W;
      var positions = [];
      for (var p = W - 1; p >= 0; p--) positions.push(p); // слева направо: старшие разряды

      var A = String(pr.a), B = String(pr.b);
      var shown = Math.min(st.hintK, st.steps.length); // сколько шагов подсказки открыто

      // Метки подсказок
      var carryAt = {};     // позиция → перенос (сложение)
      var touched = {};     // позиция → верхняя цифра после заёма (вычитание)
      for (var k = 0; k < shown; k++) {
        var s = st.steps[k];
        if (pr.op === "+" && s.cout) carryAt[s.pos + 1] = true;
        if (pr.op === "-" && s.bout) {
          touched[s.pos] = st.steps[s.pos].top;           // получил 10
          if (s.pos + 1 < st.steps.length) {
            touched[s.pos + 1] = st.steps[s.pos + 1].top; // отдал 1
          }
        }
      }

      var grid = el("div", {
        class: "arith-grid theme-" + st.theme,
        style: "grid-template-columns: repeat(" + W + ", minmax(60px, 1fr))"
      });

      // Названия разрядов
      positions.forEach(function (q) {
        grid.appendChild(el("div", { class: "cell place place-" + q, text: NAMES_CAP[q] }));
      });

      // Перенос над столбиком
      positions.forEach(function (q) {
        var cell = el("div", { class: "cell carry" });
        if (carryAt[q]) cell.appendChild(el("span", { class: "carry-circle", text: "1" }));
        grid.appendChild(cell);
      });

      // Первое число
      positions.forEach(function (q) {
        var cell = el("div", { class: "cell top" });
        var has = q < A.length;
        var d = digitAt(A, q);
        if (touched[q] !== undefined) {
          cell.appendChild(el("sup", { class: "mark", text: String(touched[q]) }));
          cell.appendChild(el("span", { class: "struck", text: has ? String(d) : "" }));
        } else {
          cell.textContent = has ? String(d) : "";
        }
        grid.appendChild(cell);
      });

      // Второе число со знаком
      positions.forEach(function (q) {
        var cell = el("div", { class: "cell bottom" });
        if (q === B.length) cell.appendChild(el("span", { class: "op", text: pr.op === "+" ? "+" : "−" }));
        else if (q < B.length) cell.textContent = String(digitAt(B, q));
        grid.appendChild(cell);
      });

      // Черта
      grid.appendChild(el("div", { class: "line", style: "grid-column: 1 / span " + W }));

      // Клетки ответа
      positions.forEach(function (q) {
        var cls = "cell answer";
        if (st.wrong.indexOf(q) !== -1) cls += " bad";
        if (st.solved) cls += " good";
        if (q === st.activePos && !st.solved) cls += " active";
        var val = st.ans[q];
        grid.appendChild(el("button", {
          class: cls,
          text: val === null ? "" : String(val),
          onclick: function () {
            if (st.solved) return;
            st.activePos = q;
            drawBoard();
          }
        }));
      });

      boardHost.appendChild(grid);
      boardHost.appendChild(el("div", { class: "board-note", text: "Ответ пишем справа налево, как в тетради. Можно нажать на нужную клетку." }));
    }

    function drawHints() {
      Core.clear(hintHost);
      var total = st.steps.length;
      if (st.hintK > 0) {
        var box = el("div", { class: "hint-box" }, el("b", { text: "Подсказка" }));
        for (var i = 0; i < st.hintK && i < total; i++) {
          box.appendChild(el("p", { style: "margin:8px 0 0", text: (i + 1) + ". " + st.steps[i].text }));
        }
        if (st.hintK >= total) {
          box.appendChild(el("p", { style: "margin:8px 0 0", text: "Ответ: " + st.problem.result + ". Введите его в клетки." }));
        }
        hintHost.appendChild(box);
      }
      hintBtn.disabled = st.solved || st.hintK >= total;
    }

    function nextHint() {
      if (!st.problem || st.solved) return;
      if (st.hintK < st.steps.length) {
        st.hintK++;
        st.usedHint = true;
        drawBoard();
        drawHints();
        Core.sound("click");
      }
    }

    /* --- Ввод ответа --- */

    function typeDigit(dv) {
      if (st.solved) return;
      st.ans[st.activePos] = dv;
      st.wrong = [];
      Core.clearFeedback(feedbackEl);
      if (st.activePos < st.W - 1) st.activePos += 1; // дальше — влево, к старшим разрядам
      drawBoard();
      Core.sound("tick");
    }

    function backspace() {
      if (st.solved) return;
      if (st.ans[st.activePos] !== null) {
        st.ans[st.activePos] = null;
      } else if (st.activePos > 0) {
        st.activePos -= 1;
        st.ans[st.activePos] = null;
      }
      st.wrong = [];
      drawBoard();
    }

    function moveCursor(delta) {
      var next = st.activePos + delta;
      if (next < 0 || next > st.W - 1) return;
      st.activePos = next;
      drawBoard();
    }

    function drawKeypad() {
      Core.clear(keypadHost);
      [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (k) {
        keypadHost.appendChild(el("button", { class: "btn alt", text: String(k), onclick: function () { typeDigit(k); } }));
      });
      keypadHost.appendChild(el("button", { class: "btn violet", text: "←", onclick: function () { moveCursor(1); } }));
      keypadHost.appendChild(el("button", { class: "btn alt", text: "0", onclick: function () { typeDigit(0); } }));
      keypadHost.appendChild(el("button", { class: "btn violet", text: "→", onclick: function () { moveCursor(-1); } }));
      keypadHost.appendChild(el("button", { class: "btn pink wide", text: "⌫  стереть", onclick: backspace }));
    }

    /* --- Проверка --- */

    function check() {
      if (!st.problem || st.solved) return;
      var rd = String(st.problem.result);
      var wrong = [];
      for (var p = 0; p < st.W; p++) {
        var userDigit = st.ans[p] === null ? 0 : st.ans[p];
        if (userDigit !== digitAt(rd, p)) wrong.push(p);
      }

      if (wrong.length === 0) {
        st.solved = true;
        st.wrong = [];
        var gained = st.usedHint ? 1 : 2;
        drawBoard();
        drawHints();
        Core.feedback(feedbackEl, true, "Верно! +" + gained + " ★");
        Core.addStar(gained, feedbackEl);
        nextTimer = setTimeout(newProblem, 1600);
        return;
      }

      // Подсказываем самый младший из ошибочных разрядов
      var lowest = wrong.reduce(function (m, x) { return x < m ? x : m; }, wrong[0]);
      st.wrong = wrong;
      Core.feedback(feedbackEl, false, "Проверь разряд: " + NAMES[lowest]);
      drawBoard();
    }

    /* --- Клавиатура компьютера (для учителя с ноутбуком) --- */

    function onKey(e) {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (/^[0-9]$/.test(e.key)) { typeDigit(Number(e.key)); e.preventDefault(); }
      else if (e.key === "Backspace") { backspace(); e.preventDefault(); }
      else if (e.key === "Enter") { check(); e.preventDefault(); }
    }
    document.addEventListener("keydown", onKey);

    cleanup = function () {
      clearTimeout(nextTimer);
      document.removeEventListener("keydown", onKey);
    };

    /* --- Старт --- */

    drawControls();
    drawKeypad();
    newProblem();
  }
})();
