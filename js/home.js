// Home page: fills the Download list from version.json, closes it like a menu, and steps the example
// screen through made-up channels (not with reduced motion).
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // current releases from version.json (the same file the apps' update checks read)
  fetch("version.json", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((v) => {
    if (!v) return;
    if (typeof v.apk === "string" && v.apk.startsWith("https://")) for (const a of $$("[data-apk]")) a.href = v.apk;
    if (typeof v.versionName === "string") for (const s of $$("[data-version]")) s.textContent = v.versionName;
    const m = v.mac, row = $("[data-mac]");
    if (m && typeof m.dmg === "string" && m.dmg.startsWith("https://")) {
      row.href = m.dmg;
      if (typeof m.versionName === "string") $("[data-mac-version]").textContent = m.versionName;
    } else { // no Mac release announced: show it as not yet available
      const off = document.createElement("div");
      off.className = "dl-row off";
      off.innerHTML = '<span class="dl-name">Mac</span><span class="dl-meta">Not yet</span>';
      row.replaceWith(off);
    }
  }).catch(() => {});

  // the Download list closes on Escape, an outside click, or after picking a row
  const dl = $(".dl");
  document.addEventListener("click", (e) => { if (dl.open && !dl.contains(e.target)) dl.open = false; });
  dl.addEventListener("keydown", (e) => { if (e.key === "Escape" && dl.open) { dl.open = false; $("summary", dl).focus(); } });
  $$(".dl-row", dl).forEach((a) => a.addEventListener("click", () => { dl.open = false; }));
  if (location.hash === "#get") dl.open = true;
  addEventListener("hashchange", () => { if (location.hash === "#get") dl.open = true; });

  // made-up channels the example screen steps through
  const CH = [
    ["101 Riverside One", "Evening Edition", 38], ["102 Harbour News", "Night Desk", 64],
    ["103 Northline Sport", "Cup Final, second half", 81], ["104 Kino Classic", "The Long Summer", 22],
    ["105 Little Owls", "Moonlight Stories", 55],
  ];
  const ui = $(".ui");
  function show(i) {
    ui.dataset.ch = i;
    $$(".list p", ui).forEach((p, k) => p.classList.toggle("on", k === i));
    $(".hl", ui).style.transform = `translateY(${$$(".list p", ui)[i].offsetTop}px)`;
    $(".bar i", ui).style.setProperty("--p", CH[i][2] + "%");
    const sw = $$(".swap", ui);
    sw.forEach((s) => s.classList.add("out"));
    setTimeout(() => { sw[0].textContent = "Now · " + CH[i][0]; sw[1].textContent = CH[i][1]; sw.forEach((s) => s.classList.remove("out")); }, still ? 0 : 280);
  }
  let ch = 0;
  addEventListener("resize", () => show(ch));
  show(0);
  if (!still) setInterval(() => { if (!document.hidden) { ch = (ch + 1) % CH.length; show(ch); } }, 2600);
})();
