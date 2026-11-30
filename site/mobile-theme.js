(() => {
  const mobile = matchMedia("(max-width: 760px), (hover: none) and (pointer: coarse)");
  const light = matchMedia("(prefers-color-scheme: light)");
  const root = document.documentElement;
  const chromeColor = document.querySelector('meta[name="theme-color"]');
  let desktopTheme = root.dataset.theme;

  function applyTheme(theme) {
    root.dataset.theme = theme;
    if (chromeColor) chromeColor.content = theme === "light" ? "#ffffff" : "#000000";
  }

  function followSystem() {
    if (mobile.matches) applyTheme(light.matches ? "light" : "dark");
  }

  mobile.addEventListener("change", () => {
    if (mobile.matches) {
      desktopTheme = root.dataset.theme;
      followSystem();
    } else {
      applyTheme(desktopTheme);
    }
  });
  light.addEventListener("change", followSystem);
  followSystem();
})();
