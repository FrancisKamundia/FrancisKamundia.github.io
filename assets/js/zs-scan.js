/* Bora — QR scanning: camera, manual entry, demo codes, native bridge.
   The scanner only returns the raw decoded string; routing happens in the page. */
(function () {
  "use strict";
  window.ZS = window.ZS || {};
  const esc = ZS.esc;
  const icon = (n, s) => (ZS.icon ? ZS.icon(n, s) : "");

  const DEMOS = [
    { label: "Send · Zawadi Achieng", sub: "KES 1,500 to M-Pesa", code: "bora://send?phone=%2B254712884102&amount=1500&note=Gala%20ticket" },
    { label: "Bill · Kenya Power", sub: "Paybill 888880 · account 44710022", code: "bora://bill?paybill=888880&account=44710022&amount=2450" },
    { label: "Paylink · Harvest Gala", sub: "Opens the hosted checkout", code: "https://bora.demo/pay.html?link=harvest-gala" },
    { label: "Rewards pass · AW-2041", sub: "Kijani Mall loyalty pass", code: "bora://rewards/AW-2041" }
  ];

  let sess = null;
  let pending = null;

  /* ---------------- parsing ---------------- */

  function toAmount(v) {
    const n = Number(String(v == null ? "" : v).replace(/[^\d.]/g, ""));
    return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
  }

  function parseScan(raw) {
    const text = String(raw == null ? "" : raw).trim();
    if (!text) return { kind: "empty", raw: text };
    const looksUrl = /^[a-z][a-z0-9+.-]*:/i.test(text) || /^\.{0,2}\//.test(text) || /^[\w-]+(\.[\w-]+)+([/?#]|$)/i.test(text);
    if (!looksUrl) return { kind: "text", text: text, raw: text };

    let u;
    try { u = new URL(text, location.href); } catch (e) { return { kind: "text", text: text, raw: text }; }
    const scheme = u.protocol.replace(":", "").toLowerCase();
    const action = (u.hostname || "").toLowerCase();
    const q = u.searchParams;

    if (scheme === "bora") {
      if (action === "send" || action === "request") {
        return {
          kind: action,
          phone: String(q.get("phone") || q.get("to") || "").trim(),
          name: String(q.get("name") || "").trim(),
          amount: toAmount(q.get("amount")),
          note: String(q.get("note") || "").trim(),
          raw: text
        };
      }
      if (action === "bill") {
        return {
          kind: "bill",
          paybill: String(q.get("paybill") || q.get("till") || "").trim(),
          account: String(q.get("account") || q.get("acct") || "").trim(),
          amount: toAmount(q.get("amount")),
          raw: text
        };
      }
      if (action === "pay") {
        return { kind: "pay", link: String(q.get("link") || q.get("paylink") || "").trim(), raw: text };
      }
      if (action === "rewards" || action === "reward") {
        return { kind: "rewards", id: (u.pathname || "").replace(/^\/+/, "") || String(q.get("id") || ""), raw: text };
      }
      if (action === "wallet" || action === "profile") return { kind: "wallet", raw: text };
      return { kind: "bora", action: action, raw: text };
    }

    if (scheme === "http" || scheme === "https") {
      const path = (u.pathname || "").toLowerCase();
      if (path.slice(path.lastIndexOf("/") + 1) === "pay.html") {
        const link = u.searchParams.get("link") || u.searchParams.get("paylink") || "";
        if (link) return { kind: "pay", link: link, raw: text };
      }
      return { kind: "url", url: u.href, raw: text };
    }
    return { kind: "text", text: text, raw: text };
  }

  /* ---------------- native bridge ---------------- */

  function nativeKind() {
    if (window.ZsNative && typeof window.ZsNative.scan === "function") return "android";
    const w = window.webkit;
    if (w && w.messageHandlers && w.messageHandlers.zsScan) return "ios";
    return null;
  }

  function onNativeScan(value, reason) {
    const cb = pending;
    pending = null;
    if (sess) dismiss();
    const text = value == null ? "" : String(value).trim();
    if (text) {
      if (cb) cb.onResult(text);
      return true;
    }
    if (cb && (reason === "unavailable" || reason === "failed")) {
      openSession(cb);
      return false;
    }
    if (cb) cb.onCancel(reason || "cancelled");
    return false;
  }

  /* ---------------- overlay ---------------- */

  function shell(title) {
    return '<div class="scan-head">' +
        '<button class="scan-x" data-scan="close" aria-label="Close scanner">' + icon("x", 15) + "</button>" +
        '<div class="scan-head-txt"><b>' + esc(title) + '</b><span>Point the camera at a QR code</span></div>' +
        '<span class="scan-badge">Demo</span>' +
      "</div>" +
      '<div class="scan-stage">' +
        '<video class="scan-video" playsinline muted autoplay></video>' +
        '<div class="scan-aim" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
        '<span class="scan-line" aria-hidden="true"></span>' +
        '<p class="scan-note" data-scan="note">Starting the camera…</p>' +
      "</div>" +
      '<div class="scan-demos">' + DEMOS.map(d =>
        '<button class="scan-demo" data-scan="demo" data-code="' + esc(d.code) + '">' +
          "<b>" + esc(d.label) + "</b><span>" + esc(d.sub) + "</span></button>"
      ).join("") + "</div>" +
      '<form class="scan-manual" data-scan="form">' +
        '<label for="zsScanInput">Or type a code</label>' +
        '<div class="scan-input">' +
          '<input id="zsScanInput" placeholder="bora://send?phone=…" autocomplete="off" spellcheck="false">' +
          '<button type="submit">Open</button>' +
        "</div>" +
      "</form>" +
      '<div class="scan-foot">' +
        '<button class="scan-link" data-scan="demos">Use a demo code</button>' +
        '<button class="scan-link" data-scan="manual">Type it instead</button>' +
      "</div>" +
      '<p class="scan-tip">' + icon("shield", 11) + " Frames stay on this device · demo only</p>";
  }

  function root() {
    const screen = document.getElementById("screen");
    let el = document.getElementById("zsScan");
    if (el) return el;
    el = document.createElement("div");
    el.id = "zsScan";
    el.className = "scan-layer" + (screen ? "" : " scan-fixed");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    (screen || document.body).appendChild(el);
    return el;
  }

  function setNote(text, warn) {
    if (!sess || !sess.note) return;
    sess.note.textContent = text;
    sess.note.classList.toggle("warn", !!warn);
  }

  function stopStream() {
    if (!sess || !sess.stream) return;
    sess.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
    sess.stream = null;
  }

  async function startCamera() {
    const s = sess;
    if (!s) return;
    s.video = s.host.querySelector(".scan-video");

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      s.host.classList.add("scan-nocam");
      setNote("This browser can't open the camera here. Type the code, or pick a demo code.", true);
      return;
    }
    if (!window.isSecureContext) {
      s.host.classList.add("scan-nocam");
      setNote("The camera needs https or localhost. Type the code, or pick a demo code.", true);
      return;
    }

    try {
      s.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
    } catch (e) {
      if (sess !== s) return;
      s.host.classList.add("scan-nocam");
      setNote(e && e.name === "NotAllowedError"
        ? "Camera access was blocked. Allow it for this site, or type the code."
        : "No camera answered. Type the code, or pick a demo code.", true);
      return;
    }
    if (sess !== s) { stopStream(); return; }

    s.video.srcObject = s.stream;
    try { await s.video.play(); } catch (e) {}

    if (!("BarcodeDetector" in window)) {
      s.host.classList.add("scan-nocam");
      setNote("This browser can't decode QR codes from the camera. Type the code instead.", true);
      return;
    }

    let formats = [];
    try { formats = await BarcodeDetector.getSupportedFormats(); } catch (e) { formats = []; }
    if (sess !== s) return;
    if (formats.length && formats.indexOf("qr_code") < 0) {
      s.host.classList.add("scan-nocam");
      setNote("QR decoding isn't available in this browser. Type the code instead.", true);
      return;
    }

    try {
      s.detector = new BarcodeDetector({ formats: ["qr_code"] });
    } catch (e) {
      s.host.classList.add("scan-nocam");
      setNote("This browser can't decode QR codes. Type the code instead.", true);
      return;
    }

    s.host.classList.add("scan-live");
    s.host.classList.remove("scan-nocam");
    setNote("Looking for a code…");
    tick(s);
  }

  function tick(s) {
    if (!s.active || !s.video || !s.detector) return;
    const again = ms => { s.timer = setTimeout(() => tick(s), ms); };
    const video = s.video;
    if (video.readyState < 2 || !video.videoWidth) return again(220);
    s.detector.detect(video).then(codes => {
      if (!s.active || sess !== s) return;
      if (codes && codes.length) { finish(codes[0].rawValue); return; }
      again(150);
    }).catch(() => { if (s.active) again(400); });
  }

  function finish(text) {
    if (!sess) return;
    const cb = sess.cb;
    dismiss();
    if (cb && text) cb.onResult(String(text));
  }

  function dismiss() {
    if (!sess) return;
    const s = sess;
    sess = null;
    s.active = false;
    if (s.timer) clearTimeout(s.timer);
    if (s.stream) s.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
    const v = s.host.querySelector("video");
    if (v) { try { v.pause(); } catch (e) {} try { v.srcObject = null; } catch (e) {} }
    s.host.classList.remove("open", "scan-live", "scan-nocam");
    s.host.innerHTML = "";
    s.host.removeEventListener("click", onClick);
    s.host.removeEventListener("submit", onSubmit);
    document.removeEventListener("keydown", onKey, true);
  }

  function cancel() {
    const cb = sess && sess.cb;
    dismiss();
    if (cb) cb.onCancel("closed");
  }

  function onClick(e) {
    if (!sess) return;
    const hit = e.target.closest("[data-scan]");
    if (!hit) return;
    const act = hit.dataset.scan;

    if (act === "close") { cancel(); return; }

    if (act === "demos") {
      const box = sess.host.querySelector(".scan-demos");
      if (!box) return;
      const on = box.classList.toggle("on");
      hit.textContent = on ? "Hide demo codes" : "Use a demo code";
      return;
    }

    if (act === "manual") {
      const form = sess.host.querySelector(".scan-manual");
      if (!form) return;
      form.classList.add("on");
      stopStream();
      sess.video = null;
      sess.host.classList.remove("scan-live");
      setNote("Type or paste the code below.");
      const input = form.querySelector("input");
      if (input) input.focus();
      return;
    }

    if (act === "demo" && hit.dataset.code) { finish(hit.dataset.code); }
  }

  function onSubmit(e) {
    if (!sess) return;
    e.preventDefault();
    const input = sess.host.querySelector("#zsScanInput");
    const text = input ? input.value.trim() : "";
    if (!text) {
      setNote("Type a code first, or pick a demo code.", true);
      if (input) input.focus();
      return;
    }
    finish(text);
  }

  function onKey(e) {
    if (e.key === "Escape" && sess) {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
  }

  /* ---------------- public API ---------------- */

  function openSession(cb) {
    if (sess) dismiss();
    const host = root();
    host.innerHTML = shell(cb.title);
    host.classList.add("open");
    host.setAttribute("aria-hidden", "false");
    sess = {
      host: host, cb: cb, active: true, timer: 0, stream: null,
      detector: null, video: null, note: host.querySelector('[data-scan="note"]')
    };
    host.addEventListener("click", onClick);
    host.addEventListener("submit", onSubmit);
    document.addEventListener("keydown", onKey, true);
    const x = host.querySelector('[data-scan="close"]');
    if (x) x.focus({ preventScroll: true });
    startCamera();
  }

  function scanQR(opts) {
    opts = opts || {};
    const cb = {
      onResult: typeof opts.onResult === "function" ? opts.onResult : function () {},
      onCancel: typeof opts.onCancel === "function" ? opts.onCancel : function () {},
      title: opts.title || "Scan to pay"
    };

    const kind = nativeKind();
    if (kind) {
      pending = cb;
      try {
        if (kind === "android") window.ZsNative.scan(cb.title);
        else window.webkit.messageHandlers.zsScan.postMessage({ title: cb.title });
        return "native";
      } catch (e) {
        pending = null;
      }
    }

    openSession(cb);
    return "camera";
  }

  ZS.scanQR = scanQR;
  ZS.parseScan = parseScan;
  ZS.onNativeScan = onNativeScan;
  ZS.scanNativeKind = nativeKind;
  ZS.scanDemoCodes = DEMOS.map(d => ({ label: d.label, code: d.code }));
})();
