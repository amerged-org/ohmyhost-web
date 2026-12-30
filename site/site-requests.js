/* Signup is open; the server supplies any r attribution as signup_source only. */
(() => {
  const sourceMeta = document.querySelector('meta[name="ohmyhost-signup-source"]');
  const source = sourceMeta?.content;
  const region = document.querySelector('meta[name="ohmyhost-region-hint"]')?.content;
  const promptDialog = document.getElementById("start-prompt");
  const promptField = promptDialog?.querySelector("textarea.prompt");
  // Keep the public Markdown identical for everyone. Only the handoff carries visitor context.
  const basePrompt = promptField?.value;
  const regionChoice = region === "eu" || region === "us"
    ? "For a new project, use " + region.toUpperCase() + " based on this browser's region unless I specify another region."
    : "For a new project, ask me once whether to use EU or US unless I already specified a region.";
  const prompt = [
    basePrompt,
    source && (sourceMeta.dataset?.creator === "true"
      ? "If I need a new account, offer me the option to sign up at https://ohmyho.st/login?r=" + encodeURIComponent(source) + " before connecting the agent. Keep any existing sign-in or guest flow."
      : "I came from https://ohmyho.st/?r=" + encodeURIComponent(source) + "."),
    regionChoice,
    "Keep existing projects in their current region.",
  ].filter(Boolean).join(" ");
  globalThis.START_PROMPT = prompt;
  if (promptField) promptField.value = prompt;
  // Personalize only the shared setup example, leaving task-specific code blocks untouched.
  document.querySelectorAll(".copy-block code.language-text").forEach((code) => {
    if (code.textContent.trim() === basePrompt) code.textContent = prompt;
  });

  const promptStatus = promptDialog?.querySelector('[role="status"]');
  const promptCopyButton = promptDialog?.querySelector("[data-copy-prompt-again]");
  async function writeClipboard(value) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return;
      } catch {
        // Local previews and denied clipboard permissions can need the fallback.
      }
    }
    const previousFocus = document.activeElement;
    const field = document.createElement("textarea");
    field.value = value;
    field.readOnly = true;
    field.style.cssText = "position:fixed;left:-9999px;top:0;font-size:16px";
    field.setAttribute("aria-hidden", "true");
    const container = promptDialog?.open ? promptDialog : document.body;
    container.append(field);
    try {
      field.select();
      if (!document.execCommand("copy")) throw Error("Copy failed");
    } finally {
      field.remove();
      previousFocus?.focus?.({ preventScroll: true });
    }
  }

  let promptOpener;
  let promptCopyPending = false;
  let promptCopyFeedbackTimer;
  promptDialog?.addEventListener("close", () => {
    if (!promptDialog.open) promptOpener?.focus({ preventScroll: true });
  });
  promptDialog?.addEventListener("click", (event) => {
    if (event.target !== promptDialog) return;
    const rect = promptDialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      promptDialog.close();
    }
  });

  async function copyStartPrompt(button) {
    promptStatus.textContent = "Copying to clipboard…";
    if (button.matches("[data-start-prompt]") && !promptDialog.open) {
      promptOpener = button;
      promptDialog.showModal();
    }
    if (promptCopyPending) return;
    promptCopyPending = true;
    globalThis.clearTimeout(promptCopyFeedbackTimer);
    promptDialog.classList?.remove("copied");
    promptCopyButton.classList.remove("done");
    const cta = promptOpener?.closest("nav") ? "prompt_nav" : "prompt_page";
    let copied = false;
    try {
      await writeClipboard(prompt);
      copied = true;
    } catch {
      // The dialog also provides the text for manual copying.
    } finally {
      promptCopyPending = false;
    }
    promptStatus.textContent = copied
      ? "Copied to clipboard. Paste it into ChatGPT, Claude Code, Codex or Cursor."
      : "Couldn’t copy automatically. Select and copy the prompt below.";
    promptDialog.classList?.toggle("copied", copied);
    if (copied && promptDialog.open) {
      promptCopyButton.classList.add("done");
      promptCopyFeedbackTimer = setTimeout(() => promptCopyButton.classList.remove("done"), 2500);
    }
    globalThis.trackAcquisition?.(copied ? "prompt_copy_success" : "prompt_copy_failure", {
      cta,
    });
  }

  let articleCopyAttempt = 0;
  let articleCopyPending = false;
  async function copyArticle(button) {
    if (articleCopyPending) return;
    const toolbar = button.closest("[data-article-tools]");
    const label = button.querySelector("span");
    const feedback = toolbar.querySelector("[data-article-copy-status]");
    const attempt = ++articleCopyAttempt;
    articleCopyPending = true;
    // Keep keyboard focus on the button while ignoring repeated activation.
    button.setAttribute("aria-disabled", "true");
    button.setAttribute("aria-busy", "true");
    toolbar.classList.remove("copy-error");
    label.textContent = "Copying…";
    feedback.textContent = "Copying article Markdown…";
    try {
      const value = JSON.parse(toolbar.querySelector("[data-article-markdown]")?.textContent ?? "null");
      if (typeof value !== "string") throw Error("Missing article Markdown");
      await writeClipboard(value);
      label.textContent = "Copied";
      feedback.textContent = "Article Markdown copied. Paste it into your agent.";
      setTimeout(() => {
        if (attempt !== articleCopyAttempt) return;
        label.textContent = "Copy page as .md";
        feedback.textContent = "";
      }, 2500);
    } catch {
      label.textContent = "Copy page as .md";
      feedback.textContent = "Copy failed. Open .md and copy the article there.";
      toolbar.classList.add("copy-error");
    } finally {
      articleCopyPending = false;
      button.removeAttribute("aria-disabled");
      button.removeAttribute("aria-busy");
    }
  }

  const startPromptButtons = "[data-start-prompt], [data-copy-prompt-again]";
  const buttons = `[data-copy], #copy, #shcopy, [data-wincopy], [data-copy-prompt], [data-copy-code], [data-copy-article], ${startPromptButtons}`;
  document.querySelectorAll(buttons).forEach((button) => {
    if (button.matches(`[data-copy-code], [data-copy-article], ${startPromptButtons}`)) return;
    const label = button.querySelector("span");
    const text = button.closest("nav") ? "Copy prompt" : "Copy prompt for your agent";
    if (label) label.textContent = text;
    else if (button.matches("[data-copy-prompt]")) button.textContent = text;
  });
  document.addEventListener(
    "click",
    async (event) => {
      const button = event.target.closest?.(buttons);
      if (!button) {
        const link = event.target.closest?.("a[href]");
        if (link) {
          try {
            const target = new globalThis.URL(link.href, location.href);
            if ((target.origin === location.origin || target.origin === "https://ohmyho.st" || target.origin === "https://app.ohmyho.st") && target.pathname === "/login") {
              const processing = globalThis.trackAcquisition?.("cta_click", { cta: "login" });
              if (processing?.then && (event.button ?? 0) === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.defaultPrevented && link.target !== "_blank" && !link.hasAttribute?.("download")) {
                event.preventDefault();
                try { await processing; } catch { /* Analytics cannot prevent sign-in. */ }
                location.assign(target.href);
              }
            }
          } catch { /* Invalid links are not acquisition events. */ }
        }
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (button.dataset?.copyArticle !== undefined) {
        await copyArticle(button);
        return;
      }
      if (promptDialog && button.matches(startPromptButtons)) {
        await copyStartPrompt(button);
        return;
      }
      const label = button.querySelector("span") || button;
      const block = button.closest(".copy-block");
      const value = block ? block.querySelector("pre code").textContent : prompt;
      if (block) button.classList.remove("copy-error", "done");
      try {
        await writeClipboard(value);
        if (!block) globalThis.trackAcquisition?.("prompt_copy_success", { cta: button.closest("nav") ? "prompt_nav" : "prompt_page" });
        label.textContent = "Copied";
        if (block) button.title = "Copy text";
        button.classList.add("done");
        setTimeout(() => {
          label.textContent = block ? "" : button.closest("nav") ? "Copy prompt" : "Copy prompt for your agent";
          button.classList.remove("done");
        }, 2500);
      } catch {
        if (!block) globalThis.trackAcquisition?.("prompt_copy_failure", { cta: button.closest("nav") ? "prompt_nav" : "prompt_page" });
        label.textContent = block ? "Copy failed — select the text" : button.closest("nav") ? "Copy failed" : "Copy failed — select the prompt";
        if (block) { button.classList.add("copy-error"); button.title = "Copy failed — select the text"; }
      }
    },
    true,
  );
  const roadmap = document.getElementById("roadmap");
  if (roadmap) {
    const buttons = [...roadmap.querySelectorAll("[data-vote]")],
      message = roadmap.querySelector('[role="status"]'),
      retry = roadmap.querySelector("[data-vote-retry]");
    const choices = new Map();
    let ready = false,
      pending = null,
      busy = false;
    function lock(value) {
      buttons.forEach((button) => (button.disabled = value));
      retry.disabled = value;
    }
    function apply(result) {
      if (!result || !Array.isArray(result.votes) || result.votes.length !== 3) throw Error("save");
      const seen = new Set();
      for (const vote of result.votes) {
        if (
          !vote ||
          !["eu", "iso27001", "soc2"].includes(vote.feature) ||
          ![null, "up", "down"].includes(vote.choice) ||
          seen.has(vote.feature)
        )
          throw Error("save");
        seen.add(vote.feature);
      }
      for (const vote of result.votes) choices.set(vote.feature, vote.choice);
      buttons.forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(choices.get(button.dataset.f) === button.dataset.vote),
        ),
      );
    }
    async function load() {
      if (busy) return;
      busy = true;
      lock(true);
      message.textContent = "Loading your votes…";
      try {
        const response = await fetch("/want", { cache: "no-store" });
        if (!response.ok) throw Error(response.status === 429 ? "rate" : "save");
        apply(await response.json());
        ready = true;
        message.textContent = "";
        retry.hidden = true;
      } catch (error) {
        message.textContent =
          error.message === "rate"
            ? "Please wait a minute, then retry."
            : "Your votes could not be loaded. Please retry.";
        retry.hidden = false;
      } finally {
        busy = false;
        lock(!ready);
        retry.disabled = false;
      }
    }
    async function save() {
      if (!pending || busy) return;
      busy = true;
      lock(true);
      message.textContent = "Saving your vote…";
      try {
        const response = await fetch("/want", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(pending),
        });
        if (!response.ok)
          throw Error(
            response.status === 429 ? "rate" : response.status === 409 ? "reload" : "save",
          );
        const result = await response.json();
        if (result.accepted !== true) throw Error("save");
        apply(result);
        pending = null;
        retry.hidden = true;
        message.textContent = "Vote saved. Thank you.";
      } catch (error) {
        message.textContent =
          error.message === "rate"
            ? "Please wait a minute, then retry."
            : error.message === "reload"
              ? "Your browser could not remember this vote. Allow site cookies and reload."
              : "Your vote was not confirmed. Please retry.";
        retry.hidden = false;
      } finally {
        busy = false;
        lock(false);
      }
    }
    roadmap.addEventListener("click", (event) => {
      const button = event.target.closest?.("[data-vote]");
      if (!button || !ready || busy) return;
      event.preventDefault();
      if (pending) {
        message.textContent = "Retry the unconfirmed vote before changing it.";
        retry.hidden = false;
        retry.focus();
        return;
      }
      pending = {
        feature: button.dataset.f,
        choice: choices.get(button.dataset.f) === button.dataset.vote ? null : button.dataset.vote,
        idempotency_key: crypto.randomUUID(),
      };
      void save();
    });
    retry.addEventListener("click", () => {
      if (pending) void save();
      else void load();
    });
    void load();
  }
  const status = document.getElementById("service-status");
  if (status)
    fetch("/status.json", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw Error("status");
        return response.json();
      })
      .then((result) => {
        status.replaceChildren();
        for (const component of result.components) {
          const row = document.createElement("p");
          row.textContent = component.name + ": " + component.status.replaceAll("_", " ");
          status.append(row);
        }
        const time = document.createElement("p");
        time.textContent = "Checked " + result.observed_at;
        status.append(time);
      })
      .catch(() => (status.textContent = "Status is temporarily unavailable. Please retry."));
})();
