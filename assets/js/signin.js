(function () {
  "use strict";

  const ZS = window.ZS;
  const { $, icon, toast } = ZS;
  const Api = window.ZSApi;

  const mail = $("#authEmail");
  const pass = $("#authPassword");
  const org = $("#authOrg");
  const name = $("#authName");
  const mailWrap = $("#emailWrap");
  const passWrap = $("#pwWrap");
  const submit = $("#authSubmit");
  const submitLabel = $("#authSubmitLabel");

  let mode = "login";
  let live = false;

  $("#peekBtn").addEventListener("click", () => {
    const showing = pass.type === "text";
    pass.type = showing ? "password" : "text";
    $("#peekBtn").innerHTML = icon(showing ? "eye" : "eye-off", 15);
    $("#peekBtn").setAttribute("aria-label", showing ? "Show password" : "Hide password");
  });

  function isMail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value); }

  function showError(input, message) {
    const wrap = input.closest(".input-wrap");
    const err = input === mail ? $("#emailErr") : $("#pwErr");
    if (wrap) wrap.classList.add("bad");
    err.textContent = message;
    err.classList.add("show");
  }

  function clearErrors() {
    mailWrap.classList.remove("bad");
    passWrap.classList.remove("bad");
    $("#emailErr").classList.remove("show");
    $("#pwErr").classList.remove("show");
  }

  function check() {
    let ok = true;
    if (!isMail(mail.value.trim())) {
      showError(mail, "That email doesn't look right.");
      ok = false;
    }
    const min = mode === "signup" ? 10 : 4;
    if (pass.value.length < min) {
      showError(pass, mode === "signup" ? "Use at least 10 characters." : "Use at least four characters.");
      ok = false;
    } else if (mode === "signup" && !(/[A-Za-z]/.test(pass.value) && /\d/.test(pass.value))) {
      showError(pass, "Mix at least one letter and one number.");
      ok = false;
    }
    if (mode === "signup" && !org.value.trim()) {
      toast("Organisation needed", "Tell us which organisation this ledger belongs to.", "warn");
      ok = false;
    }
    if (mode === "signup" && !name.value.trim()) {
      toast("Name needed", "Add the name that should appear on the ledger.", "warn");
      ok = false;
    }
    return ok;
  }

  function setMode(next) {
    mode = next;
    const signing = mode === "signup";
    $("#orgField").hidden = !signing;
    $("#nameField").hidden = !signing;
    $("#authTitle").textContent = signing ? "Create your workspace." : "Welcome back.";
    $("#authSub").textContent = signing
      ? "One account for collections, reconciliation and payouts."
      : (live
        ? "Sign in to the Bora ledger. Sessions are stored server-side."
        : "Sign in to the Kijani Cooperative ledger. The demo is pre-filled — one click gets you in.");
    $("#authSubmitLabel").textContent = signing ? "Create account" : "Enter the console";
    $("#switchText").textContent = signing ? "Already have an account?" : "New to Bora?";
    $("#modeBtn").textContent = signing ? "Sign in" : "Create an account";
    $("#forgotBtn").hidden = signing;
    pass.setAttribute("autocomplete", signing ? "new-password" : "current-password");
    clearErrors();
  }

  $("#modeBtn").addEventListener("click", () => setMode(mode === "signup" ? "login" : "signup"));

  function setLoading(on, label) {
    submit.disabled = on;
    submit.classList.toggle("loading", on);
    if (label) submitLabel.textContent = label;
  }

  function enter(where) {
    if (ZS.saveProfile) {
      const p = ZS.profile() || {};
      ZS.saveProfile({
        name: (name && name.value.trim()) || p.name || "Amina Wanjiru",
        email: mail.value.trim() || p.email || "",
        org: (org && org.value.trim()) || p.org || "Kijani Cooperative",
        product: "borapay",
        signedInAt: new Date().toISOString()
      });
    }
    setLoading(true, "Opening the ledger");
    setTimeout(() => { location.href = where || "console.html#overview"; }, 780);
  }

  function apiError(res) {
    if (res.status === 401) {
      toast("Sign-in failed", "No account on this ledger matches those details. Create one below?", "warn");
      return;
    }
    const detail = res.data && res.data.detail;
    toast("Sign-in failed", typeof detail === "string" ? detail : "The API rejected the request.", "warn");
  }

  async function submitForm() {
    if (!check()) return;

    if (!live) {
      enter();
      return;
    }

    setLoading(true, "Talking to the ledger");
    const res = mode === "signup"
      ? await Api.signup({
          orgName: org.value.trim(),
          fullName: name.value.trim(),
          email: mail.value.trim(),
          password: pass.value
        })
      : await Api.login({ email: mail.value.trim(), password: pass.value });
    setLoading(false, mode === "signup" ? "Create account" : "Enter the console");

    if (res.ok) {
      const person = (res.data && res.data.user && res.data.user.fullName) || name.value.trim();
      toast(mode === "signup" ? "Workspace ready" : "Signed in",
        mode === "signup" ? "Saved to the database as " + person + "." : "Welcome back, " + person + ".",
        "success");
      setTimeout(() => { location.href = "console.html#overview"; }, 520);
      return;
    }
    if (res.offline) {
      live = false;
      Api.status.online = false;
      enter();
      return;
    }
    apiError(res);
  }

  $("#authForm").addEventListener("submit", event => {
    event.preventDefault();
    submitForm();
  });

  $("#passkeyBtn").addEventListener("click", () => {
    if (live) {
      toast("Passkeys not enrolled", "This build verifies passwords only. A passkey needs a registered authenticator.", "info");
      return;
    }
    toast("Passkey accepted", "Signing in as Amina Wanjiru · Finance Steward", "success");
    enter();
  });

  $("#forgotBtn").addEventListener("click", () => {
    if (live) {
      toast("Reset not configured", "Password resets need an email provider (SES) and a reset route. Not enabled in this build.", "info");
      return;
    }
    const to = mail.value.trim() || "your work email";
    toast("Reset link sent", "Check " + to + " for a single-use reset link.", "info");
  });

  [mail, pass].forEach(input => input.addEventListener("input", () => {
    input.closest(".input-wrap").classList.remove("bad");
    (input === mail ? $("#emailErr") : $("#pwErr")).classList.remove("show");
  }));

  Api.probe().then(online => {
    live = online;
    const chip = $("#authMode");
    chip.hidden = false;
    chip.classList.toggle("live", online);
    if (online) {
      chip.textContent = "Live database connected · " + Api.base.replace(/^https?:\/\//, "") +
        " · payments are recorded in PostgreSQL";
      $("#authFine").textContent =
        "Connected build: passwords are hashed and sessions are stored in PostgreSQL. Payments stay simulated until live rail credentials are installed.";
      $("#authSub").textContent = "Sign in to the Bora ledger. Sessions are stored server-side.";
      mail.value = "";
      pass.value = "";
    } else {
      chip.textContent = "Demo mode — no database reachable, nothing is saved";
    }
  });
})();
