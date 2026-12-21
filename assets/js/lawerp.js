/* Bora Law ERP — landing page interactions (demo). */
(function () {
  "use strict";

  const { $, $$, toast, esc } = ZS;

  /* ---------- billing period toggle ---------- */
  const billButtons = $$("[data-bill]");
  billButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.bill;
      billButtons.forEach(b => b.classList.toggle("on", b === btn));
      $$("[data-price]").forEach(el => {
        const next = el.dataset[mode];
        if (next) el.textContent = next;
      });
      $$("[data-bill-note]").forEach(el => {
        const text = el.textContent;
        el.textContent = mode === "annual"
          ? text.replace("Billed monthly", "Billed annually · 15% saved")
          : text.replace("Billed annually · 15% saved", "Billed monthly");
      });
    });
  });

  /* ---------- demo request form ---------- */
  const form = $("#demoForm");
  if (form) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const name = $("#dfName");
      const firm = $("#dfFirm");
      const email = $("#dfEmail");
      const phone = $("#dfPhone");
      let ok = true;
      [name, firm, email, phone].forEach(input => {
        input.classList.remove("bad");
        if (!input.value.trim()) { input.classList.add("bad"); ok = false; }
      });
      if (ok && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        email.classList.add("bad");
        ok = false;
      }
      if (!ok) {
        toast("Check the highlighted fields", "Name, firm, a valid work email and phone are needed.", "warn");
        return;
      }
      const rec = {
        name: name.value.trim(),
        firm: firm.value.trim(),
        email: email.value.trim(),
        phone: phone.value.trim(),
        size: $("#dfSize").value,
        interest: $("#dfInterest").value,
        message: $("#dfMsg").value.trim()
      };
      if (ZS.notify) {
        ZS.notify(rec.email, "Bora Law ERP walkthrough request", rec.firm + " · " + rec.size + " people · " + rec.interest, "lawerp");
      }
      try { localStorage.setItem("bora.lawerp.demoRequest", JSON.stringify(rec)); } catch (err) {}
      toast("Walkthrough requested", "Thank you, " + rec.name.split(/\s+/)[0] + ". We logged a demo request for " + rec.firm + ".", "success");
      const note = $("#demoNote");
      if (note) {
        note.innerHTML = '<span style="color:var(--em-bright);font-weight:600">Request saved for ' + esc(rec.firm) +
          '.</span> Demo only — nothing was sent to a server.';
      }
      form.reset();
    });
    $$("#demoForm .input").forEach(input => input.addEventListener("input", () => input.classList.remove("bad")));
  }
})();
