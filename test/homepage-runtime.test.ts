import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import { MOBILE_THEME_SCRIPT } from "../src/generated-site-frame.js";

it("follows the mobile system theme and restores the desktop selection after resizing", () => {
  const systemLight = Object.assign(new EventTarget(), { matches: true });
  const mobileViewport = Object.assign(new EventTarget(), { matches: true });
  const root = { dataset: { theme: "dark" } };
  const themeColor = { content: "#000000" };
  runInNewContext(MOBILE_THEME_SCRIPT, {
    document: { documentElement: root, querySelector: () => themeColor },
    localStorage: { theme: "dark" },
    matchMedia: (query: string) => {
      if (query === "(prefers-color-scheme: light)") return systemLight;
      expect(query).toBe(
        "(max-width: 760px), (hover: none) and (pointer: coarse)",
      );
      return mobileViewport;
    },
  });
  expect(root.dataset.theme).toBe("light");
  expect(themeColor.content).toBe("#ffffff");

  function change(query: typeof mobileViewport, matches: boolean) {
    query.matches = matches;
    query.dispatchEvent(new Event("change"));
  }
  change(systemLight, false);
  expect(root.dataset.theme).toBe("dark");
  expect(themeColor.content).toBe("#000000");
  change(mobileViewport, false);
  root.dataset.theme = "light";
  change(systemLight, true);
  change(systemLight, false);
  expect(root.dataset.theme).toBe("light");
  change(mobileViewport, true);
  expect(root.dataset.theme).toBe("dark");
  change(mobileViewport, false);
  expect(root.dataset.theme).toBe("light");
});

it("defers initial scroll measurement and updates progress without layout writes", () => {
  const home = readFileSync(
    new URL("../public/pages/home.html", import.meta.url),
    "utf8",
  );
  const script = home.match(
    /\/\* sticky header \+ scroll progress \*\/([\s\S]*?)var termLines/u,
  )?.[1];
  expect(script).toBeDefined();
  let scrollTop = 0;
  let scrollHeight = 2000;
  const reads: string[] = [];
  const styles: Record<string, string> = {};
  const frames: Array<() => void> = [];
  const listeners = new Map<string, () => void>();
  let stuck = false;
  runInNewContext(script ?? "", {
    document: {
      createElement: () => ({ className: "", style: styles }),
      body: { appendChild() {}, scrollTop: 0 },
      documentElement: {
        get scrollTop() {
          reads.push("scrollTop");
          return scrollTop;
        },
        get scrollHeight() {
          reads.push("scrollHeight");
          return scrollHeight;
        },
        get clientHeight() {
          reads.push("clientHeight");
          return 1000;
        },
      },
      getElementById: () => ({
        classList: {
          toggle(_name: string, active: boolean) {
            stuck = active;
          },
        },
      }),
    },
    requestAnimationFrame: (frame: () => void) => frames.push(frame),
    addEventListener: (name: string, callback: () => void) =>
      listeners.set(name, callback),
  });
  expect(reads).toEqual([]);
  frames.shift()?.();
  expect(reads).toEqual([]);
  frames.shift()?.();
  expect(styles["transform"]).toBe("scaleX(0)");
  for (const [position, progress] of [
    [500, "scaleX(0.5)"],
    [1000, "scaleX(1)"],
  ] as const) {
    scrollTop = position;
    listeners.get("scroll")?.();
    frames.shift()?.();
    expect(styles["transform"]).toBe(progress);
    expect(stuck).toBe(true);
  }
  scrollHeight = 1000;
  listeners.get("scroll")?.();
  frames.shift()?.();
  expect(styles["transform"]).toBe("scaleX(0)");
  expect(styles["width"]).toBeUndefined();
});

it("defers sticky-card geometry until after first paint and schedules resize measurements", () => {
  const home = readFileSync(
    new URL("../public/pages/home.html", import.meta.url),
    "utf8",
  );
  const script = home.match(
    /<script>\s*(\(\(\) => \{\s*const cards =[^]*?)<\/script>/u,
  )?.[1];
  expect(script).toBeDefined();
  const frames: Array<() => void> = [];
  const events = new Map<string, () => void>();
  const measured: string[] = [];
  const cards = [0, 300].map((top) => ({
    style: { transform: "" },
    get offsetTop() {
      measured.push("offsetTop");
      return top;
    },
    get offsetHeight() {
      measured.push("offsetHeight");
      return 300;
    },
    classList: { add() {}, remove() {} },
    addEventListener() {},
  }));
  runInNewContext(script ?? "", {
    document: { querySelectorAll: () => cards },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (callback: () => void) => frames.push(callback),
    addEventListener: (name: string, callback: () => void) =>
      events.set(name, callback),
    getComputedStyle: () => {
      measured.push("computedStyle");
      return { top: "100px" };
    },
    scrollY: 400,
    setTimeout: (callback: () => void) => callback(),
    IntersectionObserver: class {
      observe() {}
    },
  });
  expect(measured).toEqual([]);
  frames.shift()?.();
  expect(measured).toEqual([]);
  frames.shift()?.();
  expect(measured).toContain("computedStyle");
  expect(cards[0]?.style.transform).toBe("scale(0.9600)");
  measured.length = 0;
  events.get("resize")?.();
  expect(measured).toEqual([]);
  frames.shift()?.();
  expect(measured).toContain("computedStyle");
});
