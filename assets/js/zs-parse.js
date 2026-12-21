/* Bora — statement parsing.
   Reads a bank statement file entirely in the browser and returns normalised
   transaction rows. Supports CSV/TSV, OFX/QFX (SGML + XML), XLSX (zip + OOXML)
   and a best-effort text extraction for text-based PDFs. Images are detected
   and rejected with a clear message: OCR is out of scope for this offline demo. */
(function () {
  "use strict";
  const ZS = (window.ZS = window.ZS || {});
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function decodeUtf8(bytes) {
    try { return new TextDecoder("utf-8").decode(bytes); } catch (e) {
      let s = ""; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return s;
    }
  }
  function decodeLatin1(bytes) {
    let s = ""; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return s;
  }
  function ent(s) {
    return String(s == null ? "" : s)
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
  }

  /* ---------------- value parsing ---------------- */
  function parseMoney(v) {
    if (v == null) return NaN;
    let s = String(v).trim();
    if (!s) return NaN;
    let neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /\bdr\b\s*$/i.test(s);
    s = s.replace(/\b(kes|ksh|kshs|usd|eur|gbp)\b/gi, "").replace(/\b(cr|dr)\b/gi, "").replace(/[^0-9.,-]/g, "");
    if (s.includes(",") && s.includes(".")) s = s.replace(/,/g, "");
    else if (s.includes(",") && !s.includes(".")) {
      if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
      else s = s.replace(/,/g, ".");
    }
    s = s.replace(/(?!^)-/g, "");
    const n = parseFloat(s);
    if (isNaN(n)) return NaN;
    return neg && n > 0 ? -n : n;
  }

  function parseDate(v) {
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    let s = String(v == null ? "" : v).trim();
    if (!s) return null;
    let m;
    if ((m = s.match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/)))
      return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})(?:[ T](\d{1,2}):(\d{2}))?/))) {
      let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += 2000;
      let d, mo;
      if (a > 12) { d = a; mo = b; } else if (b > 12) { mo = a; d = b; } else { d = a; mo = b; }
      return new Date(y, mo - 1, d, +(m[4] || 0), +(m[5] || 0));
    }
    if ((m = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/)))
      return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    if ((m = s.match(/(\d{1,2})\s+([A-Za-z]{3,})[a-z]*\.?\s*(\d{4})?(?:,?\s*(\d{1,2}):(\d{2}))?/))) {
      const mo = MONTHS.map(x => x.toLowerCase()).indexOf(m[2].slice(0, 3).toLowerCase());
      if (mo >= 0) {
        const y = m[3] ? +m[3] : new Date().getFullYear();
        return new Date(y, mo, +m[1], +(m[4] || 0), +(m[5] || 0));
      }
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function pad2(n) { return String(n).padStart(2, "0"); }
  function hasTime(d) { return !!(d && (d.getHours() || d.getMinutes())); }
  function fmtDate(d) {
    if (!d) return "—";
    const core = pad2(d.getDate()) + " " + MONTHS[d.getMonth()];
    return hasTime(d) ? core + ", " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) : core;
  }

  function normPhone(v) {
    if (v == null) return "";
    let d = String(v).replace(/[^\d+]/g, "");
    if (/^\+?254\d{9}$/.test(d)) d = d.replace(/^\+/, "").replace(/^0*/, "");
    else if (/^0\d{9}$/.test(d)) d = "254" + d.slice(1);
    else if (/^(7|1)\d{8}$/.test(d)) d = "254" + d;
    else return "";
    const t = d.replace(/^254/, "");
    if (t.length !== 9) return "";
    return "+254 " + t.slice(0, 3) + " " + t.slice(3, 6) + " " + t.slice(6);
  }
  function extractPhone(text) {
    const m = String(text || "").match(/(?:\+?254|0)(7|1)\d{2}[\s-]?\d{3}[\s-]?\d{3}/);
    return m ? normPhone(m[0]) : "";
  }

  /* ---------------- delimited (CSV/TSV) ---------------- */
  function splitDelimited(text, delim) {
    const rows = []; let row = []; let field = ""; let inQ = false; let i = 0;
    if (text.charCodeAt(0) === 0xfeff) i = 1;
    for (const n = text.length; i < n; i++) {
      const c = text[i];
      if (inQ) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
        else field += c;
      } else if (c === '"') inQ = true;
      else if (c === delim) { row.push(field); field = ""; }
      else if (c === "\r") { if (text[i + 1] === "\n") i++; row.push(field); rows.push(row); row = []; field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter(r => r.some(c => String(c).trim() !== ""));
  }
  function detectDelim(text) {
    const first = (text.split(/\r?\n/, 1)[0] || "");
    let best = ",", bestN = -1;
    [",", ";", "\t", "|"].forEach(d => { const n = first.split(d).length; if (n > bestN) { bestN = n; best = d; } });
    return best;
  }

  const HEADERS = [
    { key: "date", re: /(value date|txn date|transaction date|posting date|post date|book date|date)/i },
    { key: "credit", re: /(credit|paid in|money in|deposit|\bcr\b)/i },
    { key: "debit", re: /(debit|paid out|money out|withdrawal|\bdr\b)/i },
    { key: "amount", re: /(amount|amt|transaction amount|trn amount|\bvalue\b|\bkes\b)/i },
    { key: "ref", re: /(reference|receipt|ref no|\bref\b|transaction id|txn id|cheque|check no|fitid|\bcode\b)/i },
    { key: "phone", re: /(phone|mobile|msisdn|contact|telephone|\btel\b)/i },
    { key: "payer", re: /(payer|customer|sender|remitter|\bfrom\b|payee|\bname\b)/i },
    { key: "desc", re: /(description|narration|particulars|details|memo|narrative|transaction)/i }
  ];
  function mapHeaders(cells) {
    const map = {};
    cells.forEach((c, i) => {
      const h = String(c).trim();
      if (!h) return;
      for (const def of HEADERS) { if (def.re.test(h)) { if (map[def.key] === undefined) map[def.key] = i; break; } }
    });
    return map;
  }
  function findHeaderRow(rows) {
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const map = mapHeaders(rows[i]);
      if (Object.keys(map).length >= 2 && (map.amount !== undefined || map.credit !== undefined || map.debit !== undefined)) return { idx: i, map };
    }
    return null;
  }
  function inferColumns(rows) {
    const sample = rows.slice(0, 15);
    let cols = 0; sample.forEach(r => { cols = Math.max(cols, r.length); });
    let dateCol = -1, amtCol = -1, descCol = -1, bestLen = 0;
    for (let c = 0; c < cols; c++) {
      let dn = 0, an = 0;
      sample.forEach(r => { const v = r[c]; if (v == null || v === "") return; if (parseDate(v)) dn++; if (!isNaN(parseMoney(v)) && /[0-9]/.test(v)) an++; });
      if (dateCol < 0 && dn >= Math.max(1, sample.length * 0.4)) dateCol = c;
      if (c !== dateCol && amtCol < 0 && an >= Math.max(1, sample.length * 0.5)) amtCol = c;
    }
    for (let c = 0; c < cols; c++) {
      if (c === dateCol || c === amtCol) continue;
      let len = 0; sample.forEach(r => { len += String(r[c] || "").length; });
      if (len > bestLen) { bestLen = len; descCol = c; }
    }
    return { date: dateCol, amount: amtCol, desc: descCol };
  }

  function tabularToRows(rows) {
    if (!rows || !rows.length) return [];
    const hdr = findHeaderRow(rows);
    let map, start;
    if (hdr) { map = hdr.map; start = hdr.idx + 1; }
    else { map = inferColumns(rows); start = 0; }
    const out = [];
    for (let i = start; i < rows.length; i++) {
      const r = rows[i]; if (!r || !r.length) continue;
      const get = k => (map[k] !== undefined ? r[map[k]] : undefined);
      let amt;
      if (map.credit !== undefined || map.debit !== undefined) {
        const cr = parseMoney(get("credit")), db = parseMoney(get("debit"));
        amt = (isNaN(cr) ? 0 : cr) - (isNaN(db) ? 0 : db);
      } else amt = parseMoney(get("amount"));
      if (isNaN(amt) || amt === 0) continue;
      const desc = String(get("desc") || "").trim();
      const ref = String(get("ref") || "").trim();
      let payer = String(get("payer") || "").trim();
      let phone = normPhone(get("phone")) || extractPhone(desc);
      out.push({ date: parseDate(get("date")), amount: amt, payer, phone, receipt: ref, narrative: desc });
    }
    return out;
  }

  /* ---------------- OFX / QFX ---------------- */
  function parseOfx(text) {
    const blocks = []; let m;
    const xml = /<STMTTRN\b[^>]*>([\s\S]*?)<\/STMTTRN>/gi;
    while ((m = xml.exec(text))) blocks.push(m[1]);
    if (!blocks.length) {
      text.split(/<STMTTRN>/i).slice(1).forEach(p => {
        const end = p.search(/<\/STMTTRN>|<\/BANKTRANLIST>|<STMTTRN>/i);
        blocks.push(end >= 0 ? p.slice(0, end) : p);
      });
    }
    function tag(block, name) {
      const mm = block.match(new RegExp("<" + name + ">([^<\\r\\n]*)", "i"));
      return mm ? ent(mm[1].trim()) : "";
    }
    const out = [];
    blocks.forEach(b => {
      const amt = parseMoney(tag(b, "TRNAMT"));
      if (isNaN(amt) || amt === 0) return;
      const date = parseDate(tag(b, "DTPOSTED"));
      const name = tag(b, "NAME") || tag(b, "PAYEE");
      const memo = tag(b, "MEMO");
      const fit = tag(b, "FITID") || tag(b, "CHECKNUM");
      const narrative = (memo || name || "OFX transaction").trim();
      out.push({ date, amount: amt, payer: name, phone: extractPhone(narrative) || extractPhone(name), receipt: fit, narrative });
    });
    return out;
  }

  /* ---------------- XLSX ---------------- */
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

  async function inflate(bytes, raw) {
    if (typeof DecompressionStream === "undefined")
      throw new Error("This browser can’t unpack XLSX/PDF files. Please upload CSV or OFX instead.");
    const ds = new DecompressionStream(raw ? "deflate-raw" : "deflate");
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function unzip(bytes) {
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66000); i--) {
      if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("Not a valid XLSX (zip) file.");
    const count = u16(bytes, eocd + 10);
    let p = u32(bytes, eocd + 16);
    const files = {};
    for (let n = 0; n < count; n++) {
      if (!(bytes[p] === 0x50 && bytes[p + 1] === 0x4b && bytes[p + 2] === 0x01 && bytes[p + 3] === 0x02)) break;
      const method = u16(bytes, p + 10);
      const compSize = u32(bytes, p + 20);
      const nameLen = u16(bytes, p + 28);
      const extraLen = u16(bytes, p + 30);
      const commentLen = u16(bytes, p + 32);
      const localOff = u32(bytes, p + 42);
      const name = decodeUtf8(bytes.subarray(p + 46, p + 46 + nameLen));
      const lNameLen = u16(bytes, localOff + 26);
      const lExtraLen = u16(bytes, localOff + 28);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const comp = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) files[name] = comp;
      else if (method === 8) files[name] = await inflate(comp, true);
      p += 46 + nameLen + extraLen + commentLen;
    }
    return files;
  }

  function colIndex(ref) {
    const m = String(ref).match(/^([A-Z]+)/i);
    if (!m) return -1;
    const s = m[1].toUpperCase(); let n = 0;
    for (let i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
    return n - 1;
  }

  function parseSheetRows(xml, shared) {
    const rows = []; let rm;
    const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    while ((rm = rowRe.exec(xml))) {
      const cells = []; let cm;
      const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
      while ((cm = cellRe.exec(rm[1]))) {
        const attrs = cm[1] || "", inner = cm[2] || "";
        const refM = attrs.match(/r="([A-Z]+\d+)"/i);
        const idx = refM ? colIndex(refM[1]) : cells.length;
        const tM = attrs.match(/t="([^"]+)"/i); const t = tM ? tM[1] : "";
        let val = "";
        if (t === "inlineStr") { const im = inner.match(/<t[^>]*>([\s\S]*?)<\/t>/); val = im ? ent(im[1]) : ""; }
        else {
          const vm = inner.match(/<v[^>]*>([\s\S]*?)<\/v>/);
          const raw = vm ? ent(vm[1]) : "";
          if (t === "s") { const si = parseInt(raw, 10); val = shared[si] !== undefined ? shared[si] : ""; }
          else val = raw;
        }
        if (idx >= 0) cells[idx] = val;
      }
      for (let i = 0; i < cells.length; i++) if (cells[i] === undefined) cells[i] = "";
      if (cells.some(c => String(c).trim() !== "")) rows.push(cells);
    }
    return rows;
  }

  async function parseXlsx(bytes) {
    const files = await unzip(bytes);
    let shared = [];
    if (files["xl/sharedStrings.xml"]) {
      const sx = decodeUtf8(files["xl/sharedStrings.xml"]); let m;
      const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
      while ((m = siRe.exec(sx))) {
        let txt = ""; let tm; const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        while ((tm = tRe.exec(m[1]))) txt += ent(tm[1]);
        shared.push(txt);
      }
    }
    const sheetName = Object.keys(files)
      .filter(n => /^xl\/worksheets\/sheet\d+\.xml$/i.test(n))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))[0];
    if (!sheetName) throw new Error("No worksheet found in this XLSX workbook.");
    return parseSheetRows(decodeUtf8(files[sheetName]), shared);
  }

  /* ---------------- PDF (best effort) ---------------- */
  function pdfStr(s) {
    return s.replace(/\\([nrtbf()\\])/g, (m, c) => ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", "(": "(", ")": ")", "\\": "\\" }[c] || c))
      .replace(/\\([0-7]{1,3})/g, (m, o) => String.fromCharCode(parseInt(o, 8)));
  }
  async function extractPdfText(bytes) {
    const latin = decodeLatin1(bytes);
    const segs = []; let from = 0;
    while (true) {
      const s = latin.indexOf("stream", from);
      if (s < 0) break;
      let dataStart = s + 6;
      if (latin[dataStart] === "\r") dataStart++;
      if (latin[dataStart] === "\n") dataStart++;
      const e = latin.indexOf("endstream", dataStart);
      if (e < 0) break;
      const dictStart = latin.lastIndexOf("<<", s);
      const dict = latin.slice(Math.max(0, dictStart), s);
      let raw = bytes.subarray(dataStart, e);
      let end = raw.length;
      while (end > 0 && (raw[end - 1] === 0x0a || raw[end - 1] === 0x0d)) end--;
      segs.push({ raw: raw.subarray(0, end), flate: /FlateDecode/.test(dict) });
      from = e + 9;
    }
    let text = "";
    for (const seg of segs) {
      let data = seg.raw;
      if (seg.flate) { try { data = await inflate(seg.raw, false); } catch (err) { continue; } }
      const content = decodeLatin1(data);
      const blocks = content.match(/BT[\s\S]*?ET/g) || [content];
      blocks.forEach(b => {
        // Each Td/TD/T*/Tm moves the text cursor: treat those as line breaks so
        // a statement row stays on one line instead of bleeding into the next.
        b.split(/\b(?:Td|TD|T\*|Tm)\b/).forEach(part => {
          let m, line = "";
          const tj = /\(((?:\\.|[^\\)])*)\)\s*(?:Tj|')/g;
          while ((m = tj.exec(part))) line += pdfStr(m[1]) + " ";
          const arr = /\[([\s\S]*?)\]\s*TJ/g;
          while ((m = arr.exec(part))) {
            const sre = /\(((?:\\.|[^\\)])*)\)/g; let sm, seg2 = "";
            while ((sm = sre.exec(m[1]))) seg2 += pdfStr(sm[1]);
            line += seg2 + " ";
          }
          if (line.trim()) text += line.trim() + "\n";
        });
      });
    }
    return text;
  }
  function pdfToRows(text) {
    const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const out = [];
    lines.forEach(line => {
      const dateM = line.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})|(\d{1,2}\s+[A-Za-z]{3,}\s*\d{0,4})/);
      if (!dateM) return;
      const moneyM = /(?:KES|KSh|Ksh|\$)?\s?([0-9][0-9,]*\.\d{2})(?:\s?(?:CR|DR))?/i.exec(line)
        || /(?:KES|KSh|Ksh)\s*([0-9][0-9,]*)/i.exec(line);
      if (!moneyM) return;
      const amt = parseMoney(moneyM[1]);
      if (isNaN(amt) || amt <= 0) return;
      const narrative = line.replace(dateM[0], "").replace(moneyM[0], "").replace(/\s{2,}/g, " ").replace(/^[-–—\s]+|[-–—\s]+$/g, "").trim();
      out.push({ date: parseDate(dateM[0]), amount: amt, payer: "", phone: extractPhone(line), receipt: "", narrative });
    });
    return out;
  }

  /* ---------------- assemble ---------------- */
  function finalise(kind, source, fileName, raw) {
    const rows = raw
      .filter(r => r && typeof r.amount === "number" && r.amount > 0)
      .map(r => ({
        date: r.date instanceof Date && !isNaN(r.date) ? r.date : null,
        amount: Math.round(r.amount * 100) / 100,
        payer: (r.payer || "").trim(),
        phone: r.phone || "",
        receipt: (r.receipt || "").trim(),
        narrative: (r.narrative || "").trim()
      }));
    if (!rows.length) throw new Error("Parsed the file but found no incoming (credit) transactions.");
    const times = rows.map(r => (r.date ? r.date.getTime() : 0)).filter(Boolean);
    let range = "";
    if (times.length) {
      const mn = new Date(Math.min.apply(null, times)), mx = new Date(Math.max.apply(null, times));
      range = fmtDate(mn).replace(/,\s*\d{2}:\d{2}$/, "") + " – " + fmtDate(mx);
    }
    return { kind, source, fileName, rows, range, count: rows.length };
  }

  async function parseStatement(file) {
    const name = (file && file.name) || "statement";
    const lower = name.toLowerCase();
    const type = (file.type || "").toLowerCase();
    if (/^image\//.test(type) || /\.(png|jpe?g|gif|webp|bmp|tiff?|heic|heif)$/.test(lower))
      throw new Error("Image statements need OCR, which this offline demo doesn’t include. Please upload a CSV, OFX/QFX, XLSX or a text-based PDF.");
    const buf = new Uint8Array(await file.arrayBuffer());
    if (!buf.length) throw new Error("That file is empty.");

    const isPdf = /\.pdf$/.test(lower) || type === "application/pdf" || (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46);
    if (isPdf) {
      const text = await extractPdfText(buf);
      const rows = pdfToRows(text);
      if (!rows.length) throw new Error("Couldn’t read rows from this PDF — it may be a scan or use embedded fonts. Try the bank’s CSV/OFX/XLSX export.");
      return finalise("pdf", "PDF", name, rows);
    }

    if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
      const rows = tabularToRows(await parseXlsx(buf));
      if (!rows.length) throw new Error("No transaction rows found in this workbook. Check it has date and amount columns.");
      return finalise("xlsx", "Excel", name, rows);
    }

    const text = decodeUtf8(buf);
    if (/<OFX|OFXHEADER|<STMTTRN/i.test(text)) {
      const rows = parseOfx(text);
      if (!rows.length) throw new Error("No transactions found in this OFX/QFX file.");
      return finalise("ofx", "OFX", name, rows);
    }

    const delim = /\.tsv$/i.test(lower) ? "\t" : detectDelim(text);
    const rows = tabularToRows(splitDelimited(text, delim));
    if (!rows.length) throw new Error("No transaction rows found. Expected date and amount columns.");
    return finalise(/\.tsv$/i.test(lower) ? "tsv" : "csv", delim === "\t" ? "TSV" : "CSV", name, rows);
  }

  ZS.parseStatement = parseStatement;
  ZS.statementDate = fmtDate;
  ZS._stmt = { parseMoney, parseDate, splitDelimited, tabularToRows, parseOfx, parseXlsx, normalizePhone: normPhone };
})();
