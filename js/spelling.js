/* ===== Словарные слова и орфограммы =====
 * Слово с пропущенной буквой, ученик выбирает букву из вариантов.
 * Подсказка — правило. Считаются правильные ответы подряд.
 * До трёх учеников одновременно, у каждого свои слова без повторов.
 */
(function () {
  "use strict";

  // t — слово с «_» вместо пропущенной буквы; a — верная буква; o — варианты;
  // r — правило или проверочное слово. Каждое слово встречается один раз.
  function mk(g, t, a, o, r) { return { g: g, t: t, a: a, o: o, r: r }; }

  var SHI = "Жи и ши пишем с буквой И.";
  var CHA = "Ча и ща пишем с буквой А.";
  var CHU = "Чу и щу пишем с буквой У.";
  var SOFT_SIGN = "Разделительный мягкий знак (ь) пишем после согласных перед гласными е, ё, ю, я, и.";
  var HARD_SIGN = "Разделительный твёрдый знак (ъ) пишем после приставок, которые оканчиваются на согласный, перед е, ё, ю, я.";
  var I_A = ["и", "ы", "е"];
  var I_Y = ["и", "ы", "я"];
  var A_O = ["а", "я", "о"];
  var U_A = ["у", "ю", "а"];
  var U_O = ["у", "ю", "о"];
  var SIGNS = ["ь", "ъ"];
  function check(word) { return "Проверочное слово: " + word + "."; }
  function dict(word) { return "Словарное слово. Запомни: " + word + "."; }

  var ITEMS = [
    // жи-ши
    mk("shi", "ж_раф", "и", I_A, SHI), mk("shi", "ш_шка", "и", I_A, SHI),
    mk("shi", "ж_ть", "и", I_A, SHI), mk("shi", "ш_рокий", "и", I_A, SHI),
    mk("shi", "маш_на", "и", I_A, SHI), mk("shi", "лыж_", "и", I_Y, SHI),
    mk("shi", "ш_на", "и", I_A, SHI), mk("shi", "ж_знь", "и", I_A, SHI),
    mk("shi", "мыш_", "и", I_Y, SHI), mk("shi", "пруж_на", "и", I_A, SHI),
    mk("shi", "карандаш_", "и", I_Y, SHI), mk("shi", "ёж_к", "и", I_A, SHI),
    mk("shi", "ж_вот", "и", I_A, SHI), mk("shi", "ш_повник", "и", I_A, SHI),
    mk("shi", "снеж_нка", "и", I_A, SHI), mk("shi", "камыш_", "и", I_Y, SHI),
    mk("shi", "ж_вой", "и", I_A, SHI), mk("shi", "ш_ло", "и", I_A, SHI),
    mk("shi", "ж_тель", "и", I_A, SHI), mk("shi", "ш_пы", "и", I_A, SHI),
    // ча-ща, чу-щу
    mk("shi", "ч_сы", "а", A_O, CHA), mk("shi", "ч_ща", "а", A_O, CHA),
    mk("shi", "ч_йка", "а", A_O, CHA), mk("shi", "рощ_", "а", A_O, CHA),
    mk("shi", "туч_", "а", A_O, CHA), mk("shi", "пищ_", "а", A_O, CHA),
    mk("shi", "задач_", "а", A_O, CHA), mk("shi", "ч_шка", "а", A_O, CHA),
    mk("shi", "щ_вель", "а", A_O, CHA), mk("shi", "ч_йник", "а", A_O, CHA),
    mk("shi", "площ_дь", "а", A_O, CHA), mk("shi", "дач_", "а", A_O, CHA),
    mk("shi", "крич_т", "а", A_O, CHA), mk("shi", "трещ_т", "а", A_O, CHA),
    mk("shi", "щ_ка", "у", U_A, CHU), mk("shi", "ч_до", "у", U_O, CHU),
    mk("shi", "ч_лок", "у", U_A, CHU), mk("shi", "ч_гун", "у", U_O, CHU),
    mk("shi", "ч_жой", "у", U_A, CHU), mk("shi", "щ_пальца", "у", U_A, CHU),
    mk("shi", "ч_десный", "у", U_A, CHU), mk("shi", "ищ_", "у", U_O, CHU),
    // безударные гласные, проверяемые ударением
    mk("bezud", "л_сок", "е", ["е", "и", "я"], check("лес")), mk("bezud", "в_сна", "е", ["е", "и", "я"], check("вёсны")),
    mk("bezud", "дер_во", "е", ["е", "и", "я"], check("дере́вья")), mk("bezud", "в_да", "о", ["о", "а", "у"], check("во́ды")),
    mk("bezud", "тр_ва", "а", ["а", "о", "у"], check("тра́вы")), mk("bezud", "г_ра", "о", ["о", "а", "у"], check("го́ры")),
    mk("bezud", "з_ма", "и", ["и", "е", "я"], check("зи́мы")), mk("bezud", "р_ка", "е", ["е", "и", "я"], check("ре́ки")),
    mk("bezud", "с_сна", "о", ["о", "а", "у"], check("со́сны")), mk("bezud", "з_мля", "е", ["е", "и", "я"], check("зе́мли")),
    mk("bezud", "ст_на", "е", ["е", "и", "я"], check("сте́ны")), mk("bezud", "гр_бы", "и", ["и", "е", "я"], check("гриб")),
    mk("bezud", "д_жди", "о", ["о", "а", "у"], check("дождь")), mk("bezud", "стр_на", "а", ["а", "о", "е"], check("стра́ны")),
    mk("bezud", "м_ря", "о", ["о", "а", "у"], check("мо́ре")), mk("bezud", "п_сьмо", "и", ["и", "е", "я"], check("пи́сьма")),
    mk("bezud", "п_тно", "я", ["я", "и", "е"], check("пя́тна")), mk("bezud", "ч_сло", "и", ["и", "е", "я"], check("чи́сла")),
    mk("bezud", "зв_зда", "е", ["е", "и", "я"], check("звёзды")), mk("bezud", "с_ва", "о", ["о", "а", "у"], check("со́вы")),
    mk("bezud", "л_са", "и", ["и", "я", "ю"], check("ли́сы")), mk("bezud", "сл_ны", "о", ["о", "а", "у"], check("слон")),
    mk("bezud", "ст_лы", "о", ["о", "а", "у"], check("стол")), mk("bezud", "в_лна", "о", ["о", "а", "у"], check("во́лны")),
    mk("bezud", "тр_пинка", "о", ["о", "а", "у"], check("тро́пы")), mk("bezud", "л_сной", "е", ["е", "и", "я"], check("лес")),
    mk("bezud", "з_лёный", "е", ["е", "и", "я"], check("зе́лень")), mk("bezud", "м_ста", "е", ["е", "и", "я"], check("ме́сто")),
    mk("bezud", "св_ча", "е", ["е", "и", "я"], check("све́чка")), mk("bezud", "сл_ды", "е", ["е", "и", "я"], check("след")),
    mk("bezud", "х_лмы", "о", ["о", "а", "у"], check("холм")), mk("bezud", "к_за", "о", ["о", "а", "у"], check("ко́зы")),
    mk("bezud", "к_ньки", "о", ["о", "а", "е"], check("конь")), mk("bezud", "б_лит", "о", ["о", "а", "у"], check("боль")),
    mk("bezud", "ст_рик", "а", ["а", "о", "е"], check("ста́рый")), mk("bezud", "в_дро", "е", ["е", "и", "я"], check("вёдра")),
    mk("bezud", "з_рно", "е", ["е", "и", "я"], check("зёрна")), mk("bezud", "с_ло", "е", ["е", "и", "я"], check("сёла")),
    mk("bezud", "г_лова", "о", ["о", "а", "у"], check("го́лову")), mk("bezud", "н_сла", "е", ["е", "и", "я"], check("нёс")),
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
    mk("pair", "ры_ка", "б", ["б", "п", "д"], check("рыба")), mk("pair", "ко_ти", "г", ["г", "к", "х"], check("коготок")),
    mk("pair", "кру_ка", "ж", ["ж", "ш", "з"], check("кружечка")), mk("pair", "ла_ка", "в", ["в", "ф", "б"], check("лавочка")),
    mk("pair", "ни_кий", "з", ["з", "с", "ж"], check("низина")), mk("pair", "ре_кий", "д", ["д", "т", "б"], check("ре́док")),
    mk("pair", "сла_кий", "д", ["д", "т", "б"], check("сла́дость")), mk("pair", "у_кий", "з", ["з", "с", "ж"], check("узенький")),
    mk("pair", "берё_ка", "з", ["з", "с", "ж"], check("берёза")), mk("pair", "пиро_", "г", ["г", "к", "х"], check("пироги")),
    mk("pair", "утю_", "г", ["г", "к", "х"], check("утюги")), mk("pair", "кру_", "г", ["г", "к", "х"], check("круги")),
    mk("pair", "бере_", "г", ["г", "к", "х"], check("берега")), mk("pair", "сапо_", "г", ["г", "к", "х"], check("сапоги")),
    mk("pair", "ёр_", "ш", ["ш", "ж", "с"], check("ерши")), mk("pair", "ле_", "в", ["в", "ф", "б"], check("львы")),
    mk("pair", "сугро_", "б", ["б", "п", "в"], check("сугробы")), mk("pair", "клю_", "в", ["в", "ф", "б"], check("клювы")),
    mk("pair", "гру_", "з", ["з", "с", "ж"], check("грузы")), mk("pair", "вку_", "с", ["с", "з", "ш"], check("вкусы")),
    // словарные слова
    mk("dict", "к_рандаш", "а", ["а", "о", "е"], dict("карандаш")), mk("dict", "ш_фёр", "о", ["о", "а", "е"], dict("шофёр")),
    mk("dict", "к_пуста", "а", ["а", "о", "у"], dict("капуста")),
    mk("dict", "с_бака", "о", ["о", "а", "у"], dict("собака")), mk("dict", "в_рона", "о", ["о", "а", "у"], dict("ворона")),
    mk("dict", "к_рова", "о", ["о", "а", "у"], dict("корова")), mk("dict", "м_локо", "о", ["о", "а", "у"], dict("молоко")),
    mk("dict", "п_нал", "е", ["е", "я", "а"], dict("пенал")), mk("dict", "т_традь", "е", ["е", "и", "я"], dict("тетрадь")),
    mk("dict", "учит_ль", "е", ["е", "и", "я"], dict("учитель")), mk("dict", "уч_ник", "е", ["е", "и", "я"], dict("ученик")),
    mk("dict", "р_бята", "е", ["е", "и", "я"], dict("ребята")), mk("dict", "п_тух", "е", ["е", "и", "я"], dict("петух")),
    mk("dict", "м_дведь", "е", ["е", "и", "я"], dict("медведь")), mk("dict", "за_ц", "я", ["я", "е", "и"], dict("заяц")),
    mk("dict", "в_робей", "о", ["о", "а", "у"], dict("воробей")), mk("dict", "с_рока", "о", ["о", "а", "у"], dict("сорока")),
    mk("dict", "б_рёза", "е", ["е", "и", "я"], dict("берёза")), mk("dict", "дев_чка", "о", ["о", "а", "е"], dict("девочка")),
    mk("dict", "_зык", "я", ["я", "е", "и"], dict("язык")), mk("dict", "_дежда", "о", ["о", "а", "у"], dict("одежда")),
    mk("dict", "ог_род", "о", ["о", "а", "у"], dict("огород")), mk("dict", "п_мидор", "о", ["о", "а", "у"], dict("помидор")),
    mk("dict", "м_лина", "а", ["а", "о", "у"], dict("малина")), mk("dict", "л_пата", "о", ["о", "а", "у"], dict("лопата")),
    mk("dict", "д_журный", "е", ["е", "и", "я"], dict("дежурный")), mk("dict", "р_сунок", "и", ["и", "е", "я"], dict("рисунок")),
    mk("dict", "з_вод", "а", ["а", "о", "у"], dict("завод")), mk("dict", "гор_д", "о", ["о", "а", "у"], dict("город")),
    mk("bezud", "л_сица", "и", ["и", "е", "я"], check("ли́сонька")), mk("dict", "в_гон", "а", ["а", "о", "у"], dict("вагон")),
    mk("dict", "м_газин", "а", ["а", "о", "е"], dict("магазин")), mk("dict", "к_рман", "а", ["а", "о", "у"], dict("карман")),
    mk("dict", "к_стрюля", "а", ["а", "о", "у"], dict("кастрюля")), mk("dict", "п_суда", "о", ["о", "а", "у"], dict("посуда")),
    mk("dict", "п_льто", "а", ["а", "о", "е"], dict("пальто")), mk("dict", "в_кзал", "о", ["о", "а", "у"], dict("вокзал")),
    mk("dict", "завтр_к", "а", ["а", "о", "е"], dict("завтрак")), mk("dict", "к_пейка", "о", ["о", "а", "е"], dict("копейка")),
    mk("dict", "к_ртофель", "а", ["а", "о", "у"], dict("картофель")), mk("dict", "м_рковь", "о", ["о", "а", "у"], dict("морковь")),
    mk("dict", "_гурец", "о", ["о", "а", "у"], dict("огурец")),
    mk("dict", "т_релка", "а", ["а", "о", "е"], dict("тарелка")), mk("dict", "д_рога", "о", ["о", "а", "у"], dict("дорога")),
    mk("dict", "п_года", "о", ["о", "а", "у"], dict("погода")), mk("dict", "б_рабан", "а", ["а", "о", "у"], dict("барабан")),
    mk("dict", "т_пор", "о", ["о", "а", "у"], dict("топор")), mk("dict", "мол_ток", "о", ["о", "а", "е"], dict("молоток")),
    mk("dict", "ст_кан", "а", ["а", "о", "у"], dict("стакан")), mk("dict", "н_род", "а", ["а", "о", "у"], dict("народ")),
    mk("dict", "_рех", "о", ["о", "а", "у"], dict("орех")), mk("dict", "ябл_ко", "о", ["о", "а", "у"], dict("яблоко")),
    // разделительные Ь и Ъ
    mk("signs", "в_юга", "ь", SIGNS, SOFT_SIGN), mk("signs", "сем_я", "ь", SIGNS, SOFT_SIGN),
    mk("signs", "лист_я", "ь", SIGNS, SOFT_SIGN), mk("signs", "солов_и", "ь", SIGNS, SOFT_SIGN),
    mk("signs", "мурав_и", "ь", SIGNS, SOFT_SIGN), mk("signs", "руч_и", "ь", SIGNS, SOFT_SIGN),
    mk("signs", "плат_е", "ь", SIGNS, SOFT_SIGN), mk("signs", "вороб_и", "ь", SIGNS, SOFT_SIGN),
    mk("signs", "ул_и", "ь", SIGNS, SOFT_SIGN), mk("signs", "бел_ё", "ь", SIGNS, SOFT_SIGN),
    mk("signs", "сол_ю", "ь", SIGNS, SOFT_SIGN), mk("signs", "друз_я", "ь", SIGNS, SOFT_SIGN),
    mk("signs", "под_езд", "ъ", SIGNS, HARD_SIGN), mk("signs", "об_явление", "ъ", SIGNS, HARD_SIGN),
    mk("signs", "с_ел", "ъ", SIGNS, HARD_SIGN), mk("signs", "об_ём", "ъ", SIGNS, HARD_SIGN),
    mk("signs", "с_ёмка", "ъ", SIGNS, HARD_SIGN), mk("signs", "раз_езд", "ъ", SIGNS, HARD_SIGN),
    mk("signs", "под_ём", "ъ", SIGNS, HARD_SIGN), mk("signs", "в_езд", "ъ", SIGNS, HARD_SIGN),
    mk("signs", "об_ехал", "ъ", SIGNS, HARD_SIGN), mk("signs", "с_ехал", "ъ", SIGNS, HARD_SIGN),
    // непроизносимые согласные
    mk("silent", "со_нце", "л", ["л", "в", "—"], check("со́лнышко")), mk("silent", "сер_це", "д", ["д", "т", "—"], check("серде́чный")),
    mk("silent", "лес_ница", "т", ["т", "д", "—"], dict("лестница")), mk("silent", "чу_ство", "в", ["в", "ф", "—"], dict("чувство")),
    mk("silent", "звёз_ный", "д", ["д", "т", "—"], check("звезда́")), mk("silent", "поз_но", "д", ["д", "т", "—"], check("опозда́ть")),
    mk("silent", "мес_ный", "т", ["т", "д", "—"], check("ме́сто")), mk("silent", "извес_ный", "т", ["т", "д", "—"], check("изве́стие")),
    mk("silent", "радос_ный", "т", ["т", "д", "—"], check("ра́дость")), mk("silent", "чес_ный", "т", ["т", "д", "—"], check("честь")),
    mk("silent", "грус_ный", "т", ["т", "д", "—"], check("грусть")), mk("silent", "трос_ник", "т", ["т", "д", "—"], check("тростинка")),
    mk("silent", "здра_ствуй", "в", ["в", "ф", "—"], dict("здравствуй")), mk("silent", "ненас_ный", "т", ["т", "д", "—"], check("нена́стье")),
    mk("silent", "гиган_ский", "т", ["т", "д", "—"], check("гига́нт")), mk("silent", "свис_нуть", "т", ["т", "д", "—"], check("свист")),
    mk("silent", "ус_ный", "т", ["т", "д", "—"], check("уста́")),
    mk("silent", "праз_ник", "д", ["д", "т", "—"], dict("праздник")),
    // слова-ловушки: буква не нужна
    mk("silent", "вкус_ный", "—", ["т", "д", "—"], check("вкус") + " Буква т не нужна."),
    mk("silent", "опас_ный", "—", ["т", "д", "—"], check("опа́сен") + " Буква т не нужна."),
    mk("silent", "интерес_ный", "—", ["т", "д", "—"], check("интере́с") + " Буква т не нужна."),
    mk("silent", "небес_ный", "—", ["т", "д", "—"], check("небеса́") + " Буква т не нужна."),
    mk("silent", "ужас_ный", "—", ["т", "д", "—"], check("у́жас") + " Буква т не нужна."),
    mk("silent", "прекрас_ный", "—", ["т", "д", "—"], check("прекра́сен") + " Буква т не нужна.")
  ];

  var GROUPS = [
    { value: "all", label: "Все" },
    { value: "shi", label: "Жи–ши, ча–ща, чу–щу" },
    { value: "bezud", label: "Безударные гласные" },
    { value: "pair", label: "Парные согласные" },
    { value: "dict", label: "Словарные слова" },
    { value: "signs", label: "Разделительные ь и ъ" },
    { value: "silent", label: "Непроизносимые согласные" }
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
    icon: "spelling",
    stat: { value: ITEMS.length, forms: ["слово", "слова", "слов"], label: "с орфограммами" },
    color: "linear-gradient(135deg, #8b5cf6, #3aa8ff)",
    sub: "Пропущенная буква, подсказки с правилами, счёт верных ответов подряд. Три ученика решают одновременно.",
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

    // Своё слово: сразу показываем его всем ученикам
    var cWord = el("input", { class: "input", type: "text", maxlength: "20", placeholder: "м_локо", style: "width:170px" });
    var cLetter = el("input", { class: "input", type: "text", maxlength: "1", placeholder: "о", style: "width:70px" });

    function addCustom() {
      var t = cWord.value.trim().toLowerCase();
      var a = cLetter.value.trim().toLowerCase();
      if (t.split("_").length - 1 !== 1) { Core.toast("В слове должен быть ровно один знак «_»"); return; }
      if (!/^[а-яё_]+$/.test(t)) { Core.toast("Введите слово русскими буквами"); return; }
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
      Core.toast("Слово показано всем ученикам");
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
          if (gap) {
            if (it.a === "—") gap.parentNode.removeChild(gap); // буква не нужна
            else { gap.textContent = it.a; gap.className = "letter filled"; }
          }
          btn.classList.add("ok-choice");
          // С первого раза без подсказки — 2 звезды, с подсказкой или одной
          // ошибкой — 1, перебором всех букв — без звезды. Где вариантов
          // всего два (ь или ъ), после ошибки звезды нет: второй ответ уже известен
          var allowed = it.o.length > 2 ? 1 : 0;
          var gained = st.mistakes === 0 && !st.hintShown ? 2 : (st.mistakes <= allowed ? 1 : 0);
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
