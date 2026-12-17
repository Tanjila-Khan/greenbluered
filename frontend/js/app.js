/* greenbluered studio — interactive frontend. Studio tools stay in the browser. Contact and project data come from the API. */
const $ = (id) => document.getElementById(id);
const rnd = (s) => {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
};
const PAL = {
  aurora: ["#7b6cff", "#ff7a9c", "#3fd9ae", "#ffc933", "#f3eeff"],
  ember: ["#ff7a45", "#ffb020", "#ff5c8a", "#7b6cff", "#fff3dc"],
  tide: ["#3aa8ff", "#7b6cff", "#3fd9ae", "#ff7a9c", "#e6f5ff"],
  mono: ["#1e1b3a", "#5b5780", "#9a97bd", "#cfcde6", "#f6f5ff"],
};
const toBlob = (cv, type = "image/png") => new Promise((r) => cv.toBlob(r, type));
window.__drag = 0;

function save(name, data) {
  const type = name.endsWith(".svg")
    ? "image/svg+xml"
    : name.endsWith(".webm")
      ? "video/webm"
      : "image/png";
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ---------- cursor ---------- */
const cur = $("cur");
let cx = 0, cy = 0, tx = 0, ty = 0;
addEventListener("pointermove", (e) => {
  tx = e.clientX;
  ty = e.clientY;
}, { passive: true });
(function loop() {
  cx += (tx - cx) * 0.22;
  cy += (ty - cy) * 0.22;
  cur.style.transform = `translate(${cx}px,${cy}px)`;
  requestAnimationFrame(loop);
})();
document.addEventListener("pointerover", (e) => {
  cur.classList.toggle("big", !!e.target.closest("a,button,.tab,.proj,#stage3d,select"));
});

/* ---------- sparkle burst on click ---------- */
(function () {
  const cv = $("burst"), g = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let W, H, P = [], run = false;
  const size = () => {
    const d = Math.min(devicePixelRatio, 2);
    W = innerWidth;
    H = innerHeight;
    cv.width = W * d;
    cv.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
  };
  size();
  addEventListener("resize", size);
  const cols = ["#7b6cff", "#ff7a9c", "#ffc933", "#3fd9ae", "#5db9ff"];
  const spark = (x, y, r, rot) => {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI) / 4, rr = i % 2 ? r * 0.22 : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  };
  function burst(x, y) {
    const n = calm ? 8 : 30;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = 2 + Math.random() * 6;
      P.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
        r: 5 + Math.random() * 10, rot: Math.random() * 3, vr: (Math.random() - 0.5) * 0.2,
        life: 1, d: 0.012 + Math.random() * 0.012, c: cols[i % 5], dot: i % 4 === 0,
      });
    }
    if (!run) {
      run = true;
      requestAnimationFrame(loop);
    }
  }
  function loop() {
    g.clearRect(0, 0, W, H);
    P = P.filter((p) => p.life > 0);
    P.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.95;
      p.vy = p.vy * 0.95 + 0.14;
      p.rot += p.vr;
      p.life -= p.d;
      g.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      g.fillStyle = p.c;
      if (p.dot) {
        g.beginPath();
        g.arc(p.x, p.y, p.r * 0.35, 0, 7);
        g.fill();
      } else spark(p.x, p.y, p.r * (0.4 + p.life * 0.6), p.rot);
    });
    g.globalAlpha = 1;
    if (P.length) requestAnimationFrame(loop);
    else {
      run = false;
      g.clearRect(0, 0, W, H);
    }
  }
  addEventListener("click", (e) => {
    const d = window.__drag;
    window.__drag = 0;
    if (e.target.closest("input,select,textarea,label,.stage") || d > 4) return;
    burst(e.clientX, e.clientY);
  });
})();

/* ---------- generative art (work covers + image tool) ---------- */
function art(cv, seed, style, pal) {
  const g = cv.getContext("2d"), W = cv.width, H = cv.height, r = rnd(seed), P = PAL[pal] || PAL.aurora;
  g.fillStyle = P[4];
  g.fillRect(0, 0, W, H);
  if (style === "flow") {
    g.lineWidth = 2.2;
    g.lineCap = "round";
    for (let i = 0; i < 300; i++) {
      let x = r() * W, y = r() * H;
      g.strokeStyle = P[Math.floor(r() * 4)];
      g.globalAlpha = 0.7;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 46; k++) {
        const a = Math.sin(x * 0.006 + seed.length) * 3 + Math.cos(y * 0.007) * 3;
        x += Math.cos(a) * 5;
        y += Math.sin(a) * 5;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  } else if (style === "blobs") {
    for (let i = 0; i < 9; i++) {
      const x = r() * W, y = r() * H, rad = W * (0.14 + r() * 0.22);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, P[Math.floor(r() * 4)]);
      gr.addColorStop(1, "transparent");
      g.globalAlpha = 0.9;
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, rad, 0, 7);
      g.fill();
    }
  } else if (style === "grid") {
    const n = 12, w = W / n, h = H / Math.round((n * H) / W);
    g.globalAlpha = 1;
    for (let y = 0; y < H; y += h) {
      for (let x = 0; x < W; x += w) {
        if (r() < 0.25) continue;
        g.fillStyle = P[Math.floor(r() * 4)];
        const s = r();
        if (s < 0.5) {
          g.beginPath();
          g.roundRect(x + 3, y + 3, w - 6, h - 6, 8);
          g.fill();
        } else {
          g.beginPath();
          g.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2 - 3, 0, 7);
          g.fill();
        }
      }
    }
  } else {
    g.lineWidth = 6;
    const cx = W * (0.3 + r() * 0.4), cy = H * (0.3 + r() * 0.4);
    for (let i = 1; i < 22; i++) {
      g.strokeStyle = P[i % 4];
      g.globalAlpha = 0.9;
      g.beginPath();
      g.arc(cx + Math.sin(i + r()) * 8, cy + Math.cos(i) * 8, i * W * 0.03, 0, 7);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}

const FALLBACK_PROJECTS = [
  { title: "Neon Atlas", description: "Interactive map story", style: "flow", palette: "aurora", year: "2026", tags: ["WebGL", "Data"] },
  { title: "Pulse", description: "Live music visualiser", style: "rings", palette: "ember", year: "2026", tags: ["Audio", "Canvas"] },
  { title: "Tidepool", description: "Brand identity system", style: "blobs", palette: "tide", year: "2025", tags: ["Identity", "Motion"] },
  { title: "Gridwork", description: "Design system and docs", style: "grid", palette: "aurora", year: "2025", tags: ["Systems", "A11y"] },
  { title: "Lumen", description: "Product launch microsite", style: "flow", palette: "ember", year: "2025", tags: ["3D", "Launch"] },
  { title: "Kiln", description: "Ceramics studio shop", style: "blobs", palette: "aurora", year: "2024", tags: ["Commerce", "Brand"] },
];
const FALLBACK_MARQUEE = ["3D & WebGL", "Brand & logos", "Motion", "Design systems", "Generative art", "Playful launches"];

function renderProjects(projects) {
  const grid = $("workGrid");
  grid.replaceChildren();
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  projects.forEach((proj, i) => {
    const w = document.createElement("article");
    w.className = "proj";
    const inn = document.createElement("div");
    inn.className = "in";
    const cv = document.createElement("canvas");
    cv.width = 900;
    cv.height = 560;
    art(cv, "cover" + i + proj.title, proj.style, proj.palette);
    const yr = document.createElement("span");
    yr.className = "yr";
    yr.textContent = proj.year;
    const meta = document.createElement("div");
    meta.className = "meta";
    const l = document.createElement("div");
    const h = document.createElement("h3");
    h.textContent = proj.title;
    const pp = document.createElement("p");
    pp.textContent = proj.description;
    l.append(h, pp);
    const tg = document.createElement("div");
    tg.className = "tags";
    (proj.tags || []).forEach((x) => {
      const sp = document.createElement("span");
      sp.textContent = x;
      tg.append(sp);
    });
    meta.append(l, tg);
    inn.append(cv, yr, meta);
    w.append(inn);
    grid.append(w);
    if (!calm) {
      inn.addEventListener("pointermove", (e) => {
        const r = inn.getBoundingClientRect();
        inn.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 8 + "deg");
        inn.style.setProperty("--rx", (-((e.clientY - r.top) / r.height - 0.5)) * 6 + "deg");
      });
      inn.addEventListener("pointerleave", () => {
        inn.style.setProperty("--ry", "0deg");
        inn.style.setProperty("--rx", "0deg");
      });
    }
  });
}

function fillMarquee(words) {
  const t = $("marq");
  t.replaceChildren();
  const list = words?.length ? words : FALLBACK_MARQUEE;
  for (let k = 0; k < 4; k++) {
    list.forEach((w) => {
      const s = document.createElement("span");
      s.textContent = w;
      t.append(s);
    });
  }
}

function applySite(site) {
  if (site.email) $("mailTxt").textContent = site.email;
  const stats = document.querySelectorAll("#about .stat");
  (site.stats || []).forEach((s, i) => {
    const el = stats[i];
    if (!el) return;
    el.querySelector("b").textContent = s.value;
    el.querySelector("span").textContent = s.label;
  });
  fillMarquee(site.marquee);
  renderProjects(site.projects?.length ? site.projects : FALLBACK_PROJECTS);
}

applySite({ marquee: FALLBACK_MARQUEE, projects: FALLBACK_PROJECTS });
fetch("/api/site")
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error("site"))))
  .then(applySite)
  .catch(() => {});

/* ---------- nav highlight + contact brief ---------- */
(() => {
  const links = [...document.querySelectorAll(".links a")];
  const secs = links.map((a) => document.querySelector(a.getAttribute("href")));
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a, i) => a.classList.toggle("on", secs[i] === e.target));
    }),
    { rootMargin: "-45% 0px -50% 0px" },
  );
  secs.forEach((s) => s && io.observe(s));

  let text = "";
  const copy = async (value, btn, label) => {
    try {
      await navigator.clipboard.writeText(value);
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Select and copy";
    }
    setTimeout(() => {
      btn.textContent = label;
    }, 1800);
  };
  $("mailCopy").onclick = (e) => copy($("mailTxt").textContent, e.target, "Copy");

  const status = $("bfStatus");
  const sendBtn = $("bfSend");
  $("briefForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      name: $("bfName").value.trim(),
      email: $("bfMail").value.trim(),
      type: $("bfType").value,
      timeline: $("bfTime").value,
      message: $("bfMsg").value.trim(),
    };
    status.className = "bf-status";
    status.textContent = "";
    sendBtn.disabled = true;
    const prev = sendBtn.textContent;
    sendBtn.textContent = "Sending…";
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        status.classList.add("bad");
        status.textContent = data.error || "Could not send the brief.";
        return;
      }
      text = data.brief || "";
      const o = $("bfOut");
      o.hidden = false;
      o.textContent = text;
      $("bfCopy").disabled = false;
      status.classList.add("ok");
      status.textContent = data.message || "Brief received.";
    } catch {
      status.classList.add("bad");
      status.textContent = "Network error. Check that the server is running and try again.";
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = prev === "Sending…" ? "Send brief" : prev;
    }
  });
  $("bfCopy").onclick = (e) => copy(text, e.target, "Copy brief");
})();

/* ---------- 3D hero ---------- */
const SKY = { cx: -1, cy: -1 };
addEventListener("pointermove", (e) => {
  SKY.cx = e.clientX;
  SKY.cy = e.clientY;
}, { passive: true });
(function () {
  const cv = $("stage3d"), hero = $("hero");
  if (!window.THREE) return;
  let R;
  try {
    R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  } catch {
    return;
  }
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, k0 = calm ? 0.2 : 1;
  const V3 = THREE.Vector3, TAU = Math.PI * 2, now = () => performance.now();
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  C.position.set(0, 0, 15);
  S.add(new THREE.HemisphereLight(0xffffff, 0xb9a8ff, 1.05));
  const key = new THREE.DirectionalLight(0xffffff, 1.15);
  key.position.set(5, 7, 9);
  S.add(key);
  const rim = new THREE.DirectionalLight(0xff9ec4, 0.9);
  rim.position.set(-7, 3, -5);
  S.add(rim);
  const gradTex = (st) => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 128;
    const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 128);
    st.forEach((s, i) => gr.addColorStop(i / (st.length - 1), s));
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  };
  const MG = (st, r = 0.5, m = 0.02) => new THREE.MeshStandardMaterial({ map: gradTex(st), roughness: r, metalness: m });
  const add = (p, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    p.add(m);
    return m;
  };
  const sph = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
  const sprTex = (draw) => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    draw(c.getContext("2d"));
    return new THREE.CanvasTexture(c);
  };
  const star = (r, mat) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 4, rr = i % 2 ? r * 0.38 : r;
      sh[i ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: r * 0.35, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 3 });
    g.translate(0, 0, -r * 0.17);
    return new THREE.Mesh(g, mat);
  };
  const suit = MG(["#ffffff", "#f3edff", "#d9ccff"], 0.5), lav = MG(["#eee8ff", "#b8a6ff"], 0.55), coral = MG(["#ffa3bb", "#ff6b92"], 0.45), sun = MG(["#ffe27a", "#ffb020"], 0.4), glass = MG(["#3a3280", "#15122f"], 0.1, 0.5);
  const mint = new THREE.MeshBasicMaterial({ color: 0x6ff0cb }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bot = new THREE.Group(), fl = new THREE.Group();
  S.add(bot);
  bot.add(fl);
  const head = new THREE.Group();
  head.position.y = 0.6;
  fl.add(head);
  add(head, sph(1, 40, 32), suit).scale.set(1.1, 0.95, 1);
  add(head, sph(0.82, 32, 24), glass, 0, 0.02, 0.6).scale.set(1, 0.74, 0.52);
  const spiralT = sprTex((g) => {
    g.strokeStyle = "#6ff0cb";
    g.lineWidth = 11;
    g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const a = i * 0.17, r = 4 + i * 0.43;
      const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  });
  const eyes = [];
  [-1, 1].forEach((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.33, 0.06, 0.96);
    head.add(g);
    const open = add(g, sph(0.17, 20, 16), mint);
    open.scale.set(1, 1.3, 0.5);
    const hl = add(g, sph(0.045, 10, 8), white, 0.05, 0.09, 0.1);
    const happy = add(g, new THREE.TorusGeometry(0.13, 0.04, 8, 20, Math.PI), mint, 0, -0.04, 0.02);
    const closed = add(g, new THREE.TorusGeometry(0.12, 0.035, 8, 20, Math.PI), mint, 0, 0.06, 0.02);
    closed.rotation.z = Math.PI;
    const flat = add(g, new THREE.BoxGeometry(0.3, 0.05, 0.03), mint);
    const spiral = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshBasicMaterial({ map: spiralT, transparent: true, depthWrite: false }));
    spiral.position.z = 0.05;
    g.add(spiral);
    eyes.push({ g, open, hl, happy, closed, flat, spiral });
  });
  const mouthG = new THREE.Group();
  mouthG.position.set(0, -0.12, 0.99);
  head.add(mouthG);
  const mSmile = add(mouthG, new THREE.TorusGeometry(0.14, 0.022, 8, 24, Math.PI), mint);
  mSmile.rotation.z = Math.PI;
  const mFrown = add(mouthG, new THREE.TorusGeometry(0.12, 0.022, 8, 24, Math.PI), mint, 0, -0.12, 0);
  const mO = add(mouthG, sph(0.075, 14, 12), new THREE.MeshBasicMaterial({ color: 0xff6f93 }));
  mO.scale.set(1, 1.2, 0.4);
  const cheeks = [];
  [-0.58, 0.58].forEach((x) => {
    cheeks.push(add(head, sph(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff9fbd, transparent: true, opacity: 0.85 }), x, -0.14, 0.9));
    const e = add(head, new THREE.CylinderGeometry(0.23, 0.23, 0.18, 24), coral, x * 1.9, 0, 0);
    e.rotation.z = Math.PI / 2;
  });
  const ant = new THREE.Group();
  ant.position.y = 0.9;
  head.add(ant);
  add(ant, new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), suit, 0, 0.2, 0);
  add(ant, sph(0.11, 16, 12), sun, 0, 0.47, 0);
  const nr = add(head, new THREE.TorusGeometry(0.56, 0.07, 10, 40), coral, 0, -0.8, 0);
  nr.rotation.x = Math.PI / 2;
  const dz = new THREE.Group();
  dz.position.y = 1.15;
  dz.visible = false;
  head.add(dz);
  for (let i = 0; i < 4; i++) {
    const s = star(0.2, MG(["#ffe27a", "#ffb020"], 0.4));
    s.position.set(Math.cos(i * 1.571) * 0.95, 0, Math.sin(i * 1.571) * 0.95);
    dz.add(s);
  }
  add(fl, sph(0.72, 32, 24), suit, 0, -0.78, 0).scale.set(0.95, 1.05, 0.85);
  add(fl, new THREE.CylinderGeometry(0.19, 0.19, 0.06, 24), sun, 0, -0.72, 0.62).rotation.x = Math.PI / 2;
  add(fl, sph(0.52, 24, 18), lav, 0, -0.7, -0.6).scale.set(1, 1.1, 0.5);
  const arm = (s) => {
    const p = new THREE.Group();
    p.position.set(s * 0.78, -0.5, 0);
    fl.add(p);
    add(p, new THREE.CylinderGeometry(0.12, 0.12, 0.5, 14), suit, 0, -0.25, 0);
    add(p, sph(0.17, 16, 12), suit, 0, -0.56, 0);
    add(p, sph(0.13, 12, 10), suit, 0, 0, 0);
    return p;
  };
  const armR = arm(1), armL = arm(-1);
  [-0.3, 0.3].forEach((x) => {
    add(fl, new THREE.CylinderGeometry(0.18, 0.16, 0.5, 16), suit, x, -1.5, 0.02);
    add(fl, sph(0.24, 16, 12), coral, x, -1.82, 0.08).scale.set(1, 0.7, 1.25);
  });
  let faceKey = "";
  function setFace(eye, mouth, blush, big) {
    const k = eye + mouth + blush + big;
    if (k === faceKey) return;
    faceKey = k;
    eyes.forEach((e) => {
      e.open.visible = e.hl.visible = eye === "open";
      e.open.scale.set(big ? 1.25 : 1, big ? 1.7 : 1.3, 0.5);
      e.happy.visible = eye === "happy";
      e.closed.visible = eye === "closed";
      e.flat.visible = eye === "flat";
      e.spiral.visible = eye === "spiral";
    });
    mSmile.visible = mouth === "smile";
    mFrown.visible = mouth === "frown";
    mO.visible = mouth === "o";
    cheeks.forEach((c) => c.scale.set(blush, blush * 0.7, 0.4));
  }
  const heartT = sprTex((g) => {
    const gr = g.createLinearGradient(0, 20, 0, 110);
    gr.addColorStop(0, "#ff9ab5");
    gr.addColorStop(1, "#ff4f81");
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(64, 108);
    g.bezierCurveTo(8, 70, 18, 18, 64, 44);
    g.bezierCurveTo(110, 18, 120, 70, 64, 108);
    g.fill();
  });
  const letterT = (ch, a, b) => sprTex((g) => {
    g.font = "700 104px Fredoka,Trebuchet MS,sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 12;
    g.strokeStyle = "#fff";
    g.strokeText(ch, 64, 70);
    const gr = g.createLinearGradient(0, 20, 0, 110);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    g.fillStyle = gr;
    g.fillText(ch, 64, 70);
  });
  const zT = letterT("Z", "#7b6cff", "#5db9ff"), bangT = letterT("!", "#ffc933", "#ff7a45");
  const fx = [];
  function spr(tex, pos, vel, size, life, grow) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    s.renderOrder = 10;
    s.position.copy(pos);
    s.scale.set(size, size, 1);
    S.add(s);
    fx.push({ s, v: vel, t: 0, life, size, grow: grow || 0 });
  }
  const hp = new V3();
  const headPos = () => head.getWorldPosition(hp).clone();
  function hearts(n) {
    for (let i = 0; i < n; i++) {
      const p = headPos();
      p.x += (Math.random() - 0.5) * 1.4;
      p.y += 0.9 + Math.random() * 0.4;
      p.z += 1;
      spr(heartT, p, new V3((Math.random() - 0.5) * 0.01, 0.018 + Math.random() * 0.01, 0), 0.55 + Math.random() * 0.4, 1500 + Math.random() * 600, 0.3);
    }
  }
  const zzz = () => {
    const p = headPos();
    p.x += 0.8;
    p.y += 0.9;
    p.z += 1;
    spr(zT, p, new V3(0.012, 0.012, 0), 0.5, 2400, 0.8);
  };
  const items = [];
  const prop = (obj, spin, amp, sp) => {
    S.add(obj);
    const o = { m: obj, spin, amp, sp, ph: Math.random() * 6, home: new V3(), off: new V3() };
    items.push(o);
    return o;
  };
  const saturn = new THREE.Group();
  add(saturn, sph(0.8), MG(["#ffd27a", "#ff8fa8", "#b79bff"], 0.5));
  const rg = add(saturn, new THREE.TorusGeometry(1.35, 0.11, 12, 60), MG(["#d4caff", "#ff9ec4"], 0.5));
  rg.rotation.x = 1.2;
  saturn.rotation.z = 0.4;
  const earthTex = (() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d"), r = rnd("pastel-earth"), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#8fd3ff");
    gr.addColorStop(1, "#5aa7ff");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 40; i++) {
      const x = r() * 512, y = 30 + r() * 196, rad = 14 + r() * 32;
      g.fillStyle = r() < 0.3 ? "#ffe08a" : "#4fdcb4";
      g.beginPath();
      for (let k = 0; k < 9; k++) {
        const q = (k / 9) * 6.283, rr = rad * (0.55 + r() * 0.6);
        g.lineTo(x + Math.cos(q) * rr * 1.3, y + Math.sin(q) * rr * 0.8);
      }
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 0.5;
    g.fillStyle = "#fff";
    for (let i = 0; i < 40; i++) {
      g.beginPath();
      g.ellipse(r() * 512, r() * 256, 10 + r() * 36, 3 + r() * 6, r() * 0.6, 0, 7);
      g.fill();
    }
    return new THREE.CanvasTexture(c);
  })();
  const earth = new THREE.Group();
  add(earth, sph(0.68), new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.6 }));
  const mg = new THREE.Group();
  mg.rotation.x = 0.5;
  earth.add(mg);
  add(mg, sph(0.17), MG(["#ffffff", "#e6dcff"], 0.6)).position.x = 1.05;
  const donut = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.22, 18, 40), MG(["#3fd9ae", "#5db9ff"], 0.45));
  const bubble = (r, st) => new THREE.Mesh(sph(r, 24, 18), MG(st, 0.35, 0.05));
  const P = {
    saturn: prop(saturn, 0.004, 0.18, 0.0007),
    earth: prop(earth, 0.006, 0.15, 0.0009),
    donut: prop(donut, 0.012, 0.2, 0.0011),
    s1: prop(star(0.5, MG(["#ffe27a", "#ffb020"], 0.4)), 0.01, 0.22, 0.0012),
    s2: prop(star(0.34, MG(["#ff9ec4", "#ff6b92"], 0.4)), 0.014, 0.2, 0.0013),
    s3: prop(star(0.28, MG(["#b9a8ff", "#7b6cff"], 0.4)), 0.012, 0.2, 0.001),
    s4: prop(star(0.4, MG(["#7ff0cf", "#3fd9ae"], 0.4)), 0.01, 0.18, 0.0009),
    b1: prop(bubble(0.28, ["#9fd8ff", "#5db9ff"]), 0, 0.25, 0.0014),
    b2: prop(bubble(0.2, ["#ffb3cc", "#ff7a9c"]), 0, 0.22, 0.0012),
    b3: prop(bubble(0.34, ["#ffe27a", "#ffb84d"]), 0, 0.2, 0.001),
  };
  const orb = new THREE.Mesh(sph(0.24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.15 }));
  S.add(orb);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 10, 48), new THREE.MeshBasicMaterial({ color: 0xff7a9c }));
  S.add(ring);
  let hw = 6, hh = 4.7, wide = true, base = 1;
  const home = new V3();
  function layout() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h, false);
    C.aspect = w / h;
    C.updateProjectionMatrix();
    hh = Math.tan((C.fov * Math.PI) / 360) * C.position.z;
    hw = hh * C.aspect;
    wide = C.aspect > 1.15;
    const set = (o, x, y, z) => o.home.set(x * hw, y * hh, z);
    base = wide ? Math.min(1.05, hh / 4.5) : Math.min(0.82, hw / 3.4);
    home.copy(wide ? new V3(hw * 0.5, -hh * 0.06, 0) : new V3(0, -hh * 0.3, 0));
    if (wide) {
      set(P.saturn, 0.84, 0.6, -1.5);
      set(P.earth, 0.2, 0.62, -1);
      set(P.donut, 0.9, -0.68, -0.5);
      set(P.s1, 0.3, -0.7, 0);
      set(P.s2, 0.1, 0.2, -1);
      set(P.s3, 0.96, 0.1, -2);
      set(P.s4, 0.66, 0.82, -1);
      set(P.b1, 0.74, -0.5, 1);
      set(P.b2, 0.28, 0.1, 1);
      set(P.b3, 0.16, -0.4, 0);
    } else {
      set(P.saturn, 0.7, -0.05, -1.5);
      set(P.earth, -0.62, -0.25, -1);
      set(P.donut, 0.8, -0.78, -0.5);
      set(P.s1, -0.1, -0.82, 0);
      set(P.s2, -0.8, -0.7, -1);
      set(P.s3, 0.9, -0.3, -2);
      set(P.s4, 0.2, -0.15, -1);
      set(P.b1, -0.7, -0.05, 1);
      set(P.b2, 0.4, -0.88, 1);
      set(P.b3, -0.35, -0.45, 0);
    }
    const sc = wide ? 1 : 0.8;
    items.forEach((o) => o.m.scale.setScalar(sc));
  }
  addEventListener("resize", layout);
  if (window.ResizeObserver) new ResizeObserver(layout).observe(cv);
  layout();
  let st = "idle", stT = now(), stDur = 0, lastAct = now(), tool = "pat", hits = [], pet = 0, pendSulk = false, sq = 0, sqv = 0, kick = new V3(), kv = new V3(), kt = 0, ktv = 0, zAt = 0, hAt = 0;
  let yaw = 0, vy = 0, pitch = 0, vp = 0, drag = false, lx = 0, ly = 0, moved = 0, released = 0, vis = true;
  const moods = { idle: "awake", happy: "happy", dizzy: "dizzy", sleep: "asleep", sulk: "sulking", wake: "startled" };
  const say = (t) => { $("sayTxt").textContent = t; };
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const L = {
    pat: ["Hehe, that feels nice!", "Mmm, head pats. Best invention.", "Beep boop... I mean, purr.", "More, please!"],
    slap: ["Ow! Rude!", "Hey! What was that for?", "Oof, my antenna!"],
    punch: ["OOF! The room is spinning...", "My circuits! Ow ow ow.", "Why would you do that?!"],
  };
  function setState(s, dur, txt) {
    st = s;
    stT = now();
    stDur = dur;
    $("moodTxt").textContent = moods[s];
    if (txt) say(txt);
    $("tSleep").textContent = s === "sleep" ? "Wake" : "Sleep";
  }
  function act(kind, dirX) {
    lastAct = now();
    if (st === "sleep") {
      setState("wake", 1100, "Huh?! I was awake. Totally.");
      sqv = 0.1;
      const p = headPos();
      p.y += 1.2;
      p.z += 1;
      spr(bangT, p, new V3(0, 0.006, 0), 0.9, 1000, 0.2);
      return;
    }
    if (st === "sulk") {
      if (kind === "pat") {
        setState("happy", 2600, "...okay. I forgive you. Keep patting.");
        sqv = 0.08;
        hearts(5);
      }
      return;
    }
    if (kind === "pat") {
      setState("happy", 2400, pick(L.pat));
      sqv = 0.09;
      hearts(4);
      return;
    }
    hits = hits.filter((h) => now() - h < 12000);
    hits.push(now());
    if (kind === "slap") {
      setState("dizzy", 3200, pick(L.slap));
      vy += dirX * 0.55;
      kv.x += dirX * 0.3;
      ktv += dirX * 0.05;
      sqv = 0.12;
    } else {
      setState("dizzy", 4800, pick(L.punch));
      vy += dirX * 0.35;
      kv.set(dirX * 0.4, 0.18, -0.7);
      vp += -0.14;
      sqv = 0.2;
    }
    if (hits.length >= 3) {
      hits = [];
      pendSulk = true;
    }
  }
  const ray = new THREE.Raycaster(), tgt = new V3(2, 0, 1.5);
  const hit = (cx, cy) => {
    const r = cv.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -(((cy - r.top) / r.height) * 2 - 1)), C);
    return ray.intersectObject(bot, true)[0];
  };
  const isHead = (o) => {
    while (o) {
      if (o === head) return true;
      o = o.parent;
    }
    return false;
  };
  function toWorld() {
    if (SKY.cx < 0) return;
    const r = cv.getBoundingClientRect(), nx = ((SKY.cx - r.left) / r.width) * 2 - 1, ny = -(((SKY.cy - r.top) / r.height) * 2 - 1);
    const v = new V3(nx, ny, 0.5).unproject(C), d = v.sub(C.position).normalize();
    tgt.copy(C.position).addScaledVector(d, (1.5 - C.position.z) / d.z);
  }
  let mv = 0;
  cv.addEventListener("pointerdown", (e) => {
    drag = true;
    moved = 0;
    lx = e.clientX;
    ly = e.clientY;
    window.__drag = 0;
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener("pointermove", (e) => {
    if (drag) {
      const dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      window.__drag = moved;
      if (moved > 6) {
        yaw += dx * 0.013;
        vy = dx * 0.013;
        pitch += dy * 0.011;
        vp = dy * 0.011;
      }
      return;
    }
    if (tool !== "pat" || st === "sleep" || st === "dizzy" || st === "sulk" || ++mv % 3) return;
    const h = hit(e.clientX, e.clientY);
    if (h && isHead(h.object)) {
      pet += 1;
      if (pet % 4 === 0) hearts(1);
      if (pet > 9 && st === "idle") {
        pet = 0;
        act("pat");
      }
    }
  });
  cv.addEventListener("pointerup", (e) => {
    drag = false;
    released = now();
    lastAct = now();
    if (moved < 7) {
      const h = hit(e.clientX, e.clientY);
      if (h) {
        const dx = Math.sign(bot.position.x - h.point.x) || (Math.random() < 0.5 ? -1 : 1);
        act(tool, dx);
      }
    }
  });
  cv.addEventListener("pointercancel", () => {
    drag = false;
    released = now();
  });
  addEventListener("pointerdown", () => { lastAct = now(); });
  const ringCol = { pat: 0xff7a9c, slap: 0xffa133, punch: 0xff4f6e };
  const tb = { pat: $("tPat"), slap: $("tSlap"), punch: $("tPunch") };
  Object.keys(tb).forEach((k) => {
    tb[k].onclick = () => {
      tool = k;
      Object.keys(tb).forEach((j) => tb[j].setAttribute("aria-pressed", j === k));
      ring.material.color.setHex(ringCol[k]);
      lastAct = now();
      if (st === "idle") say(k === "pat" ? "Pat mode. Stroke my head, or click me." : k === "slap" ? "Slap mode. Gently, please..." : "Punch mode?! You monster.");
    };
  });
  $("tSleep").onclick = () => {
    lastAct = now();
    if (st === "sleep") act("pat");
    else setState("sleep", 1e12, "Zzz... five more minutes...");
  };
  new IntersectionObserver((a) => { vis = a[0].isIntersecting; }).observe(hero);
  const tmp = new V3();
  let last = now();
  (function tick(t) {
    requestAnimationFrame(tick);
    if (!vis) {
      last = now();
      return;
    }
    const n = now(), dt = Math.min(50, n - last);
    last = n;
    const tt = n - stT;
    toWorld();
    orb.position.lerp(tgt, 0.2);
    ring.position.copy(orb.position);
    ring.rotation.x = t * 0.002;
    ring.rotation.y = t * 0.0013;
    if (st === "idle" && n - lastAct > 15000) setState("sleep", 1e12, "Zzz... five more minutes...");
    if (tt > stDur) {
      if (st === "dizzy") {
        if (pendSulk) {
          pendSulk = false;
          setState("sulk", 5500, "Hmph. I'm not talking to you.");
        } else setState("idle", 0, "Okay... I'm okay. Be nice!");
        lastAct = n;
      } else if (st === "happy" || st === "wake") {
        setState("idle", 0, "Anything else?");
        lastAct = n;
      } else if (st === "sulk") {
        setState("idle", 0, "...Truce?");
        lastAct = n;
      }
    }
    const r = cv.getBoundingClientRect();
    const dx = SKY.cx < 0 ? 0 : Math.max(-1, Math.min(1, (SKY.cx - (r.left + r.width * (wide ? 0.62 : 0.5))) / (innerWidth * 0.5)));
    const dy = SKY.cy < 0 ? 0 : Math.max(-1, Math.min(1, (SKY.cy - (r.top + r.height * 0.5)) / (innerHeight * 0.5)));
    let eye = "open", mouth = "smile", blush = 1, big = false, flY = 0, flX = Math.sin(t * 0.0007) * 0.15, flRz = Math.sin(t * 0.001) * 0.06, aR = 2.35 + Math.sin(t * 0.0055) * 0.3, aL = -0.5 + Math.sin(t * 0.002 + 1) * 0.1, antZ = Math.sin(t * 0.003) * 0.2, hz = 0, hx = dy * 0.12, hy = Math.abs(yaw) < 0.8 ? dx * 0.25 : 0, bobA = 0.2;
    if (st === "idle" && t % 4200 < 130) eye = "closed";
    if (st === "happy") {
      eye = "happy";
      blush = 1.7;
      flY = Math.abs(Math.sin(tt * 0.011)) * 0.4;
      flRz = Math.sin(tt * 0.012) * 0.14;
      aR = 2.7 + Math.sin(tt * 0.02) * 0.35;
      aL = -2.7 - Math.sin(tt * 0.02) * 0.35;
      antZ = Math.sin(tt * 0.02) * 0.45;
      if (n - hAt > 220) {
        hAt = n;
        hearts(1);
      }
    } else if (st === "dizzy") {
      eye = "spiral";
      mouth = "o";
      flX = Math.sin(tt * 0.005) * 0.4;
      flRz = Math.sin(tt * 0.006) * 0.22;
      hz = Math.sin(tt * 0.007) * 0.28;
      aR = 1.2 + Math.sin(tt * 0.008) * 0.5;
      aL = -1.2 - Math.sin(tt * 0.008 + 1) * 0.5;
      antZ = Math.sin(tt * 0.01) * 0.5;
    } else if (st === "sleep") {
      eye = "closed";
      mouth = "o";
      blush = 1.2;
      flY = -0.45;
      bobA = 0.06;
      flX = 0;
      flRz = 0.05;
      hz = 0.32;
      hx = 0.3;
      hy = 0;
      aR = 0.25;
      aL = -0.25;
      antZ = 0.9;
      if (n - zAt > 1100) {
        zAt = n;
        zzz();
      }
    } else if (st === "wake") {
      big = true;
      mouth = "o";
      flY = Math.max(0, 0.55 * (1 - tt / 500));
      aR = 2.8;
      aL = -2.8;
      antZ = Math.sin(tt * 0.03) * 0.5;
      hy = 0;
    } else if (st === "sulk") {
      eye = "flat";
      mouth = "frown";
      blush = 0.6;
      flY = -0.1;
      aR = 0.9;
      aL = -0.9;
      antZ = 0.6;
      hy = 0;
    }
    setFace(eye, mouth, blush, big);
    dz.visible = st === "dizzy";
    dz.rotation.y += 0.09;
    eyes.forEach((e) => { if (st === "dizzy") e.spiral.rotation.z -= 0.14; });
    if (!drag) {
      yaw += vy;
      vy *= 0.93;
      pitch += vp;
      vp *= 0.93;
      if (n - released > 2200 || !released || st === "sulk") {
        const tg = st === "sulk" ? Math.PI : dx * 0.5;
        yaw -= TAU * Math.round((yaw - tg) / TAU);
        yaw += (tg - yaw) * 0.05;
        pitch -= TAU * Math.round(pitch / TAU);
        pitch += (dy * 0.15 - pitch) * 0.05;
      }
    }
    sqv += -sq * 0.18;
    sqv *= 0.82;
    sq += sqv;
    kv.addScaledVector(kick, -0.06);
    kv.multiplyScalar(0.88);
    kick.add(kv);
    ktv += -kt * 0.1;
    ktv *= 0.85;
    kt += ktv;
    bot.position.copy(home).add(kick);
    bot.rotation.set(pitch, yaw, kt);
    const br = st === "sleep" ? 1 + Math.sin(t * 0.002) * 0.035 : 1;
    fl.scale.set(base * (1 + sq * 0.3), base * (1 - sq * 0.4) * br, base * (1 + sq * 0.3));
    fl.position.set(flX * base * k0, (Math.sin(t * 0.0015) * bobA * k0 + flY) * base, 0);
    fl.rotation.z = flRz * k0;
    head.rotation.set(hx, hy * (st === "dizzy" ? 0 : 1), hz);
    ant.rotation.z = antZ * k0;
    armR.rotation.z = aR;
    armL.rotation.z = aL;
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      f.t += dt;
      f.s.position.addScaledVector(f.v, dt / 16);
      const u = f.t / f.life;
      f.s.material.opacity = Math.max(0, 1 - u * u);
      const s = f.size * (1 + f.grow * u);
      f.s.scale.set(s, s, 1);
      if (u >= 1) {
        S.remove(f.s);
        f.s.material.dispose();
        fx.splice(i, 1);
      }
    }
    items.forEach((o) => {
      const m = o.m;
      tmp.copy(o.home).add(o.off);
      const d = tmp.clone().sub(orb.position);
      d.z = 0;
      const len = d.length();
      if (len < 2.4) o.off.addScaledVector(d.normalize(), (2.4 - len) * 0.045);
      o.off.multiplyScalar(0.95);
      m.position.set(o.home.x + o.off.x, o.home.y + o.off.y + Math.sin(t * o.sp * 6 + o.ph) * o.amp * k0, o.home.z + o.off.z);
      m.rotation.y += o.spin * k0;
      if (m !== P.saturn.m) m.rotation.x += o.spin * 0.6 * k0;
    });
    mg.rotation.y += 0.02 * k0;
    R.render(S, C);
  })(0);
})();

/* ---------- tabs ---------- */
document.querySelectorAll(".tab").forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll(".tab").forEach((x) => x.setAttribute("aria-selected", x === b));
    document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.dataset.p !== b.dataset.t; });
    if (b.dataset.t === "vid") startVid();
  };
});

/* ---------- logo maker ---------- */
const lg = { cv: $("lgCv") };
function shapePath(g, kind, cx, cy, r) {
  g.beginPath();
  if (kind === "circle" || kind === "ring") g.arc(cx, cy, r, 0, 7);
  else if (kind === "hexagon") {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath();
  } else if (kind === "diamond") {
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r, cy);
    g.lineTo(cx, cy + r);
    g.lineTo(cx - r, cy);
    g.closePath();
  } else g.roundRect(cx - r, cy - r, r * 2, r * 2, r * 0.4);
}
function drawLogo() {
  const g = lg.cv.getContext("2d"), W = 640, name = $("lgName").value || "Brand", kind = $("lgShape").value, A = $("lgA").value, B = $("lgB").value;
  g.fillStyle = $("lgBg").value;
  g.fillRect(0, 0, W, W);
  shapePath(g, kind, W / 2, 250, 150);
  if (kind === "ring") {
    g.strokeStyle = A;
    g.lineWidth = 28;
    g.stroke();
  } else {
    g.fillStyle = A;
    g.fill();
  }
  g.fillStyle = kind === "ring" ? A : B;
  g.font = '800 150px "Bricolage Grotesque",sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  const initial = (name.trim()[0] || "B").toUpperCase();
  g.fillText(initial, W / 2, 256);
  let fs = 64;
  g.font = `700 ${fs}px "Bricolage Grotesque",sans-serif`;
  while (g.measureText(name).width > W - 80 && fs > 20) {
    fs -= 2;
    g.font = `700 ${fs}px "Bricolage Grotesque",sans-serif`;
  }
  g.fillStyle = B;
  g.fillText(name, W / 2, 500);
}
function logoSvg() {
  const name = $("lgName").value || "Brand", k = $("lgShape").value, A = $("lgA").value, B = $("lgB").value;
  const esc = (s) => s.replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  let sh;
  if (k === "circle") sh = `<circle cx="320" cy="250" r="150" fill="${A}"/>`;
  else if (k === "ring") sh = `<circle cx="320" cy="250" r="150" fill="none" stroke="${A}" stroke-width="28"/>`;
  else if (k === "hexagon") {
    const p = [...Array(6)].map((_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return (320 + Math.cos(a) * 150).toFixed(1) + "," + (250 + Math.sin(a) * 150).toFixed(1);
    }).join(" ");
    sh = `<polygon points="${p}" fill="${A}"/>`;
  } else if (k === "diamond") sh = `<polygon points="320,100 470,250 320,400 170,250" fill="${A}"/>`;
  else sh = `<rect x="170" y="100" width="300" height="300" rx="60" fill="${A}"/>`;
  const initial = esc((name.trim()[0] || "B").toUpperCase());
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><rect width="640" height="640" fill="${$("lgBg").value}"/>${sh}<text x="320" y="256" font-family="sans-serif" font-weight="800" font-size="150" text-anchor="middle" dominant-baseline="central" fill="${k === "ring" ? A : B}">${initial}</text><text x="320" y="500" font-family="sans-serif" font-weight="700" font-size="56" text-anchor="middle" dominant-baseline="central" fill="${B}">${esc(name)}</text></svg>`;
}
["lgName", "lgShape", "lgA", "lgB", "lgBg"].forEach((id) => $(id).addEventListener("input", drawLogo));
$("lgRand").onclick = () => {
  const h = () => "#" + [...Array(3)].map(() => ((80 + Math.random() * 160) | 0).toString(16).padStart(2, "0")).join("");
  $("lgA").value = h();
  $("lgBg").value = "#101018";
  $("lgB").value = "#ffffff";
  const o = $("lgShape").options;
  $("lgShape").selectedIndex = (Math.random() * o.length) | 0;
  drawLogo();
};
$("lgPng").onclick = async () => save("logo.png", await toBlob(lg.cv));
$("lgSvg").onclick = () => save("logo.svg", logoSvg());
(document.fonts ? document.fonts.ready : Promise.resolve()).then(drawLogo);
drawLogo();

/* ---------- image generator ---------- */
const ig = () => art($("igCv"), $("igSeed").value || "seed", $("igStyle").value, $("igPal").value);
$("igGen").onclick = ig;
["igStyle", "igPal"].forEach((id) => { $(id).onchange = ig; });
$("igRand").onclick = () => {
  $("igSeed").value = Math.random().toString(36).slice(2, 9);
  ig();
};
$("igDl").onclick = async () => save("generated.png", await toBlob($("igCv")));
ig();

/* ---------- load image into canvas ---------- */
function loadInto(file, cv, max = 900) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      cv.width = Math.round(img.width * s);
      cv.height = Math.round(img.height * s);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      res();
    };
    img.src = URL.createObjectURL(file);
  });
}

/* ---------- background remover ---------- */
const bg = { cv: $("bgCv"), src: null };
$("bgFile").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  await loadInto(f, bg.cv);
  bg.src = bg.cv.getContext("2d").getImageData(0, 0, bg.cv.width, bg.cv.height);
  $("bgRun").disabled = false;
  $("bgDl").disabled = true;
};
$("bgTol").oninput = () => { $("bgTv").textContent = $("bgTol").value; };
$("bgSoft").oninput = () => { $("bgSv").textContent = $("bgSoft").value; };
$("bgRun").onclick = () => {
  const W = bg.cv.width, H = bg.cv.height, g = bg.cv.getContext("2d");
  const d = new ImageData(new Uint8ClampedArray(bg.src.data), W, H), px = d.data, tol = +$("bgTol").value;
  const corners = [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]].map(([x, y]) => {
    const i = (y * W + x) * 4;
    return [px[i], px[i + 1], px[i + 2]];
  });
  const near = (i) => corners.some((c) => Math.hypot(px[i] - c[0], px[i + 1] - c[1], px[i + 2] - c[2]) < tol);
  const seen = new Uint8Array(W * H), st = [];
  for (let x = 0; x < W; x++) st.push(x, x + (H - 1) * W);
  for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) {
    const p = st.pop();
    if (seen[p]) continue;
    if (!near(p * 4)) continue;
    seen[p] = 1;
    const x = p % W, y = (p / W) | 0;
    if (x > 0) st.push(p - 1);
    if (x < W - 1) st.push(p + 1);
    if (y > 0) st.push(p - W);
    if (y < H - 1) st.push(p + W);
  }
  for (let p = 0; p < W * H; p++) if (seen[p]) px[p * 4 + 3] = 0;
  g.putImageData(d, 0, 0);
  const soft = +$("bgSoft").value;
  if (soft) {
    const t = document.createElement("canvas");
    t.width = W;
    t.height = H;
    const tg = t.getContext("2d");
    tg.putImageData(d, 0, 0);
    const a = document.createElement("canvas");
    a.width = W;
    a.height = H;
    const ag = a.getContext("2d");
    ag.filter = `blur(${soft / 2}px)`;
    ag.drawImage(t, 0, 0);
    const ad = ag.getImageData(0, 0, W, H).data;
    for (let p = 0; p < W * H; p++) px[p * 4 + 3] = Math.min(px[p * 4 + 3], ad[p * 4 + 3]);
    g.putImageData(d, 0, 0);
  }
  $("bgDl").disabled = false;
};
$("bgDl").onclick = async () => save("no-background.png", await toBlob(bg.cv));

/* ---------- watermark remover ---------- */
const wm = { cv: $("wmCv"), orig: null, mask: null, down: false };
function wmDraw() {
  const g = wm.cv.getContext("2d");
  g.putImageData(wm.orig, 0, 0);
  const m = wm.mask, W = wm.cv.width, H = wm.cv.height, id = g.getImageData(0, 0, W, H), p = id.data;
  for (let i = 0; i < W * H; i++) {
    if (m[i]) {
      p[i * 4] = p[i * 4] * 0.5 + 140;
      p[i * 4 + 1] *= 0.5;
      p[i * 4 + 2] = p[i * 4 + 2] * 0.5 + 120;
    }
  }
  g.putImageData(id, 0, 0);
}
$("wmFile").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  await loadInto(f, wm.cv);
  const W = wm.cv.width, H = wm.cv.height;
  wm.orig = wm.cv.getContext("2d").getImageData(0, 0, W, H);
  wm.mask = new Uint8Array(W * H);
  $("wmRun").disabled = false;
  $("wmClear").disabled = false;
  $("wmDl").disabled = true;
};
function wmPaint(e) {
  if (!wm.mask) return;
  const r = wm.cv.getBoundingClientRect(), sx = wm.cv.width / r.width;
  const x = (e.clientX - r.left) * sx, y = (e.clientY - r.top) * (wm.cv.height / r.height);
  const rad = +$("wmBrush").value / 2, W = wm.cv.width, H = wm.cv.height;
  for (let j = -rad | 0; j <= rad; j++) {
    for (let i = -rad | 0; i <= rad; i++) {
      if (i * i + j * j > rad * rad) continue;
      const px = Math.round(x + i), py = Math.round(y + j);
      if (px >= 0 && px < W && py >= 0 && py < H) wm.mask[py * W + px] = 1;
    }
  }
  wmDraw();
}
wm.cv.addEventListener("pointerdown", (e) => {
  wm.down = true;
  wm.cv.setPointerCapture(e.pointerId);
  wmPaint(e);
});
wm.cv.addEventListener("pointermove", (e) => { if (wm.down) wmPaint(e); });
wm.cv.addEventListener("pointerup", () => { wm.down = false; });
$("wmBrush").oninput = () => { $("wmBv").textContent = $("wmBrush").value; };
$("wmClear").onclick = () => {
  wm.mask.fill(0);
  wmDraw();
};
$("wmRun").onclick = () => {
  const W = wm.cv.width, H = wm.cv.height;
  const d = new ImageData(new Uint8ClampedArray(wm.orig.data), W, H), p = d.data, m = new Uint8Array(wm.mask);
  for (let k = 0; k < 2; k++) {
    const n = new Uint8Array(m);
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (m[i - 1] || m[i + 1] || m[i - W] || m[i + W]) n[i] = 1;
      }
    }
    m.set(n);
  }
  let left = m.reduce((a, b) => a + b, 0), guard = 400;
  while (left > 0 && guard--) {
    const fill = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!m[i]) continue;
        let r = 0, g = 0, b = 0, c = 0;
        for (let j = -1; j <= 1; j++) {
          for (let k = -1; k <= 1; k++) {
            const xx = x + k, yy = y + j;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            const q = yy * W + xx;
            if (!m[q]) {
              r += p[q * 4];
              g += p[q * 4 + 1];
              b += p[q * 4 + 2];
              c++;
            }
          }
        }
        if (c) fill.push(i, r / c, g / c, b / c);
      }
    }
    if (!fill.length) break;
    for (let f = 0; f < fill.length; f += 4) {
      const i = fill[f];
      p[i * 4] = fill[f + 1];
      p[i * 4 + 1] = fill[f + 2];
      p[i * 4 + 2] = fill[f + 3];
      m[i] = 0;
      left--;
    }
  }
  wm.cv.getContext("2d").putImageData(d, 0, 0);
  wm.orig = d;
  wm.mask.fill(0);
  $("wmDl").disabled = false;
};
$("wmDl").onclick = async () => save("cleaned.png", await toBlob(wm.cv));

/* ---------- video generator ---------- */
const vd = { cv: $("vdCv"), run: false, blob: null };
function vdFrame(t) {
  const g = vd.cv.getContext("2d"), W = vd.cv.width, H = vd.cv.height, P = PAL[$("vdPal").value], s = $("vdStyle").value;
  g.fillStyle = P[4];
  g.fillRect(0, 0, W, H);
  if (s === "orbit") {
    for (let i = 0; i < 60; i++) {
      const a = t * 0.0006 * (1 + (i % 5) * 0.2) + i, r = 40 + i * 4.2;
      g.fillStyle = P[i % 4];
      g.beginPath();
      g.arc(W / 2 + Math.cos(a) * r * 1.4, H / 2 + Math.sin(a) * r * 0.7, 3 + (i % 4) * 2, 0, 7);
      g.fill();
    }
  } else if (s === "wave") {
    g.lineWidth = 2;
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = P[k % 4];
      g.beginPath();
      for (let x = 0; x <= W; x += 6) {
        const y = H / 2 + Math.sin(x * 0.012 + t * 0.002 + k * 0.5) * (30 + k * 8) + (k - 7) * 14;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  } else {
    g.lineWidth = 3;
    for (let k = 0; k < 9; k++) {
      const r = (t * 0.06 + k * 40) % 360;
      g.strokeStyle = P[k % 4];
      g.globalAlpha = 1 - r / 360;
      g.beginPath();
      g.arc(W / 2, H / 2, r, 0, 7);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
}
function startVid() {
  if (vd.run) return;
  vd.run = true;
  (function f(t) {
    if (!document.querySelector('[data-p=vid]').hidden) vdFrame(t);
    requestAnimationFrame(f);
  })(0);
}
$("vdLen").oninput = () => { $("vdLv").textContent = $("vdLen").value; };
$("vdRec").onclick = () => {
  if (!vd.cv.captureStream || !window.MediaRecorder) {
    $("vdNote").textContent = "Recording is not supported in this browser.";
    return;
  }
  const types = ["video/webm;codecs=vp9", "video/webm"];
  const mt = types.find((t) => MediaRecorder.isTypeSupported(t));
  const chunks = [];
  const rec = new MediaRecorder(vd.cv.captureStream(30), mt ? { mimeType: mt, videoBitsPerSecond: 4e6 } : {});
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    vd.blob = new Blob(chunks, { type: "video/webm" });
    $("vdDl").disabled = false;
    $("vdRec").disabled = false;
    $("vdRec").textContent = "Record video";
    $("vdNote").textContent = "Done. Download your clip.";
  };
  rec.start();
  $("vdRec").disabled = true;
  $("vdDl").disabled = true;
  const len = +$("vdLen").value;
  let left = len;
  $("vdRec").textContent = "Recording " + left + "s";
  const iv = setInterval(() => {
    left--;
    $("vdRec").textContent = "Recording " + left + "s";
    if (left <= 0) {
      clearInterval(iv);
      rec.stop();
    }
  }, 1000);
};
$("vdDl").onclick = () => vd.blob && save("motion.webm", vd.blob);
