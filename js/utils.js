/* ==========================================================================
   Общие вспомогательные функции (витрина и админка).
   Зависит от js/data.js (CONFIG).
   ========================================================================== */

/** 85000 → «85 000 ₸» */
function formatPrice(value) {
  return Number(value).toLocaleString("ru-RU") + " " + CONFIG.currency;
}

/**
 * Защита от вставки чужого HTML.
 * Любой текст из данных или из форм перед вставкой в разметку пропускаем через неё.
 */
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
