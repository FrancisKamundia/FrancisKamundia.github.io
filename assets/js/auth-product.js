(function () {
  "use strict";

  const ZS = window.ZS;
  const { $, $$, icon } = ZS;
  const toast = ZS.toast;

  const body = document.body;
  const key = body.getAttribute("data-product") || "rewards";
  const mode = body.getAttribute("data-mode") === "signup" ? "signup" : "login";
  const isSignup = mode === "signup";

  const PRODUCTS = {
    rewards: {
      name: "Bora Rewards", short: "Rewards", chip: "Loyalty · mall & Jaza",
      orgLabel: "Mall or store group", orgPlaceholder: "e.g. Jaza Milimani",
      dest: "loyalty.html",
      login: {
        title: "Welcome back.",
        sub: "Sign in to your rewards pass — points, tiers and what's ready to redeem, on the same account as your wallet.",
        cta: "Enter Rewards"
      },
      signup: {
        title: "Start earning points.",
        sub: "One pass for participating mall stores and every Jaza branch. Earn at the till, redeem before you leave.",
        cta: "Create rewards pass"
      },
      art: {
        chip: "Rewards · live pass", live: "Points this week", stamp: "17 Nov · 06:40 EAT",
        headline: "Points on<br>every <em>errand.</em>",
        para: "The pass lives with your wallet. Earn inside the mall and at every Jaza till, then spend points the moment the queue moves.",
        rows: [
          { ic: "ok", icon: "check", b: "Jaza Milimani", s: "2× launch points", amt: "+320 pts" },
          { ic: "ok", icon: "check", b: "Gold tier reached", s: "3,000 lifetime points", amt: "Gold" },
          { ic: "warn", icon: "eye", b: "Ready to redeem", s: "4,820 points", amt: "KES 482" }
        ],
        foot: ["+320 pts", "one pass, any store"]
      },
      quote: "I redeem at the till without carrying another card. The points sit next to my wallet.",
      cite: "Wanjiru M. · Jaza shopper"
    },

    save: {
      name: "Bora Save", short: "Save", chip: "Bora Save · Tradium custody",
      orgLabel: "Cooperative or SACCO", orgPlaceholder: "e.g. Kijani Cooperative",
      dest: "savings.html",
      login: {
        title: "Welcome back.",
        sub: "Sign in to your Bora Save pots — goals, locked deposits and the T+1 withdrawal queue.",
        cta: "Enter Bora Save"
      },
      signup: {
        title: "Open a save pot.",
        sub: "Start from KES 100. Set a goal, lock a term and watch it grow under Tradium custody.",
        cta: "Open a save pot"
      },
      art: {
        chip: "Bora Save · Tradium custody", live: "This week", stamp: "17 Nov · 06:41 EAT",
        headline: "Small amounts,<br>kept <em>serious.</em>",
        para: "Round-ups, standing orders and a goal you can name. Custody sits with a CMA-regulated custodian, not a group treasurer.",
        rows: [
          { ic: "ok", icon: "check", b: "Daily round-up", s: "Auto-saved · 7 days", amt: "+2,000" },
          { ic: "ok", icon: "check", b: "School fees goal", s: "Locked 90 days", amt: "+18,000" },
          { ic: "warn", icon: "eye", b: "Withdrawal", s: "T+1 to M-Pesa", amt: "Ready" }
        ],
        foot: ["KES 100 min", "T+1 settlement"]
      },
      quote: "Two hundred bob a day and the goal fills itself. School fees are covered by term two.",
      cite: "Peter K. · Kijani Cooperative"
    },

    give: {
      name: "Bora Give", short: "Give", chip: "Bora Give · Churches",
      orgLabel: "Church or parish", orgPlaceholder: "e.g. Deliverance Church",
      dest: "church.html",
      login: {
        title: "Welcome back.",
        sub: "Sign in to the giving desk — offerings, purpose splits and a receipt for every gift.",
        cta: "Enter Bora Give"
      },
      signup: {
        title: "Set up giving.",
        sub: "One page for the offering, the building fund and outreach. Receipts issue on the spot.",
        cta: "Create a giving page"
      },
      art: {
        chip: "Bora Give · Churches", live: "Second mass", stamp: "Sun · 11:02 EAT",
        headline: "The offering,<br>already <em>counted.</em>",
        para: "Members give from the pew; the count, the purpose split and the receipt all settle before the last hymn.",
        rows: [
          { ic: "ok", icon: "check", b: "Sunday offering", s: "Catholic · 2nd mass", amt: "+8,400" },
          { ic: "ok", icon: "check", b: "Building fund", s: "Purpose split", amt: "+5,000" },
          { ic: "warn", icon: "eye", b: "Receipt issued", s: "SMS + ledger line", amt: "on spot" }
        ],
        foot: ["8,400 given", "every gift receipted"]
      },
      quote: "It is counted and receipted before we leave the pew. No more Saturday reconciliations.",
      cite: "Rev. Otieno · Deliverance Church"
    },

    law: {
      name: "BoraLaw", short: "Law", chip: "BoraLaw · legal marketplace",
      orgLabel: "Law firm", orgPlaceholder: "e.g. Kamau & Partners Advocates",
      dest: "boralaw.html",
      login: {
        title: "Welcome back.",
        sub: "Sign in to BoraLaw — your bookings, consultations and receipts, with the 20% fee split on every one.",
        cta: "Enter BoraLaw"
      },
      signup: {
        title: "Join BoraLaw.",
        sub: "Find a KSL-registered advocate, book a consultation and pay on any rail. Fees are shown before you commit.",
        cta: "Create a BoraLaw account"
      },
      art: {
        chip: "BoraLaw · legal marketplace", live: "Consult awaited", stamp: "17 Nov · 09:14 EAT",
        headline: "Good counsel,<br>clearly <em>priced.</em>",
        para: "Compare advocates by speciality, ranking and fee, book the call and pay on M-Pesa, bank, card or crypto — the split is on the receipt.",
        rows: [
          { ic: "ok", icon: "check", b: "Adv. Njeri Kamau", s: "Family law · 9.2", amt: "KES 6,500" },
          { ic: "ok", icon: "check", b: "Video consult", s: "20% fee receipted", amt: "Confirmed" },
          { ic: "warn", icon: "eye", b: "Advocate share", s: "Remitted monthly", amt: "80%" }
        ],
        foot: ["24 practice areas", "KSL-registered"]
      },
      quote: "The fee was on the screen before I called. That is the whole point of it.",
      cite: "Achieng O. · Nairobi"
    },

    rotary: {
      name: "Rotary APP", short: "Rotary", chip: "Rotary APP · Powered by Bora",
      orgLabel: "Rotary club", orgPlaceholder: "e.g. Rotary Club of Nakuru",
      dest: "rotary.html",
      login: {
        title: "Welcome back.",
        sub: "Sign in to your Rotary dashboard — attendance, dues, points and committees for the club.",
        cta: "Enter dashboard"
      },
      signup: {
        title: "Set up your club.",
        sub: "One login for check-in, dues, makeups and board reports. Powered by Bora.",
        cta: "Create club login"
      },
      art: {
        chip: "Rotary APP · Powered by Bora", live: "This quarter", stamp: "17 Nov · 07:05 EAT",
        headline: "The club,<br>kept <em>honest.</em>",
        para: "Attendance, dues, points and committee work in one place, so the board trusts the numbers before the meeting starts.",
        rows: [
          { ic: "ok", icon: "check", b: "Weekly meeting", s: "Attendance 92% · 44/48", amt: "Today" },
          { ic: "ok", icon: "check", b: "Dues settled", s: "Quarter 4 · paid", amt: "+2,500" },
          { ic: "warn", icon: "eye", b: "Makeup to log", s: "Club transfer", amt: "1 open" }
        ],
        foot: ["44 / 48 attended", "Powered by Bora"]
      },
      quote: "Check-in, dues and makeups in one place. The board finally trusts the numbers.",
      cite: "Rotarian Kimani · Club Secretary"
    },

    lawerp: {
      name: "Bora Law ERP", short: "Law ERP", chip: "Bora Law ERP · Practice management",
      orgLabel: "Firm name", orgPlaceholder: "e.g. Wanjiru & Associates Advocates",
      dest: "lawerp.html",
      firm: true,
      login: {
        title: "Welcome back.",
        sub: "Sign in to the firm workspace — matters, hearings, invoices, eTIMS stamps, trust ledgers and reports behind your role.",
        cta: "Enter workspace"
      },
      signup: {
        title: "Set up the firm.",
        sub: "Create the firm workspace for Bora Law ERP — matters, trust accounting, eTIMS billing and a client portal under your own firm domain.",
        cta: "Create firm account"
      },
      art: {
        chip: "Bora Law ERP · Practice management", live: "Today at the firm", stamp: "Tue · 15 Dec 2026",
        headline: "The practice,<br>in good <em>order.</em>",
        para: "Matters, court dates, eTIMS invoices, M-PESA receipts and client trust ledgers on one desk — with the responsibility split clear for every role.",
        rows: [
          { ic: "ok", icon: "check", b: "Hearing — COMM/1245/2026", s: "Milimani Commercial Court", amt: "19 Dec" },
          { ic: "ok", icon: "check", b: "INV-2026-115 stamped", s: "eTIMS control number + QR", amt: "Paid" },
          { ic: "warn", icon: "eye", b: "Trust ledgers", s: "Three-way recon agrees", amt: "KES 180,000" }
        ],
        foot: ["0 trust exceptions", "30 · 7 · 1 day alerts"]
      },
      quote: "The hearing date, the deadline alert and the invoice all live on one matter file. Nothing is retyped.",
      cite: "Adv. Wanjiru Kamau · Managing Partner"
    }
  };

  const p = PRODUCTS[key] || PRODUCTS.rewards;
  const copy = isSignup ? p.signup : p.login;

  /* ---------------- brand ---------------- */
  const brand = $(".brand");
  if (brand && !brand.querySelector(".brand-prod")) {
    const badge = document.createElement("span");
    badge.className = "brand-prod";
    badge.textContent = p.name;
    brand.appendChild(badge);
  }
  document.title = p.name + " · " + (isSignup ? "Create account" : "Sign in") + " · Bora";

  /* ---------------- field helper ---------------- */
  function field(id, label, type, iconName, placeholder, autocomplete, extra) {
    extra = extra || {};
    const isPw = type === "password";
    const peek = isPw
      ? '<button type="button" class="peek" id="' + id + 'Peek" data-target="' + id + '" aria-label="Show password">' + icon("eye", 15) + "</button>"
      : "";
    const val = extra.value ? ' value="' + extra.value + '"' : "";
    const suffix = extra.suffix ? '<span class="input-suffix">' + extra.suffix + "</span>" : "";
    const attrs = extra.inputmode ? ' inputmode="' + extra.inputmode + '"' : "";
    return (
      '<div class="field">' +
        '<label class="label" for="' + id + '">' + label +
          (extra.optional ? '<span class="auth-opt">optional</span>' : "") +
        "</label>" +
        '<div class="input-wrap' + (extra.suffix ? " has-suffix" : "") + '" id="' + id + 'Wrap">' +
          icon(iconName, 15) +
          '<input class="input has-ic" id="' + id + '" type="' + type + '" placeholder="' + placeholder +
            '" autocomplete="' + autocomplete + '"' + val + attrs + ">" +
          suffix + peek +
        "</div>" +
        '<div class="field-err" id="' + id + 'Err"></div>' +
      "</div>"
    );
  }

  /* ---------------- card ---------------- */
  const card = $("#authCard");
  card.className = "auth-card" + (isSignup ? " auth-signup" : "");
  const firmMode = isSignup && !!p.firm;

  const fields = firmMode
    ? '<div class="auth-row-3">' +
        field("authFirst", "First name", "text", "user", "Wanjiru", "given-name") +
        field("authMiddle", "Middle name", "text", "user", "—", "additional-name", { optional: true }) +
        field("authLast", "Last name", "text", "user", "Kamau", "family-name") +
      "</div>" +
      field("authEmail", "Work email", "email", "mail", "you@firm.co.ke", "email") +
      field("authPhone", "Phone number", "tel", "smartphone", "+254 7xx xxx xxx", "tel") +
      field("authFirmName", "Firm name", "text", "briefcase", "Wanjiru & Associates Advocates", "organization") +
      '<div class="auth-row-2">' +
        field("authEmployees", "Firm employees", "number", "users", "e.g. 12", "offline", { inputmode: "numeric" }) +
        field("authDomain", "Firm domain", "text", "globe", "yourfirm", "offline", { suffix: ".bora.demo", inputmode: "url" }) +
      "</div>" +
      field("authPassword", "New password", "password", "lock", "At least 10 characters", "new-password") +
      field("authConfirm", "Confirm password", "password", "lock", "Repeat the password", "new-password")
    : (isSignup ? field("authName", "Full name", "text", "user", "Amina Wanjiru", "name") : "") +
      field("authEmail", "Email", "email", "mail", "you@example.com", "email") +
      (isSignup ? field("authPhone", "M-Pesa phone", "tel", "smartphone", "+254 7xx xxx xxx", "tel") : "") +
      (isSignup ? field("authOrg", p.orgLabel, "text", "briefcase", p.orgPlaceholder, "organization", { optional: true }) : "") +
      field("authPassword", "Password", "password", "lock", isSignup ? "At least 10 characters" : "Your password",
        isSignup ? "new-password" : "current-password");

  const submitIcon = icon("arrow-right", 15);

  const forgot = isSignup
    ? ""
    : '<button type="button" class="link-quiet" id="forgotBtn">Forgotten?</button>';

  const terms = isSignup
    ? '<label class="auth-terms"><input type="checkbox" id="authTerms">' +
        "<span>I agree to the demo <a href=\"#\">terms</a> and understand no real money moves.</span></label>"
    : "";

  const passkey = isSignup
    ? ""
    : '<div class="auth-or"><span>or</span></div>' +
      '<button class="btn btn-line btn-block" id="passkeyBtn">' + icon("fingerprint", 17) + " Use a passkey</button>";

  card.innerHTML =
    '<div class="eyebrow">' + p.chip + "</div>" +
    '<h1 class="serif">' + copy.title + "</h1>" +
    '<p class="auth-sub">' + copy.sub + "</p>" +
    '<form id="authForm" novalidate>' +
      fields +
      terms +
      '<button class="btn btn-solid btn-block btn-lg auth-submit" type="submit" id="authSubmit">' +
        '<span id="authSubmitLabel">' + copy.cta + "</span>" + submitIcon +
      "</button>" +
    "</form>" +
    '<p class="auth-switch"><span>' + (isSignup ? "Already have an account?" : "New to " + p.short + "?") +
      '</span> <button type="button" class="link-quiet" id="switchBtn">' +
      (isSignup ? "Sign in" : "Create an account") + "</button></p>" +
    passkey +
    '<p class="auth-fine">This is an interactive demo. No credentials are stored and no real money moves.</p>';

  /* ---------------- art ---------------- */
  const art = $("#authArt");
  const rows = p.art.rows
    .map(r =>
      '<div class="al-row">' +
        '<span class="al-ic ' + r.ic + '">' + icon(r.icon, 10) + "</span>" +
        "<div><b>" + r.b + "</b><span>" + r.s + "</span></div>" +
        "<em>" + r.amt + "</em>" +
      "</div>")
    .join("");

  art.innerHTML =
    '<div class="aa-glow" aria-hidden="true"></div>' +
    '<div class="aa-top">' +
      '<span class="aa-chip">' + icon("shield", 13) + " " + p.art.chip + "</span>" +
      '<span class="aa-city">Nairobi · 06:42 EAT</span>' +
    "</div>" +
    '<div class="aa-copy">' +
      '<h2 class="serif">' + p.art.headline + "</h2>" +
      "<p>" + p.art.para + "</p>" +
    "</div>" +
    '<div class="aa-ledger" aria-hidden="true">' +
      '<div class="al-head"><span class="dot-live"><i></i> ' + p.art.live + "</span>" +
        '<span class="al-stamp">' + p.art.stamp + "</span></div>" +
      '<div class="al-rows">' + rows + "</div>" +
      '<div class="al-foot"><span><b>' + p.art.foot[0] + "</b></span><span>" + p.art.foot[1] + "</span></div>" +
    "</div>" +
    '<blockquote class="aa-quote">\u201C' + p.quote + '\u201D<cite>' + p.cite + "</cite></blockquote>";

  /* ---------------- behaviour ---------------- */
  const mail = $("#authEmail");
  const pass = $("#authPassword");
  const name = $("#authName");
  const phone = $("#authPhone");
  const org = $("#authOrg");
  const first = $("#authFirst");
  const middle = $("#authMiddle");
  const last = $("#authLast");
  const firmName = $("#authFirmName");
  const emp = $("#authEmployees");
  const domain = $("#authDomain");
  const confirmPw = $("#authConfirm");
  const submit = $("#authSubmit");
  const submitLabel = $("#authSubmitLabel");

  $$(".peek").forEach(peekBtn => {
    peekBtn.addEventListener("click", () => {
      const target = $("#" + peekBtn.dataset.target);
      if (!target) return;
      const showing = target.type === "text";
      target.type = showing ? "password" : "text";
      peekBtn.innerHTML = icon(showing ? "eye" : "eye-off", 15);
      peekBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    });
  });

  function err(input, message) {
    const wrap = $("#" + input.id + "Wrap");
    const box = $("#" + input.id + "Err");
    if (wrap) wrap.classList.add("bad");
    if (box) { box.textContent = message; box.classList.add("show"); }
  }
  function clearErr(input) {
    const wrap = $("#" + input.id + "Wrap");
    const box = $("#" + input.id + "Err");
    if (wrap) wrap.classList.remove("bad");
    if (box) box.classList.remove("show");
  }

  const isMail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const isPhone = v => /^\+?\d{9,13}$/.test(v.replace(/[\s()-]/g, ""));

  function validate() {
    let ok = true;
    if (firmMode) {
      if (!first.value.trim()) { err(first, "First name is required."); ok = false; }
      if (!last.value.trim()) { err(last, "Last name is required."); ok = false; }
      if (!isMail(mail.value.trim())) { err(mail, "That work email doesn't look right."); ok = false; }
      if (!isPhone(phone.value.trim())) { err(phone, "Use a valid phone, e.g. 0712 345 678."); ok = false; }
      if (!firmName.value.trim()) { err(firmName, "Tell us the firm's name."); ok = false; }
      const empN = parseInt(emp.value, 10);
      if (!empN || empN < 1 || empN > 5000) { err(emp, "Enter how many people work at the firm."); ok = false; }
      const dom = domain.value.trim().toLowerCase().replace(/\.bora\.demo$/, "");
      if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(dom)) {
        err(domain, "Use 3–30 lowercase letters, digits or hyphens."); ok = false;
      }
      if (pass.value.length < 10) {
        err(pass, "Use at least 10 characters."); ok = false;
      } else if (!(/[A-Za-z]/.test(pass.value) && /\d/.test(pass.value))) {
        err(pass, "Mix at least one letter and one number."); ok = false;
      }
      if (!confirmPw.value || confirmPw.value !== pass.value) {
        err(confirmPw, "The passwords do not match."); ok = false;
      }
    } else {
      if (isSignup && !name.value.trim()) { err(name, "Tell us the name that belongs on this account."); ok = false; }
      if (!isMail(mail.value.trim())) { err(mail, "That email doesn't look right."); ok = false; }
      if (isSignup && !isPhone(phone.value.trim())) { err(phone, "Use a valid phone, e.g. 0712 345 678."); ok = false; }
      const min = isSignup ? 10 : 4;
      if (pass.value.length < min) {
        err(pass, "Use at least " + min + " characters."); ok = false;
      } else if (isSignup && !(/[A-Za-z]/.test(pass.value) && /\d/.test(pass.value))) {
        err(pass, "Mix at least one letter and one number."); ok = false;
      }
    }
    if (isSignup) {
      const termsBox = $("#authTerms");
      if (termsBox && !termsBox.checked) { toast("One more step", "Tick the demo terms to continue.", "warn"); ok = false; }
    }
    return ok;
  }

  function setLoading(on) {
    if (!submit) return;
    submit.disabled = on;
    submit.classList.toggle("loading", on);
    if (on) submitLabel.textContent = isSignup ? "Creating account" : "Signing in";
    else submitLabel.textContent = copy.cta;
  }

  function enter(mfa) {
    setLoading(true);
    if (ZS.saveProfile) {
      const fullName = firmMode ? [first.value.trim(), middle.value.trim(), last.value.trim()].filter(Boolean).join(" ") : "";
      const subdomain = firmMode ? domain.value.trim().toLowerCase().replace(/\.bora\.demo$/, "") : "";
      ZS.saveProfile({
        name: fullName || (name && name.value.trim()) || (ZS.profile() && ZS.profile().name) || "",
        email: mail.value.trim(),
        phone: (phone && phone.value.trim()) || "",
        org: firmMode ? firmName.value.trim() : ((org && org.value.trim()) || ""),
        firm: firmMode ? firmName.value.trim() : undefined,
        employees: firmMode ? parseInt(emp.value, 10) : undefined,
        domain: firmMode ? subdomain + ".bora.demo" : undefined,
        product: key,
        signedInAt: new Date().toISOString(),
        mfa: mfa || "",
        mfaVerifiedAt: mfa ? new Date().toISOString() : ""
      });
    }
    setTimeout(() => { location.href = p.dest; }, 720);
  }

  /* ---------------- two-step verification (Bora Law ERP) ---------------- */
  async function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle && window.isSecureContext) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    }
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      h1 = Math.imul(h1 ^ str.charCodeAt(i), 16777619) >>> 0;
      h2 = (Math.imul(h2, 31) + str.charCodeAt(i)) >>> 0;
    }
    return ((h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")) + (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0"))).padEnd(64, "0").slice(0, 64);
  }
  function workspaceState() {
    try {
      const st = ZS.store("lawerp", null).read();
      if (st && st.security && st.security.twofa && st.security.twofa.enabled && st.security.twofa.secret) return st;
    } catch (e) { /* no workspace yet */ }
    return null;
  }
  const twoFaOn = key === "lawerp" && !isSignup && !!workspaceState();
  let mfaMode = "app";
  let mfaTimer = null;
  function stopMfaTimer() { if (mfaTimer) { clearInterval(mfaTimer); mfaTimer = null; } }

  function finishMfa(method) {
    stopMfaTimer();
    const btn = $("#mfaSubmit"), lbl = $("#mfaSubmitLabel");
    if (btn) { btn.disabled = true; btn.classList.add("loading"); }
    if (lbl) lbl.textContent = "Verifying";
    toast("Second factor verified", method === "backup" ? "Backup code accepted — it cannot be used again." : "Authenticator code accepted.", "success");
    enter(method);
  }

  async function submitMfa() {
    const st = workspaceState();
    if (!st) { enter(); return; }
    const cfg = st.security.twofa;
    const input = $("#mfaCode"), wrap = $("#mfaCodeWrap"), errBox = $("#mfaCodeErr");
    if (!input) return;
    const raw = input.value.trim();
    const fail = msg => {
      if (wrap) wrap.classList.add("bad");
      if (errBox) { errBox.textContent = msg; errBox.classList.add("show"); }
      input.focus();
    };
    if (mfaMode === "app") {
      const digits = raw.replace(/\D/g, "");
      if (digits.length !== 6) { fail("Enter the 6-digit code from your authenticator app."); return; }
      if (!ZS.totpVerify(cfg.secret, digits, Date.now(), 1)) {
        fail("That code is not valid right now. Check the time on your phone and use the newest code.");
        return;
      }
      finishMfa("authenticator");
    } else {
      const norm = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (norm.length !== 8) { fail("A backup code is 8 characters, like ABCD-EFGH."); return; }
      const hash = await sha256Hex(norm);
      const hit = (cfg.backupCodes || []).find(c => !c.used && c.hash === hash);
      if (!hit) { fail("That backup code has already been used or does not match."); return; }
      hit.used = true;
      hit.usedAt = new Date().toISOString();
      ZS.store("lawerp", null).write(st);
      finishMfa("backup");
    }
  }

  function startMfa(backup) {
    const st = workspaceState();
    if (!st) { enter(); return; }
    mfaMode = backup ? "backup" : "app";
    const email = (mail && mail.value.trim()) || "";
    card.className = "auth-card auth-mfa";
    document.title = p.name + " · Two-step verification · Bora";
    card.innerHTML =
      '<button type="button" class="auth-back" id="mfaBack">' + icon("arrow-left", 14) + " Back to sign in</button>" +
      '<div class="eyebrow">' + p.chip + " · Two-step verification</div>" +
      '<h1 class="serif">One more check.</h1>' +
      '<p class="auth-sub" id="mfaSub"></p>' +
      '<form id="mfaForm" novalidate>' +
        '<div class="field">' +
          '<label class="label" for="mfaCode" id="mfaLabel">Authenticator code</label>' +
          '<div class="input-wrap" id="mfaCodeWrap">' + icon("smartphone", 15) +
            '<input class="input has-ic auth-code" id="mfaCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" spellcheck="false" aria-describedby="mfaCodeErr">' +
          "</div>" +
          '<div class="field-err" id="mfaCodeErr"></div>' +
        "</div>" +
        '<button class="btn btn-solid btn-block btn-lg auth-submit" type="submit" id="mfaSubmit"><span id="mfaSubmitLabel">Verify &amp; enter workspace</span>' + icon("arrow-right", 15) + "</button>" +
      "</form>" +
      '<div class="auth-mfa-row"><button type="button" class="link-quiet" id="mfaSwitch"></button><span class="auth-mfa-firm">' + ZS.esc((st.firm && st.firm.name) || p.name) + "</span></div>" +
      '<div class="auth-mfa-demo" id="mfaDemo"></div>' +
      '<p class="auth-fine">This is an interactive demo. The second factor is checked in your browser with RFC 6238 TOTP — the same algorithm used by authenticator apps.</p>';

    const sub = $("#mfaSub"), lbl = $("#mfaLabel"), demo = $("#mfaDemo");
    const input = $("#mfaCode"), sw = $("#mfaSwitch"), back = $("#mfaBack"), form = $("#mfaForm");

    function clearMfaErr() {
      const w = $("#mfaCodeWrap"), e = $("#mfaCodeErr");
      if (w) w.classList.remove("bad");
      if (e) e.classList.remove("show");
    }
    function tick() {
      if (mfaMode !== "app") return;
      const cur = workspaceState();
      const peek = $("#mfaPeek"), left = $("#mfaLeft");
      if (!cur || !peek) return;
      const t = ZS.totp(cur.security.twofa.secret, Date.now());
      peek.textContent = t.code.slice(0, 3) + " " + t.code.slice(3);
      if (left) left.textContent = String(t.remaining);
    }
    function paint() {
      const backupOn = mfaMode === "backup";
      sub.innerHTML = (backupOn ? "Enter one of the single-use backup codes you saved when two-factor authentication was turned on for " : "Enter the 6-digit code from the authenticator app linked to ") +
        "<b>" + ZS.esc(email || "your workspace") + "</b>.";
      lbl.textContent = backupOn ? "Backup code" : "Authenticator code";
      input.placeholder = backupOn ? "XXXX-XXXX" : "000000";
      input.maxLength = backupOn ? 9 : 6;
      input.inputMode = backupOn ? "text" : "numeric";
      input.autocomplete = backupOn ? "off" : "one-time-code";
      input.value = "";
      clearMfaErr();
      sw.textContent = backupOn ? "Use an authenticator code instead" : "Use a backup code instead";
      demo.innerHTML = backupOn
        ? "<span>" + icon("info", 12) + " Backup codes are shown once at setup and stored hashed here. In this demo, if your codes are lost, sign in with an authenticator code and regenerate them from Settings → Two-factor authentication.</span>"
        : '<span class="auth-mfa-demo-k">Demo helper</span> Current code <b class="mono" id="mfaPeek"></b> · refreshes in <span id="mfaLeft"></span>s ' +
          '<button type="button" class="link-quiet" id="mfaUse">Fill code</button>' +
          '<span class="auth-mfa-demo-note">Shown because this is a local demo — with an authenticator app you would read the code on your phone.</span>';
      const use = $("#mfaUse");
      if (use) use.addEventListener("click", () => {
        const cur = workspaceState();
        if (!cur) return;
        input.value = ZS.totp(cur.security.twofa.secret, Date.now()).code;
        clearMfaErr();
        input.focus();
      });
      tick();
    }

    input.addEventListener("input", () => {
      clearMfaErr();
      if (mfaMode === "backup") {
        const raw = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
        input.value = raw.length > 4 ? raw.slice(0, 4) + "-" + raw.slice(4) : raw;
      } else {
        input.value = input.value.replace(/\D/g, "").slice(0, 6);
      }
    });
    sw.addEventListener("click", () => { mfaMode = mfaMode === "backup" ? "app" : "backup"; paint(); input.focus(); });
    back.addEventListener("click", () => { stopMfaTimer(); location.reload(); });
    form.addEventListener("submit", e => { e.preventDefault(); submitMfa(); });

    paint();
    stopMfaTimer();
    if (mfaMode === "app") mfaTimer = setInterval(tick, 1000);
    input.focus();
  }

  $("#authForm").addEventListener("submit", e => {
    e.preventDefault();
    if (!validate()) return;
    if (twoFaOn) { startMfa(false); return; }
    enter();
  });

  [name, mail, phone, org, pass, first, middle, last, firmName, emp, domain, confirmPw].forEach(input => {
    if (!input) return;
    input.addEventListener("input", () => clearErr(input));
  });

  $("#switchBtn").addEventListener("click", () => {
    location.href = key + (isSignup ? "-login.html" : "-signup.html");
  });

  const forgotBtn = $("#forgotBtn");
  if (forgotBtn) {
    forgotBtn.addEventListener("click", () => {
      const to = mail.value.trim() || "your email";
      toast("Reset link sent", "Check " + to + " for a single-use reset link.", "info");
    });
  }

  const passkeyBtn = $("#passkeyBtn");
  if (passkeyBtn) {
    passkeyBtn.addEventListener("click", () => {
      toast("Passkey accepted", "Signing in to " + p.name + " (demo).", "success");
      if (twoFaOn) { startMfa(false); return; }
      enter();
    });
  }
})();
