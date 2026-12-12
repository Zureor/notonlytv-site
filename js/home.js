// Home page motion: the example app moves through channels, the device frame changes shape on scroll,
// sections reveal as they arrive. Nothing here runs when the visitor asks for reduced motion.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // nav turns solid once the page moves
  const nav = $("#nav");
  const solid = () => nav.classList.toggle("solid", scrollY > 24);
  addEventListener("scroll", solid, { passive: true }); solid();

  // current release from version.json (the same file the app's updater reads)
  fetch("version.json", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((v) => {
    if (!v || typeof v.apk !== "string" || !v.apk.startsWith("https://")) return;
    for (const a of $$("[data-apk]")) a.href = v.apk;
    if (typeof v.versionName === "string") for (const s of $$("[data-version]")) s.textContent = v.versionName;
  }).catch(() => {});

  // the device in the scroll section shows a copy of the hero's example app
  const device = $("#device"), hero = $(".hero .screen");
  device.prepend(hero.cloneNode(true));

  // made-up channels the example app steps through
  const CH = [
    ["101 Riverside One", "Evening Edition", 38], ["102 Harbour News", "Night Desk", 64],
    ["103 Northline Sport", "Cup Final, second half", 81], ["104 Kino Classic", "The Long Summer", 22],
    ["105 Little Owls", "Moonlight Stories", 55],
  ];
  function show(ui, i) {
    ui.dataset.ch = i;
    $$(".list p", ui).forEach((p, k) => p.classList.toggle("on", k === i));
    const row = $$(".list p", ui)[i];
    $(".hl", ui).style.transform = `translateY(${row.offsetTop}px)`;
    $(".bar i", ui).style.setProperty("--p", CH[i][2] + "%");
    const sw = $$(".swap", ui);
    sw.forEach((s) => s.classList.add("out"));
    setTimeout(() => { sw[0].textContent = "Now · " + CH[i][0]; sw[1].textContent = CH[i][1]; sw.forEach((s) => s.classList.remove("out")); }, still ? 0 : 280);
  }
  const uis = $$(".ui");
  let ch = 0;
  const step = () => { ch = (ch + 1) % CH.length; uis.forEach((u) => show(u, ch)); };
  addEventListener("resize", () => uis.forEach((u) => show(u, ch)));
  uis.forEach((u) => show(u, 0));
  if (!still) setInterval(() => { if (!document.hidden) step(); }, 2600);

  // scroll section: TV -> Mac -> iPad -> iPhone
  const sec = $("#devices"), box = $(".box", sec), steps = $$(".step", sec), dots = $$(".dots i", sec);
  const standTv = $(".stand-tv", device), standMac = $(".stand-mac", device);
  if (still) { sec.classList.add("static"); }
  else {
    const shape = (k, bw, bh) => {
      let w, h, r, b;
      if (k === 0) { w = Math.min(bw, bh * 0.9 * 16 / 9); h = w * 9 / 16; r = w * 0.012; b = w * 0.011; }
      else if (k === 1) { w = Math.min(bw * 0.86, bh * 0.72 * 16 / 10); h = w * 10 / 16; r = w * 0.02; b = w * 0.022; }
      else if (k === 2) { h = bh * 0.86; w = Math.min(h * 3 / 4, bw * 0.8); h = w * 4 / 3; r = w * 0.06; b = w * 0.045; }
      else { h = bh * 0.86; w = h * 9 / 19.5; r = w * 0.15; b = w * 0.04; }
      return [w, h, r, b];
    };
    const ease = (t) => t * t * (3 - 2 * t);
    let last = -1;
    function frame() {
      const top = sec.getBoundingClientRect().top, span = sec.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -top / span)), seg = p * 3;
      const i = Math.min(2, Math.floor(seg));
      const t = ease(Math.min(1, Math.max(0, (seg - i - 0.3) / 0.4))); // rest on each device, morph in the middle
      const bw = box.clientWidth, bh = box.clientHeight;
      const a = shape(i, bw, bh), b = shape(i + 1, bw, bh), m = a.map((v, k) => v + (b[k] - v) * t);
      Object.assign(device.style, { width: m[0] + "px", height: m[1] + "px", borderRadius: m[2] + "px", padding: m[3] + "px" });
      const at = i + t;
      standTv.style.opacity = Math.max(0, 1 - at * 2);
      standMac.style.opacity = Math.max(0, 1 - Math.abs(at - 1) * 2);
      const on = Math.round(at);
      if (on !== last) {
        last = on;
        steps.forEach((s, k) => s.classList.toggle("on", k === on));
        dots.forEach((d, k) => d.classList.toggle("on", k === on));
        $$(".ui", device).forEach((u) => show(u, ch));
      }
    }
    let queued = false;
    const tick = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frame(); }); } };
    addEventListener("scroll", tick, { passive: true }); addEventListener("resize", tick); frame();
    // re-place the focus card once the frame has its final size
    device.addEventListener("transitionend", () => uis.forEach((u) => show(u, ch)));
  }

  // reveal sections as they arrive; the example code types itself out once
  const typed = $("#typed"), CODE = typed.textContent;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in"); io.unobserve(e.target);
    if (e.target.contains(typed) && !still) {
      typed.textContent = ""; let n = 0;
      const t = setInterval(() => { typed.textContent = CODE.slice(0, ++n); if (n >= CODE.length) clearInterval(t); }, 140);
    }
  }), { threshold: 0.2 });
  $$("[data-reveal]").forEach((el) => io.observe(el));
})();
