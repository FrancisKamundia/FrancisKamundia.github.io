/* Bora — core runtime: DOM, money, charts, overlays, storage. */
(function () {
  "use strict";
  window.ZS = window.ZS || {};

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const fmt = (n, d) => Number(n).toLocaleString("en-KE", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });

  function money(n, opts) {
    opts = opts || {};
    const cur = opts.currency || "KES";
    const v = Number(n) || 0;
    if (opts.compact && Math.abs(v) >= 1e6) return cur + " " + (v / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M";
    if (opts.compact && Math.abs(v) >= 1e3) return cur + " " + (v / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return cur + " " + fmt(v, opts.dec === undefined ? 0 : opts.dec);
  }

  function num(n, d) { return fmt(n, d); }

  function relTime(min) {
    if (min < 1) return "Just now";
    if (min < 60) return min + " min ago";
    if (min < 1440) return Math.floor(min / 60) + " hr" + (min >= 120 ? "s" : "") + " ago";
    const d = Math.floor(min / 1440);
    return d + " day" + (d > 1 ? "s" : "") + " ago";
  }

  function dateTime(d) {
    d = d instanceof Date ? d : new Date(d);
    return d.toLocaleString("en-KE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function dateShort(d) {
    d = d instanceof Date ? d : new Date(d);
    return d.toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" });
  }

  function initials(name) {
    return (name || "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function avatar(name, cls) {
    return '<span class="avatar ' + (cls || "") + '">' + esc(initials(name)) + "</span>";
  }

  /* ---------- toasts ---------- */
  function toast(title, desc, type) {
    let wrap = $(".toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "toast-wrap";
      wrap.setAttribute("role", "status");
      document.body.appendChild(wrap);
    }
    const el = document.createElement("div");
    el.className = "toast " + (type || "");
    const ic = { success: "check", info: "info", warn: "alert", error: "x-circle" }[type] || "check";
    el.innerHTML = '<span class="toast-ico">' + ZS.icon(ic, 15) + "</span><div><div class=\"toast-title\">" + esc(title) + "</div>" +
      (desc ? '<div class="toast-desc">' + esc(desc) + "</div>" : "") + "</div>";
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 3800);
  }

  /* ---------- overlays ---------- */
  function ensureScrim() {
    let scrim = $(".scrim");
    if (!scrim) {
      scrim = document.createElement("div");
      scrim.className = "scrim";
      document.body.appendChild(scrim);
      scrim.addEventListener("click", closeAll);
    }
    return scrim;
  }
  function open(sel) {
    const el = typeof sel === "string" ? $(sel) : sel;
    if (!el) return;
    ensureScrim().classList.add("open");
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function hide(el) {
    if (el.contains(document.activeElement)) document.activeElement.blur();
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }
  function close(sel) {
    const el = typeof sel === "string" ? $(sel) : sel;
    if (el) hide(el);
    if (!$(".drawer.open, .modal.open")) {
      const s = $(".scrim");
      if (s) s.classList.remove("open");
      document.body.style.overflow = "";
    }
  }
  function closeAll() {
    $$(".drawer.open, .modal.open").forEach(hide);
    const s = $(".scrim");
    if (s) s.classList.remove("open");
    document.body.style.overflow = "";
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeAll(); });

  /* ---------- clipboard ---------- */
  function copy(text, msg) {
    const done = () => toast(msg || "Copied", String(text).slice(0, 64), "info");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
    function fallback() {
      const t = document.createElement("textarea");
      t.value = text;
      t.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(t);
      t.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      t.remove();
    }
  }

  /* ---------- reveal ---------- */
  function reveal() {
    const els = $$(".reveal");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { threshold: 0.1, rootMargin: "0px 0px -30px" });
    els.forEach(e => io.observe(e));
  }

  function countUp(el, target, opts) {
    opts = opts || {};
    const dur = opts.duration || 1000, dec = opts.dec || 0;
    const pre = opts.prefix || "", suf = opts.suffix || "";
    const t0 = performance.now();
    (function tick(t) {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + fmt(target * eased, dec) + suf;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- charts ---------- */
  function smooth(pts) {
    if (pts.length < 2) return "";
    let d = "M" + pts[0][0] + "," + pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + "," + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) +
        " " + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + "," + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) +
        " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    return d;
  }

  function areaChart(container, cfg) {
    if (typeof container === "string") container = $(container);
    if (!container) return;
    const data = cfg.data, labels = cfg.labels || [];
    const W = 720, H = cfg.height || 220, padL = 40, padR = 10, padT = 12, padB = 26;
    const min = cfg.min !== undefined ? cfg.min : Math.min.apply(null, data) * 0.88;
    const max = cfg.max !== undefined ? cfg.max : Math.max.apply(null, data) * 1.05;
    const x = i => padL + (i * (W - padL - padR)) / (data.length - 1);
    const y = v => padT + (1 - (v - min) / (max - min || 1)) * (H - padT - padB);
    const pts = data.map((v, i) => [x(i), y(v)]);
    const line = smooth(pts);
    const area = line + " L" + x(data.length - 1) + "," + (H - padB) + " L" + padL + "," + (H - padB) + " Z";
    const gid = "zg" + Math.random().toString(36).slice(2, 8);
    const color = cfg.color || "#34d399";
    const ticks = cfg.yTicks || 4;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const v = min + ((max - min) / ticks) * i, yy = y(v);
      grid += '<line x1="' + padL + '" y1="' + yy + '" x2="' + (W - padR) + '" y2="' + yy + '" stroke="rgba(163,230,197,.08)" stroke-dasharray="2 5"/>';
      grid += '<text x="' + (padL - 8) + '" y="' + (yy + 3) + '" text-anchor="end" font-size="9" font-family="SFMono-Regular,monospace" fill="#5d7f70">' + (cfg.yFmt ? cfg.yFmt(v) : Math.round(v)) + "</text>";
    }
    let xl = "";
    labels.forEach((l, i) => {
      if (labels.length > 8 && i % Math.ceil(labels.length / 7) !== 0 && i !== labels.length - 1) return;
      xl += '<text x="' + x(i) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="9" font-family="SFMono-Regular,monospace" fill="#5d7f70">' + esc(l) + "</text>";
    });
    container.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" style="width:100%;height:' + (cfg.height || 220) + 'px;overflow:visible">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
      grid + '<path d="' + area + '" fill="url(#' + gid + ')"/>' +
      '<path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round"/>' + xl +
      '<circle cx="' + pts[pts.length - 1][0] + '" cy="' + pts[pts.length - 1][1] + '" r="3.5" fill="' + color + '" stroke="#04140f" stroke-width="2"/>' +
      '<line class="hover-line" x1="0" y1="' + padT + '" x2="0" y2="' + (H - padB) + '" stroke="rgba(163,230,197,.35)" stroke-dasharray="3 3" opacity="0"/>' +
      '<circle class="hover-dot" r="4.5" fill="#04140f" stroke="' + color + '" stroke-width="2" opacity="0"/></svg><div class="chart-tip"></div>';

    container.style.position = "relative";
    const svg = container.querySelector("svg"), tip = container.querySelector(".chart-tip");
    const hl = svg.querySelector(".hover-line"), hd = svg.querySelector(".hover-dot");
    svg.addEventListener("pointermove", e => {
      const r = svg.getBoundingClientRect();
      const rel = ((e.clientX - r.left) / r.width) * W;
      let idx = Math.round(((rel - padL) / (W - padL - padR)) * (data.length - 1));
      idx = Math.max(0, Math.min(data.length - 1, idx));
      const px = pts[idx][0], py = pts[idx][1];
      hl.setAttribute("x1", px); hl.setAttribute("x2", px); hl.setAttribute("opacity", 1);
      hd.setAttribute("cx", px); hd.setAttribute("cy", py); hd.setAttribute("opacity", 1);
      const rp = (px / W) * r.width;
      tip.style.opacity = 1;
      tip.style.left = Math.min(r.width - 96, Math.max(0, rp - 48)) + "px";
      tip.style.top = Math.max(0, (py / H) * r.height - 56) + "px";
      tip.innerHTML = '<span class="tip-label">' + esc(cfg.fullLabels ? cfg.fullLabels[idx] : (labels[idx] || "")) +
        '</span><span class="tip-val">' + (cfg.tipFmt ? cfg.tipFmt(data[idx]) : money(data[idx], { compact: true })) + "</span>";
    });
    svg.addEventListener("pointerleave", () => { tip.style.opacity = 0; hl.setAttribute("opacity", 0); hd.setAttribute("opacity", 0); });
  }

  function barChart(container, cfg) {
    if (typeof container === "string") container = $(container);
    if (!container) return;
    const data = cfg.data, labels = cfg.labels || [], H = cfg.height || 160;
    const max = Math.max.apply(null, data) * 1.1;
    container.innerHTML = '<div class="bars" style="height:' + H + 'px">' + data.map((v, i) => {
      const h = Math.max(3, (v / max) * 100);
      const bg = cfg.colors ? cfg.colors[i % cfg.colors.length] :
        (i === data.length - 1 ? "linear-gradient(180deg,#34d399,#0b8a63)" : "linear-gradient(180deg,rgba(52,211,153,.5),rgba(11,138,99,.16))");
      return '<div class="bar-col"><div class="bar-track"><div class="bar" style="--h:' + h + "%;background:" + bg + '"></div></div><span>' + esc(labels[i] || "") + "</span></div>";
    }).join("") + "</div>";
    requestAnimationFrame(() => $$(".bar", container).forEach(b => b.style.transform = "scaleY(1)"));
  }

  function donut(container, cfg) {
    if (typeof container === "string") container = $(container);
    if (!container) return;
    const total = cfg.segments.reduce((a, s) => a + s.value, 0) || 1;
    const r = 50, c = 2 * Math.PI * r;
    let off = 0;
    const arcs = cfg.segments.map(s => {
      const len = (s.value / total) * c;
      const el = '<circle cx="64" cy="64" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="11" stroke-linecap="butt" stroke-dasharray="' + Math.max(0, len - 4) + " " + c + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 64 64)" style="transition:stroke-dasharray 1s var(--ease)"/>';
      off += len;
      return el;
    }).join("");
    container.innerHTML = '<div class="donut-wrap"><div class="donut-figure"><svg viewBox="0 0 128 128" width="128" height="128">' +
      '<circle cx="64" cy="64" r="' + r + '" fill="none" stroke="rgba(163,230,197,.08)" stroke-width="11"/>' + arcs + "</svg>" +
      '<div class="donut-center"><span class="donut-val">' + (cfg.centerValue || "") + '</span><span class="donut-label">' + (cfg.centerLabel || "") + "</span></div></div>" +
      (cfg.legend === false ? "" : '<div class="donut-legend">' + cfg.segments.map(s =>
        '<div class="legend-item"><span class="legend-dot" style="background:' + s.color + '"></span><span class="legend-name">' + esc(s.label) +
        '</span><span class="legend-val">' + (s.display || Math.round((s.value / total) * 100) + "%") + "</span></div>").join("")) + "</div>";
  }

  function ring(pct, size, color) {
    const r = 20, c = 2 * Math.PI * r;
    return '<svg viewBox="0 0 48 48" width="' + (size || 48) + '" height="' + (size || 48) + '">' +
      '<circle cx="24" cy="24" r="' + r + '" fill="none" stroke="rgba(163,230,197,.12)" stroke-width="3.5"/>' +
      '<circle cx="24" cy="24" r="' + r + '" fill="none" stroke="' + (color || "#34d399") + '" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="' + (pct / 100) * c + " " + c + '" transform="rotate(-90 24 24)"/>' +
      '<text x="24" y="27.5" text-anchor="middle" font-size="10" font-weight="600" fill="#f1f7f3">' + Math.round(pct) + "%</text></svg>";
  }

  /* ---------- QR ----------
     Byte-mode encoder, error correction level M, versions 1-10 (up to 213 bytes).
     Everything below is self-contained so pages keep working offline. */
  const QR = (function () {
    const DATA_CW = [0, 16, 28, 44, 64, 86, 108, 124, 154, 182, 216];
    const BLOCKS = [null,
      [10, [[1, 16]]], [16, [[1, 28]]], [26, [[1, 44]]], [18, [[2, 32]]], [24, [[2, 43]]],
      [16, [[4, 27]]], [18, [[4, 31]]], [22, [[2, 38], [2, 39]]], [22, [[3, 36], [2, 37]]],
      [26, [[4, 43], [1, 44]]]
    ];
    const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

    const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
    (function () {
      let v = 1;
      for (let i = 0; i < 255; i++) { EXP[i] = v; LOG[v] = i; v <<= 1; if (v & 0x100) v ^= 0x11d; }
      for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    })();
    function mul(a, b) { return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]; }

    function rsDivisor(degree) {
      const out = new Array(degree).fill(0);
      out[degree - 1] = 1;
      let root = 1;
      for (let i = 0; i < degree; i++) {
        for (let j = 0; j < degree; j++) {
          out[j] = mul(out[j], root);
          if (j + 1 < degree) out[j] ^= out[j + 1];
        }
        root = mul(root, 2);
      }
      return out;
    }

    function rsRemainder(data, divisor) {
      const res = new Array(divisor.length).fill(0);
      for (let d = 0; d < data.length; d++) {
        const factor = data[d] ^ res.shift();
        res.push(0);
        for (let i = 0; i < divisor.length; i++) res[i] ^= mul(divisor[i], factor);
      }
      return res;
    }

    function utf8Bytes(str) {
      if (window.TextEncoder) return Array.from(new TextEncoder().encode(str));
      const out = [];
      const s = unescape(encodeURIComponent(str));
      for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
      return out;
    }

    function pickVersion(len) {
      for (let v = 1; v <= 10; v++) {
        const cc = v <= 9 ? 8 : 16;
        if (len <= Math.floor((DATA_CW[v] * 8 - 4 - cc) / 8)) return v;
      }
      return 0;
    }

    function maskHit(m, x, y) {
      switch (m) {
        case 0: return (x + y) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y) % 3 === 0;
        case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
        case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
        case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
        default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
      }
    }

    function penalty(g, size) {
      let score = 0;
      const at = (x, y) => g[y * size + x];

      function runScore(line) {
        let run = 1;
        for (let i = 1; i <= line.length; i++) {
          if (i < line.length && line[i] === line[i - 1]) run++;
          else { if (run >= 5) score += 3 + (run - 5); run = 1; }
        }
        for (let i = 0; i + 6 < line.length; i++) {
          if (line[i] && !line[i + 1] && line[i + 2] && line[i + 3] && line[i + 4] && !line[i + 5] && line[i + 6]) {
            const before = i >= 4 && !line[i - 1] && !line[i - 2] && !line[i - 3] && !line[i - 4];
            const after = i + 10 < line.length && !line[i + 7] && !line[i + 8] && !line[i + 9] && !line[i + 10];
            if (before || after) score += 40;
          }
        }
      }

      const row = new Uint8Array(size), col = new Uint8Array(size);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) { row[x] = at(x, y); col[x] = at(y, x); }
        runScore(row); runScore(col);
      }
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
        const c = at(x, y);
        if (c === at(x + 1, y) && c === at(x, y + 1) && c === at(x + 1, y + 1)) score += 3;
      }
      let dark = 0;
      for (let i = 0; i < g.length; i++) dark += g[i];
      score += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
      return score;
    }

    function encode(text) {
      const bytes = utf8Bytes(String(text));
      const ver = pickVersion(bytes.length);
      if (!ver) return null;
      const size = ver * 4 + 17;

      const bits = [];
      const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
      push(4, 4);
      push(bytes.length, ver <= 9 ? 8 : 16);
      for (let i = 0; i < bytes.length; i++) push(bytes[i], 8);
      push(0, Math.min(4, DATA_CW[ver] * 8 - bits.length));
      while (bits.length % 8) bits.push(0);

      const dataCw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        dataCw.push(b);
      }
      for (let pad = 0xec; dataCw.length < DATA_CW[ver]; pad ^= 0xec ^ 0x11) dataCw.push(pad);

      const ecLen = BLOCKS[ver][0];
      const divisor = rsDivisor(ecLen);
      const groups = [], ecc = [];
      let at = 0;
      BLOCKS[ver][1].forEach(function (grp) {
        for (let i = 0; i < grp[0]; i++) {
          const dat = dataCw.slice(at, at + grp[1]);
          at += grp[1];
          groups.push(dat);
          ecc.push(rsRemainder(dat, divisor));
        }
      });

      const stream = [];
      const widest = groups.reduce((m, g) => Math.max(m, g.length), 0);
      for (let i = 0; i < widest; i++) groups.forEach(g => { if (i < g.length) stream.push(g[i]); });
      for (let i = 0; i < ecLen; i++) ecc.forEach(e => stream.push(e[i]));

      const mods = new Uint8Array(size * size);
      const fn = new Uint8Array(size * size);
      const setF = (x, y, dark) => { const i = y * size + x; mods[i] = dark ? 1 : 0; fn[i] = 1; };

      for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
      function finder(cx, cy) {
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx, y = cy + dy;
          if (x < 0 || x >= size || y < 0 || y >= size) continue;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          setF(x, y, d !== 2 && d !== 4);
        }
      }
      finder(3, 3); finder(size - 4, 3); finder(3, size - 4);

      const pos = ALIGN[ver];
      for (let ay = 0; ay < pos.length; ay++) for (let ax = 0; ax < pos.length; ax++) {
        const cx = pos[ax], cy = pos[ay];
        if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) continue;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
          setF(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }

      function drawFormat(g, mask) {
        const data = mask; /* ECC level M is format bits 00 */
        let rem = data;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const v = ((data << 10) | rem) ^ 0x5412;
        const set = (x, y, dark) => { const i = y * size + x; g[i] = dark ? 1 : 0; fn[i] = 1; };
        for (let i = 0; i <= 5; i++) set(8, i, (v >>> i) & 1);
        set(8, 7, (v >>> 6) & 1);
        set(8, 8, (v >>> 7) & 1);
        set(7, 8, (v >>> 8) & 1);
        for (let i = 9; i < 15; i++) set(14 - i, 8, (v >>> i) & 1);
        for (let i = 0; i < 8; i++) set(size - 1 - i, 8, (v >>> i) & 1);
        for (let i = 8; i < 15; i++) set(8, size - 15 + i, (v >>> i) & 1);
        set(8, size - 8, 1);
      }

      if (ver >= 7) {
        let rem = ver;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        const v = (ver << 12) | rem;
        for (let i = 0; i < 18; i++) {
          const bit = (v >>> i) & 1;
          const a = size - 11 + (i % 3), b = Math.floor(i / 3);
          setF(a, b, bit);
          setF(b, a, bit);
        }
      }

      drawFormat(mods, 0);

      const base = mods.slice();
      let bi = 0;
      for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++) {
          for (let j = 0; j < 2; j++) {
            const x = right - j;
            const upward = ((right + 1) & 2) === 0;
            const y = upward ? size - 1 - vert : vert;
            if (!fn[y * size + x] && bi < stream.length * 8) {
              base[y * size + x] = (stream[bi >>> 3] >>> (7 - (bi & 7))) & 1;
              bi++;
            }
          }
        }
      }

      let best = null, bestScore = Infinity, bestMask = 0;
      for (let m = 0; m < 8; m++) {
        const g = base.slice();
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
          if (!fn[y * size + x] && maskHit(m, x, y)) g[y * size + x] ^= 1;
        }
        drawFormat(g, m);
        const s = penalty(g, size);
        if (s < bestScore) { bestScore = s; best = g; bestMask = m; }
      }
      return { version: ver, size: size, mask: bestMask, data: best };
    }

    return { encode: encode };
  })();

  function qrMatrix(text) { return QR.encode(text); }

  function qrFallbackSvg(size) {
    const px = size || 120;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="' + px + '" height="' + px + '" role="img" aria-label="QR code unavailable" style="background:#f4ead0;border-radius:4px">' +
      '<path d="M6 11V6h5M21 6h5v5M26 21v5h-5M11 26H6v-5" fill="none" stroke="#04140f" stroke-width="2.2"/>' +
      '<path d="M13 16h6" stroke="#04140f" stroke-width="2.2"/></svg>';
  }

  function qrSvg(text, size) {
    const m = qrMatrix(String(text == null ? "" : text));
    if (!m) return qrFallbackSvg(size);
    const quiet = 4, dim = m.size + quiet * 2;
    let d = "";
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) {
      if (m.data[y * m.size + x]) d += "M" + (x + quiet) + " " + (y + quiet) + "h1v1h-1z";
    }
    const px = size || 120;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + " " + dim + '" width="' + px + '" height="' + px +
      '" shape-rendering="crispEdges" role="img" aria-label="QR code" data-qr="v' + m.version + '-m' + m.mask +
      '" style="background:#f4ead0;border-radius:4px"><path d="' + d + '" fill="#04140f"/></svg>';
  }

  /* ---------- celebration: ledger settle ---------- */
  function celebrate(anchor) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const old = document.querySelector("canvas.zs-celebrate");
    if (old) old.remove();

    let box = null;
    if (anchor) {
      const el = typeof anchor === "string" ? $(anchor) : anchor;
      if (el) box = el.getBoundingClientRect();
    }
    const ox = box ? box.left + box.width / 2 : innerWidth / 2;
    const oy = box ? box.top + Math.min(box.height * 0.34, 200) : innerHeight * 0.38;

    const canvas = document.createElement("canvas");
    canvas.className = "zs-celebrate";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;z-index:470;pointer-events:none";
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d"), dpr = window.devicePixelRatio || 1;
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);

    const tones = ["#34d399", "#a9e34b", "#e9dab6", "#2dd4bf", "#10b981"];
    const rules = Array.from({ length: 15 }, (_, i) => ({
      y: oy + (i - 7) * (13 + Math.random() * 8),
      len: 90 + Math.random() * 210,
      delay: Math.abs(i - 7) * 22 + Math.random() * 140,
      dur: 560 + Math.random() * 220,
      tone: tones[i % tones.length]
    }));

    const DUR = 1350;
    const ease = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
    const t0 = performance.now();

    (function frame(t) {
      const el = t - t0;
      ctx.clearRect(0, 0, innerWidth, innerHeight);

      /* emerald halo that settles quickly */
      const glow = Math.min(1, el / 500);
      if (glow < 1) {
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, 150);
        g.addColorStop(0, "rgba(52, 211, 153, " + 0.2 * (1 - glow) + ")");
        g.addColorStop(1, "rgba(52, 211, 153, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(ox - 150, oy - 150, 300, 300);
      }

      /* three rings finding their level */
      for (let i = 0; i < 3; i++) {
        const k = ease((el - i * 100) / 820);
        if (k <= 0) continue;
        ctx.globalAlpha = Math.max(0, 0.42 - k * 0.42);
        ctx.strokeStyle = i === 1 ? "#a9e34b" : "#34d399";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ox, oy, 16 + (150 + i * 46) * k, 0, Math.PI * 2);
        ctx.stroke();
      }

      /* ruled ledger lines stretching from the centre */
      rules.forEach(r => {
        const k = ease((el - r.delay) / r.dur);
        if (k <= 0) return;
        const L = r.len * k;
        const fade = Math.max(0, 1 - Math.max(0, el - 720) / 560);
        ctx.globalAlpha = Math.min(1, k * 3) * fade * 0.85;
        ctx.strokeStyle = r.tone;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox - L, r.y);
        ctx.lineTo(ox + L, r.y);
        ctx.stroke();
        if (k > 0.6) {
          ctx.globalAlpha *= (k - 0.6) / 0.4;
          ctx.beginPath();
          ctx.moveTo(ox - L, r.y - 3); ctx.lineTo(ox - L, r.y + 3);
          ctx.moveTo(ox + L, r.y - 3); ctx.lineTo(ox + L, r.y + 3);
          ctx.stroke();
        }
      });

      /* the settling mark */
      ctx.globalAlpha = Math.max(0, 0.9 - el / 620);
      ctx.fillStyle = "#a9e34b";
      ctx.beginPath();
      ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
      ctx.fill();

      if (el < DUR) requestAnimationFrame(frame);
      else canvas.remove();
    })(t0);
  }

  /* ---------- utilities ---------- */
  function download(name, content, type) {
    const blob = new Blob([content], { type: type || "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast("Download ready", name, "success");
  }

  /* ---------- TOTP (RFC 6238) for demo two-factor auth ---------- */
  function base32Decode(s) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const clean = String(s || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
    let bits = 0, value = 0;
    const out = [];
    for (let i = 0; i < clean.length; i++) {
      value = ((value << 5) | alphabet.indexOf(clean[i])) & 0xffff;
      bits += 5;
      if (bits >= 8) {
        out.push((value >>> (bits - 8)) & 0xff);
        bits -= 8;
        value &= (1 << bits) - 1;
      }
    }
    return new Uint8Array(out);
  }
  function sha1Bytes(msg) {
    const ml = msg.length;
    const blocks = Math.ceil((ml + 9) / 64);
    const buf = new Uint8Array(blocks * 64);
    buf.set(msg);
    buf[ml] = 0x80;
    const dv = new DataView(buf.buffer);
    const bitLen = ml * 8;
    dv.setUint32(blocks * 64 - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(blocks * 64 - 4, bitLen >>> 0, false);
    let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
    const w = new Uint32Array(80);
    for (let i = 0; i < blocks; i++) {
      const off = i * 64;
      for (let t = 0; t < 16; t++) w[t] = dv.getUint32(off + t * 4, false);
      for (let t = 16; t < 80; t++) { const x = w[t - 3] ^ w[t - 8] ^ w[t - 14] ^ w[t - 16]; w[t] = (x << 1) | (x >>> 31); }
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let t = 0; t < 80; t++) {
        let f, k;
        if (t < 20) { f = (b & c) | (~b & d); k = 0x5A827999; }
        else if (t < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
        else if (t < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
        else { f = b ^ c ^ d; k = 0xCA62C1D6; }
        const temp = ((((a << 5) | (a >>> 27)) >>> 0) + ((f + e + k + w[t]) >>> 0)) >>> 0;
        e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = temp;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    const out = new Uint8Array(20);
    const odv = new DataView(out.buffer);
    odv.setUint32(0, h0, false); odv.setUint32(4, h1, false); odv.setUint32(8, h2, false);
    odv.setUint32(12, h3, false); odv.setUint32(16, h4, false);
    return out;
  }
  function hmacSha1(key, msg) {
    if (key.length > 64) key = sha1Bytes(key);
    const k = new Uint8Array(64); k.set(key);
    const ipad = new Uint8Array(64), opad = new Uint8Array(64);
    for (let n = 0; n < 64; n++) { ipad[n] = k[n] ^ 0x36; opad[n] = k[n] ^ 0x5c; }
    const inner = new Uint8Array(64 + msg.length);
    inner.set(ipad); inner.set(msg, 64);
    const ih = sha1Bytes(inner);
    const outer = new Uint8Array(64 + 20);
    outer.set(opad); outer.set(ih, 64);
    return sha1Bytes(outer);
  }
  function totp(secret, atMs) {
    const now = atMs == null ? Date.now() : Number(atMs);
    const step = Math.floor(now / 30000);
    const key = base32Decode(secret);
    const msg = new Uint8Array(8);
    const dv = new DataView(msg.buffer);
    dv.setUint32(0, Math.floor(step / 0x100000000), false);
    dv.setUint32(4, step >>> 0, false);
    const mac = hmacSha1(key, msg);
    const off = mac[19] & 0x0f;
    const bin = ((mac[off] & 0x7f) << 24) | (mac[off + 1] << 16) | (mac[off + 2] << 8) | mac[off + 3];
    return { code: String(bin % 1000000).padStart(6, "0"), remaining: 30 - Math.floor((now % 30000) / 1000), step };
  }
  function totpVerify(secret, code, atMs, drift) {
    const clean = String(code == null ? "" : code).replace(/\D/g, "");
    if (clean.length !== 6 || !secret) return false;
    const now = atMs == null ? Date.now() : Number(atMs);
    const w = drift == null ? 1 : drift;
    for (let i = -w; i <= w; i++) {
      if (totp(secret, now + i * 30000).code === clean) return true;
    }
    return false;
  }
  function totpSecret(chars) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const n = chars || 32;
    const bytes = new Uint8Array(n);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < n; i++) bytes[i] = Math.floor(Math.random() * 256);
    let out = "";
    for (let i = 0; i < n; i++) out += alphabet[bytes[i] % 32];
    return out;
  }

  function store(key, fallback) {
    return {
      read() { try { return JSON.parse(localStorage.getItem("bora." + key) || JSON.stringify(fallback)); } catch (e) { return fallback; } },
      write(v) { try { localStorage.setItem("bora." + key, JSON.stringify(v)); } catch (e) {} }
    };
  }

  function on(root, evt, selector, fn) {
    (root || document).addEventListener(evt, e => {
      const target = e.target.closest(selector);
      if (target && (root || document).contains(target)) fn(target, e);
    });
  }

  /* ---------- profile + demo email ---------- */
  const MAIL_KEY = "bora.mailbox";
  const PROFILE_KEY = "bora.profile";
  const FALLBACK_EMAIL = "amina@kijanicoop.org";

  function profile() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
      return raw && typeof raw === "object" ? raw : null;
    } catch (e) { return null; }
  }
  function saveProfile(p) {
    const prev = profile() || {};
    const next = Object.assign({}, prev, p || {});
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(next)); } catch (e) {}
    return next;
  }
  function profileEmail() {
    const p = profile();
    return (p && p.email) || FALLBACK_EMAIL;
  }

  function mailbox() {
    try {
      const raw = JSON.parse(localStorage.getItem(MAIL_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }

  function notify(to, subject, detail, tag) {
    const rec = {
      id: "EM-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
      to: to || profileEmail(),
      from: "receipts@bora.demo",
      subject: String(subject || "Bora"),
      detail: String(detail || ""),
      tag: tag || "wallet",
      at: new Date().toISOString()
    };
    const list = mailbox();
    list.unshift(rec);
    try { localStorage.setItem(MAIL_KEY, JSON.stringify(list.slice(0, 60))); } catch (e) {}
    try { document.dispatchEvent(new CustomEvent("zs:mail", { detail: rec })); } catch (e) {}
    return rec;
  }

  function clearMailbox() {
    try { localStorage.setItem(MAIL_KEY, "[]"); } catch (e) {}
  }

  ZS.$ = $;
  ZS.$$ = $$;
  Object.assign(ZS, {
    money, num, relTime, dateTime, dateShort, initials, esc, avatar,
    toast, openOverlay: open, closeOverlay: close, closeAllOverlays: closeAll,
    copy, reveal, countUp, areaChart, barChart, donut, ring, qrSvg, qrMatrix, celebrate,
    downloadFile: download, store, on,
    totp, totpVerify, totpSecret,
    profile, saveProfile, profileEmail, mailbox, notify, clearMailbox
  });
})();
