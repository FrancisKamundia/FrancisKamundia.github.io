/* Bora API client.
   Demo-safe by design: every call resolves, and when the API is unreachable
   the pages keep working exactly as the static demo (localStorage, no
   network). Configure the base with <meta name="zs-api" content="..."> or
   window.ZS_API_BASE; empty means same-origin (production behind CloudFront). */
(function () {
  "use strict";

  const meta = document.querySelector('meta[name="zs-api"]');
  const explicit = String(window.ZS_API_BASE || (meta && meta.content) || "").replace(/\/+$/, "");
  const base = explicit || (location.port === "8000" ? "http://localhost:8001" : "");
  const health = { checked: false, online: false, target: base || location.origin };

  const RAIL_IDS = {
    mpesa: "mpesa", safaricom: "mpesa", "m-pesa": "mpesa", "safaricom m-pesa": "mpesa",
    airtel: "airtel", "airtel money": "airtel",
    card: "card", "visa / mastercard": "card", visa: "card", mastercard: "card",
    bank: "bank", pesalink: "bank", "bank transfer": "bank",
    paypal: "paypal", pesapal: "pesapal", crypto: "crypto"
  };

  function cookie(name) {
    return document.cookie.split("; ").reduce((hit, part) => {
      const at = part.indexOf("=");
      if (hit || at < 0) return hit;
      return decodeURIComponent(part.slice(0, at)) === name
        ? decodeURIComponent(part.slice(at + 1)) : "";
    }, "");
  }

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "k-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  async function request(method, path, body, timeout) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const csrf = cookie("zs_csrf");
    if (csrf && method !== "GET") headers["X-CSRF-Token"] = csrf;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeout || 6000);
    try {
      const res = await fetch(base + path, {
        method,
        headers,
        credentials: "include",
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: ctl.signal
      });
      const text = await res.text();
      let data = {};
      try { data = text ? JSON.parse(text) : {}; } catch (err) { data = { detail: text }; }
      return { ok: res.ok, status: res.status, data };
    } catch (err) {
      return { ok: false, status: 0, offline: true, data: { detail: "API unreachable" } };
    } finally {
      clearTimeout(timer);
    }
  }

  async function probe(force) {
    if (health.checked && !force) return health.online;
    const res = await request("GET", "/api/health", undefined, 1800);
    health.online = !!(res.ok && res.data && res.data.ok);
    health.checked = true;
    if (res.data && res.data.db && res.data.db.target) health.target = res.data.db.target;
    document.documentElement.setAttribute("data-api", health.online ? "online" : "demo");
    return health.online;
  }

  function railId(method) {
    return RAIL_IDS[String(method || "").trim().toLowerCase()] || "card";
  }

  async function record(payment) {
    if (!(await probe())) return { ok: false, offline: true, status: 0 };
    const res = await request("POST", "/api/payments", {
      amountMinor: Math.round(payment.amountMinor),
      rail: railId(payment.rail),
      direction: payment.direction === "in" ? "in" : "out",
      description: String(payment.description || "").slice(0, 200),
      payerPhone: String(payment.payerPhone || "").slice(0, 32),
      idempotencyKey: payment.idempotencyKey || uid()
    });
    if (!res.ok) console.warn("[Bora] payment not saved:", res.status, res.data);
    return res;
  }

  window.ZSApi = {
    base,
    status: health,
    probe,
    uid,
    railId,
    signup: body => request("POST", "/api/auth/signup", body),
    login: body => request("POST", "/api/auth/login", body),
    logout: () => request("POST", "/api/auth/logout", {}),
    me: () => request("GET", "/api/auth/me"),
    record,
    collections: () => request("GET", "/api/collections"),
    balance: () => request("GET", "/api/ledger/balance")
  };

  probe();
})();
