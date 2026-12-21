(function () {
  "use strict";

  const ZS = window.ZS;
  const { $, $$, icon, toast, reveal, qrSvg, celebrate } = ZS;

  /* ---------- nav ---------- */
  const nav = $("#nav");
  const setScrolled = () => nav.classList.toggle("scrolled", window.scrollY > 16);
  window.addEventListener("scroll", setScrolled, { passive: true });
  setScrolled();

  const burger = $("#burger");
  const menu = $("#mobileMenu");
  burger.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
    burger.innerHTML = icon(open ? "x" : "menu", 20);
  });
  $$("#mobileMenu a").forEach(link => link.addEventListener("click", () => {
    menu.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.innerHTML = icon("menu", 20);
  }));

  /* ---------- hero chart ---------- */
  const bars = $("#heroBars");
  if (bars) {
    const series = [
      { v: 52, label: "26" },
      { v: 68, label: "28" },
      { v: 44, label: "30" },
      { v: 79, label: "02" },
      { v: 63, label: "04" },
      { v: 91, label: "06" },
      { v: 100, label: "08" }
    ];
    bars.classList.add("bars");
    bars.innerHTML = series.map((s, i) => {
      const tone = i === 6
        ? "linear-gradient(180deg,#a9e34b,#10b981)"
        : i === 5
          ? "linear-gradient(180deg,#34d399,rgba(16,185,129,.34))"
          : "linear-gradient(180deg,rgba(52,211,153,.52),rgba(16,185,129,.14))";
      return '<div class="bar-col"><div class="bar-track"><div class="bar" style="--h:' +
        s.v + "%;background:" + tone + '"></div></div><span>' + s.label + "</span></div>";
    }).join("");
    requestAnimationFrame(() => {
      setTimeout(() => $$(".bar", bars).forEach(b => { b.style.transform = "scaleY(1)"; }), 240);
    });
  }

  /* ---------- live payment ticker ---------- */
  const feed = [
    { who: "Zawadi A.", ini: "ZA", what: "Harvest Gala · M-Pesa", amt: "+2,500" },
    { who: "Koome M.", ini: "KM", what: "Member Dues · Bank", amt: "+10,000" },
    { who: "Halima N.", ini: "HN", what: "Kudos Kitty · M-Pesa", amt: "+500" },
    { who: "Baraka W.", ini: "BW", what: "Solar for Schools · M-Pesa", amt: "+5,000" }
  ];
  const ticker = $("#payToast");
  if (ticker) {
    const avatar = ticker.querySelector(".avatar");
    const who = ticker.querySelector(".t");
    const what = ticker.querySelector(".s");
    const amt = ticker.querySelector(".a");
    let at = 0;
    setInterval(() => {
      at = (at + 1) % feed.length;
      const row = feed[at];
      ticker.classList.add("swap");
      setTimeout(() => {
        avatar.textContent = row.ini;
        who.textContent = row.who;
        what.textContent = row.what;
        amt.textContent = row.amt;
        ticker.classList.remove("swap");
      }, 220);
    }, 4200);
  }

  /* ---------- hero QR ---------- */
  const qr = $("#heroQr");
  if (qr) qr.innerHTML = qrSvg("kijani-harvest-gala-510600", 78);

  /* ---------- waitlist ---------- */
  const form = $("#waitlistForm");
  if (form) {
    form.addEventListener("submit", event => {
      event.preventDefault();
      const nameEl = $("#wlName");
      const mailEl = $("#wlEmail");
      const orgEl = $("#wlOrg");
      const name = nameEl.value.trim();
      const mail = mailEl.value.trim();
      const org = orgEl.value.trim();

      if (!name) { nameEl.classList.add("bad"); nameEl.focus(); return; }
      nameEl.classList.remove("bad");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { mailEl.classList.add("bad"); mailEl.focus(); return; }
      mailEl.classList.remove("bad");
      orgEl.classList.remove("bad");

      $("#waitlistFields").style.display = "none";
      $("#waitlistSuccess").classList.add("show");
      $("#waitlistSuccess p").textContent = "Thanks " + name.split(" ")[0] + " — we saved " +
        (org || "your workspace") + " against " + mail + ". The demo console, wallet and sync workbench stay open.";
      toast("Workspace requested", "We'll reply to " + mail + " within one business day.", "success");
      celebrate("#waitlistSuccess");
    });
    ["#wlName", "#wlEmail", "#wlOrg"].forEach(sel => {
      $(sel).addEventListener("input", e => e.target.classList.remove("bad"));
    });
  }

  reveal();
})();
