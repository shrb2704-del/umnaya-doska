/* ===== Запуск приложения =====
 * Скрипты модулей уже зарегистрировались в Core.register().
 * Здесь только старт: подключаем главный экран и навигацию.
 */
(function () {
  "use strict";

  function start() {
    if (typeof Core === "undefined") {
      document.getElementById("app").textContent = "Приложение не запустилось: не загрузился файл js/core.js. Проверьте, что папка js лежит рядом с index.html.";
      return;
    }
    Core.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
