(() => {
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  document.getElementById("themer").addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    if (themeColor) themeColor.content = root.dataset.theme === "light" ? "#ffffff" : "#000000";
  });

  /* sticky header + scroll progress */
  const bar = document.createElement("div");
  bar.className = "site-scroll-progress";
  document.body.appendChild(bar);
  const header = document.getElementById("top");
  let ticking = false;
  function onScroll() {
    const page = document.documentElement;
    const y = page.scrollTop || document.body.scrollTop;
    const max = page.scrollHeight - page.clientHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.max(0, Math.min(1, y / max)) : 0) + ")";
    header.classList.toggle("stuck", y > 8);
    ticking = false;
  }
  globalThis.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  requestAnimationFrame(() => requestAnimationFrame(onScroll));
})();
