const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function notify(message) {
  const notice = $("[data-notice]");
  notice.textContent = message;
  notice.classList.add("show");
  window.setTimeout(() => notice.classList.remove("show"), 3800);
}

// Mobile menu
$("[data-menu-toggle]").addEventListener("click", () => {
  notify("Menu: Capabilities · Why Us · How It Works · Samples · Contact");
});

// Newsletter
$(".newsletter").addEventListener("submit", (event) => {
  event.preventDefault();
  notify("Thank you. We'll keep you updated.");
});
