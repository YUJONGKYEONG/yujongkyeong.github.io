(function () {
  function renderProfileNames() {
    const names = document.querySelectorAll(".name-header .name-calligraphy");
    if (!names.length || !document.fonts || !window.CSS ||
        !CSS.supports("clip-path", "inset(0 42% 0 0)") ||
        !CSS.supports("content", '"劉" / ""')) return;

    Promise.all([
      document.fonts.load('1em "Profile MOE Li"', "劉鍾景"),
      document.fonts.load('1em "Profile Aoyagi Reisho"', "劉")
    ]).then(function (matches) {
      if (matches.every(function (faces) { return faces.length > 0; })) {
        names.forEach(function (name) { name.classList.add("name-fonts-ready"); });
      }
    }).catch(function () {
      // Leave the complete, selectable name in the system font if loading failed.
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderProfileNames, { once: true });
  } else {
    renderProfileNames();
  }
}());
