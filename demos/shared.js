/* Small dialog helpers shared by the portfolio demos (replaces window.prompt / window.confirm). */
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function open(opts) {
    return new Promise((resolve) => {
      const opener = document.activeElement;
      const d = document.createElement("dialog");
      d.className = "ui-dialog";
      d.setAttribute("aria-labelledby", "ui-title");
      d.innerHTML =
        '<form method="dialog">' +
        '<h2 id="ui-title">' + esc(opts.title) + "</h2>" +
        (opts.body ? "<p>" + esc(opts.body) + "</p>" : "") +
        (opts.input ? '<label for="ui-in">' + esc(opts.input) + '</label><textarea id="ui-in" maxlength="200" rows="3"' + (opts.optional ? "" : " required") + "></textarea>" : "") +
        '<div class="ui-actions"><button type="submit" value="cancel" class="btn ghost" formnovalidate>Cancel</button>' +
        '<button type="submit" value="ok" class="btn' + (opts.danger ? " danger" : "") + '">' + esc(opts.ok || "OK") + "</button></div></form>";
      document.body.appendChild(d);
      const input = d.querySelector("#ui-in");
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        const value = input ? input.value.trim() : "";
        if (d.open) d.close();
        d.remove();
        if (opener && opener.focus && document.contains(opener)) opener.focus();
        // The caller often re-renders right after we resolve, which destroys the button that opened us.
        // Check again once that has happened and, if focus was lost, park it on <main> instead of the page top.
        setTimeout(() => {
          const a = document.activeElement;
          if (!a || a === document.body) {
            const m = document.querySelector("main");
            if (m) { m.setAttribute("tabindex", "-1"); m.focus({ preventScroll: true }); }
          }
        }, 0);
        resolve(ok ? (input ? value : true) : null);
      };
      // Submit fires only after built-in validation passes (required reason); Cancel skips validation.
      if (input) input.addEventListener("input", () => input.setCustomValidity(""));
      d.querySelector("form").addEventListener("submit", (e) => {
        const wantsOk = !!e.submitter && e.submitter.value === "ok";
        // A reason made only of spaces counts as empty: keep the dialog open and say why.
        if (wantsOk && input && input.required && !input.value.trim()) {
          e.preventDefault();
          input.setCustomValidity("Please enter a reason.");
          input.reportValidity();
          return;
        }
        finish(wantsOk);
      });
      // Escape key / programmatic close fall back to "cancelled".
      d.addEventListener("cancel", () => finish(false));
      d.addEventListener("close", () => finish(d.returnValue === "ok"));
      d.showModal();
      (input || d.querySelector('button[value="ok"]')).focus();
    });
  }

  /* One persistent, empty live region per page. Screen readers reliably announce text changes in a region that already exists
     (newly inserted role="status" boxes are announced inconsistently). */
  const live = document.createElement("div");
  live.id = "ui-live";
  live.className = "sr-only";
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  document.body.appendChild(live);
  function announce(text) {
    live.textContent = "";
    setTimeout(() => { live.textContent = String(text); }, 50);
  }

  /* Run a render function and put keyboard focus back on the equivalent control afterwards.
     Matches by id, then aria-label, then data-* attributes; if the control is gone (e.g. an approved row), focus goes to <main>. */
  function keepFocus(render) {
    const a = document.activeElement;
    const keep = a && a !== document.body ? {
      id: a.id || "",
      label: a.getAttribute("aria-label") || "",
      data: a.getAttributeNames().filter((n) => n.startsWith("data-")).map((n) => [n, a.getAttribute(n)]),
    } : null;
    render();
    if (!keep) return;
    let n = null;
    if (keep.id) n = document.getElementById(keep.id);
    if (!n && keep.label) n = [...document.querySelectorAll("[aria-label]")].find((x) => x.getAttribute("aria-label") === keep.label);
    if (!n && keep.data.length) {
      try { n = document.querySelector(keep.data.map(([k, v]) => "[" + k + '="' + CSS.escape(v) + '"]').join("")); } catch (e) { n = null; }
    }
    if (!n) { n = document.querySelector("main"); if (n) n.setAttribute("tabindex", "-1"); }
    if (n && n.focus) n.focus({ preventScroll: true });
  }

  /* ui.reason(title, label, {optional}) -> Promise<string|null>  (null = cancelled; "" = confirmed with no text, only when optional)
     ui.confirm(title, body, okLabel) -> Promise<true|null> */
  window.ui = {
    announce,
    keepFocus,
    prompt: (title, label, ok, o) => open({ title, body: o && o.body, input: label, ok: ok || "Send", danger: false, optional: !!(o && o.optional) }),
    reason: (title, label, o) => open({ title, input: label || "Reason (required)", ok: (o && o.ok) || "Reject", danger: true, optional: !!(o && o.optional) }),
    confirm: (title, body, ok) => open({ title, body, ok: ok || "Confirm" }),
  };
})();
