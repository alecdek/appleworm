/* ------------------------------------------------------------------ congra-TOUF-lations
   Chaque tâche cochée : une scène tirée d'un sac mélangé (jamais deux fois la même d'affilée).
   Tout est dessiné sur un canvas ; les chats détourés sont dans touf/. Un clic passe la scène.
   Essai à la main : congrats("roar") */
(() => {
  const IM = {}, HALO = {};
  const load = n => IM[n] || (IM[n] = new Promise(ok => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => { if (IM[n]) IM[n].img = i; ok(i); }); i.onerror = () => { delete IM[n]; ok(null); }; i.src = `touf/${n}.webp`; }));
  const im = n => IM[n] && IM[n].img;
  const cl = (a, b, t) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const out3 = x => 1 - (1 - x) ** 3, back = x => 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2;
  const elas = x => x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (-9 * x) * Math.sin((x * 9 - .75) * 2.094) + 1;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], TAU = Math.PI * 2;
  const COLS = ["#FFE14D", "#3DF2FF", "#FF5AA8", "#7CFF6B", "#FF8A3D", "#B48CFF", "#fff"];

  /* silhouette lumineuse du chat, calculée une fois par couleur */
  function halo(n, col) {
    const k = n + col; if (HALO[k]) return HALO[k];
    const i = im(n); if (!i) return null;
    const s = 240 / Math.max(i.width, i.height), w = i.width * s, h = i.height * s, pad = 48;
    const c = document.createElement("canvas"); c.width = w + pad * 2; c.height = h + pad * 2;
    const g = c.getContext("2d"); g.shadowColor = col; g.shadowBlur = 27;
    for (let j = 0; j < 2; j++) g.drawImage(i, pad, pad, w, h);
    g.shadowBlur = 0; g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
    return HALO[k] = {c, fx: c.width / w, fy: c.height / h};
  }

  function play(scene, o, W, H, dpr) {
    const cv = o.querySelector("canvas"); cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext("2d"), U = Math.min(W, H * .9), K = Math.max(.9, U / 430), parts = [], rings = [], S = {};
    const e = {
      g, W, H, U, S, t: 0, dt: 0, shake: 0,
      /* chat centré en x,y ; w = largeur ; repère local */
      cat(n, x, y, w, p = {}) {
        const i = im(n); if (!i) return; const h = w * i.height / i.width;
        g.save(); g.translate(x, y); if (p.rot) g.rotate(p.rot); g.scale((p.flip ? -1 : 1) * (p.sx || 1), p.sy || 1); g.globalAlpha *= p.a ?? 1;
        if (p.aura) { const q = p.power ?? 1; g.save(); g.globalCompositeOperation = "lighter";
          [p.aura].flat().forEach((c, j) => { const H2 = halo(n, c); if (!H2) return;
            for (let m = 0; m < 2; m++) { const f = 1 + .05 * j + .05 * m + .035 * Math.sin(e.t * (13 + 5 * j) + m * 2);   // flamme : monte et tremble
              g.globalAlpha = (p.a ?? 1) * q * (m ? .32 : .62); g.drawImage(H2.c, -w * H2.fx * f / 2 + Math.sin(e.t * 17 + j + m) * w * .008, -h * H2.fy * f / 2 - h * (.02 + .05 * m + .03 * j), w * H2.fx * f, h * H2.fy * f); } });
          g.restore(); }
        g.drawImage(i, -w / 2, -h / 2, w, h); g.restore();
      },
      fit: (n, w, h) => { const i = im(n); return i ? Math.min(w, h * i.width / i.height) : w; },
      hOf: (n, w) => { const i = im(n); return i ? w * i.height / i.width : w; },
      rays(x, y, n, rot, c1, c2, a = 1) { const R = Math.hypot(W, H); g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a;
        for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, i * TAU / n, (i + 1.02) * TAU / n); g.fill(); } g.restore(); },
      glow(x, y, r, c, a = 1) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, "transparent"); g.save(); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); },
      burst(x, y, n = 50, v = 1, cols) { const c = pick(cols || COLS); for (let i = 0; i < n && parts.length < 800; i++) { const a = TAU * i / n + rnd(0, .2), s = rnd(2, 6) * v; parts.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, d: rnd(.012, .02), c: Math.random() < .2 ? "#fff" : cols ? pick(cols) : c, r: rnd(1.6, 3.4), gr: .06, tr: 1}); } },
      spark(p) { if (parts.length < 800) parts.push({vx: 0, vy: 0, life: 1, d: .018, c: "#fff", r: 2, gr: 0, ...p}); },
      rise(x, w, y, cols) { for (let i = 0; i < 2; i++) e.spark({x: x + rnd(-w / 2, w / 2), y: y + rnd(-20, 20), vx: rnd(-.4, .4), vy: rnd(-9, -4), c: pick(cols), r: rnd(1.5, 3.5), d: rnd(.015, .03), streak: 1}); },   // énergie qui monte autour du chat
      ring(x, y, c, v = 14, lw = 10, sq = 1) { rings.push({x, y, r: 10, c, v, lw, sq, life: 1}); },
      every(k, s, f) { if (e.t >= (S[k] ?? 0)) { S[k] = e.t + s; f(); } },
      once(k, at, f) { if (e.t >= at && !S["1" + k]) { S["1" + k] = 1; f(); } },
      word(s, x, y, size, c, rot = 0, c2 = "#1a0f3a") { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px Bangers,Impact,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = size * .16; g.strokeStyle = c2; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); },
      drawFx() { g.save(); g.globalCompositeOperation = "lighter";
        for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.r += r.v * e.dt * U / 500; r.life -= .018 * e.dt; if (r.life <= 0) { rings.splice(i, 1); continue; }
          g.globalAlpha = r.life; g.strokeStyle = r.c; g.lineWidth = r.lw * r.life + 1; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * r.sq, 0, 0, TAU); g.stroke(); }
        for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.vx *= .985; p.vy = p.vy * .985 + p.gr * e.dt; p.x += p.vx * e.dt * K; p.y += p.vy * e.dt * K; p.life -= p.d * e.dt;
          if (p.life <= 0) { parts.splice(i, 1); continue; } g.globalAlpha = p.life; g.fillStyle = p.c;
          if (p.txt) { g.font = `${p.r}px sans-serif`; g.textAlign = "center"; g.fillText(p.txt, p.x, p.y); }
          else if (p.streak) g.fillRect(p.x - p.r * K / 2, p.y, p.r * K, (8 + Math.abs(p.vy) * 3) * K);
          else { const q = (p.r * p.life + .6) * K; if (p.tr) { g.strokeStyle = p.c; g.lineWidth = q * 1.3; g.lineCap = "round"; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 5 * K, p.y - p.vy * 5 * K); g.stroke(); } else { g.beginPath(); g.arc(p.x, p.y, q, 0, TAU); g.fill(); } } }
        g.restore(); }
    };
    return {e, frame(t, dt) { e.t = t; e.dt = dt; e.shake = 0; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H);
      const q = S.q || 0; if (q) g.translate(rnd(-q, q), rnd(-q, q));
      scene.draw(e); S.q = e.shake; }};
  }

  /* ---------- les scènes : H*.44 ≈ centre de la zone libre au-dessus du texte */
  const SC = {
    roar: {cats: ["roar"], tag: "MIGHTY ROAR", draw(e) { const {g, W, H, t} = e, r = cl(.62, .8, t) * (1 - cl(2.7, 3.1, t)), h = H * .66, w = e.fit("roar", W * .78, h) * (1 + .2 * out3(r) + r * .02 * Math.sin(t * 60));
      const x = W / 2 - (1 - back(cl(0, .5, t))) * W, y = H * .43, hh = e.hOf("roar", w), mx = x + w * .07, my = y - hh * .15;
      e.rays(mx, my, 28, t * .5, "#3a0d4f", "#8a1146", .35 + .6 * r); e.glow(mx, my, e.U * .9, "#FF8A3D", .7 * r);
      if (r > .5) { e.shake = 9 * r; e.every("o", .15, () => e.ring(mx, my, pick(["#FFE14D", "#fff", "#FF5AA8"]), 22, 16));
        e.every("s", .03, () => { const a = rnd(0, TAU), s = rnd(7, 15); e.spark({x: mx, y: my, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: pick(["#FFE14D", "#FF8A3D", "#fff"]), r: rnd(2, 5), d: .022}); }); }
      e.drawFx(); e.cat("roar", x, y, w, {rot: -.12 * (1 - r) + r * .03 * Math.sin(t * 47), aura: r > .2 ? ["#FF5A1F", "#FFE14D"] : null, power: r});
      const k = elas(cl(.66, 1.3, t)) * (1 - cl(2.9, 3.2, t)); if (k > .01) e.word("MRRAAAOW!", W / 2, H * .1, Math.min(W * .17, H * .15) * k * (1 + .03 * Math.sin(t * 40)), "#fff", -.06, "#E0134F"); }},

    hero: {cats: ["hero"], tag: "CAPED CRUSADER", draw(e) { const {g, W, H, t} = e, land = cl(1.45, 1.75, t), wBig = e.fit("hero", W * .92, H * .6), cx = W / 2, cy = H * .43;
      const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#1b1466"); q.addColorStop(.6, "#7a1b7d"); q.addColorStop(1, "#ff6a3d"); g.globalAlpha = .85; g.fillStyle = q; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1;
      if (land < 1) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = "#fff"; for (let i = 0; i < 34; i++) { const y = (i * 97.3) % H, l = W * (.15 + (i % 5) * .08), x = W + l - ((t * W * (2.6 + i % 4 * .5) + i * 311) % (W + l * 2)); g.globalAlpha = .1 + (i % 4) * .08; g.fillRect(x, y, l, 2 + i % 3); } g.restore(); }
      if (t < 1.45) { const pass = t < .7 ? 0 : 1, k = pass ? cl(.75, 1.4, t) : cl(.05, .65, t), w = wBig * (pass ? .75 : .42), dir = pass ? 1 : -1;   // deux survols, puis atterrissage
        for (let j = 5; j >= 0; j--) { const kk = k - j * .05; if (kk <= 0) continue; const x = dir < 0 ? W + w - kk * (W + w * 2) : -w + kk * (W + w * 2); e.cat("hero", x, H * (pass ? .52 : .25) - Math.sin(kk * Math.PI) * H * .12, w, {flip: dir > 0, rot: dir * -.2, a: j ? .28 - j * .04 : 1, aura: j ? null : ["#FF2D6F", "#FFE14D"]}); } }
      else { e.once("l", 1.68, () => { e.ring(cx, H * .7, "#FFE14D", 26, 18, .28); e.ring(cx, H * .7, "#fff", 18, 12, .28); e.burst(cx, H * .66, 70, 1.8, ["#FFE14D", "#FF5AA8", "#fff"]); });
        e.rays(cx, cy, 24, t * .35, "#FFE14D", "transparent", .28 * land); e.shake = 12 * (1 - cl(1.68, 2.1, t)) * (t > 1.66); if (t > 1.8) e.every("r", .03, () => e.rise(cx, wBig * .9, H * .7, ["#FF5AA8", "#FFE14D"]));
        const sq = Math.sin(cl(1.68, 2.05, t) * Math.PI) * .16; e.cat("hero", cx, cy - (1 - out3(land)) * H * .9 + sq * H * .06, wBig, {sx: 1 + sq, sy: 1 - sq, aura: ["#FF2D6F", "#FFE14D"], power: land}); }
      e.drawFx(); }},

    stare: {cats: ["stare"], tag: "LASER FOCUS", draw(e) { const {g, W, H, t} = e, on = cl(.8, 1.05, t) * (1 - cl(3, 3.2, t)), w = e.fit("stare", W * .8, H * .66) * (.86 + .22 * out3(cl(0, 3.2, t))), hh = e.hOf("stare", w), x = W / 2, y = H * .44, sh = on * 1.6;
      g.fillStyle = "#05020f"; g.globalAlpha = .6; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; e.glow(x, y, e.U * .9, "#7a0fff", .35 + .3 * on); e.rays(x, y, 32, -t * .25, "#FF1F5A", "transparent", .16 * on);
      e.cat("stare", x + rnd(-sh, sh), y + rnd(-sh, sh), w, {aura: ["#8A2BFF", "#FF2D6F"], power: .35 + .65 * on, a: out3(cl(0, .5, t))});
      const eyes = [[-.217, -.115], [.053, -.107]].map(([a, b]) => [x + a * w, y + b * hh]); g.save(); g.globalCompositeOperation = "lighter";
      eyes.forEach(([ex, ey], j) => { const p = cl(.55, .95, t) * (1 - cl(3.05, 3.3, t)); e.glow(ex, ey, w * .17 * p, "#FF3B3B", p); e.glow(ex, ey, w * .07 * p, "#fff", p);
        if (on > 0) { const s = (t - 1.05) * 2.1, a = (j ? .5 : Math.PI - .5) + (j ? 1 : -1) * Math.sin(s) * .75, L = Math.hypot(W, H), hx = ex + Math.cos(a) * L, hy = ey + Math.sin(a) * L;
          [[w * .075, "rgba(255,20,80,.35)"], [w * .038, "rgba(255,90,60,.8)"], [w * .014, "#fff"]].forEach(([lw, c]) => { g.globalAlpha = on; g.lineWidth = lw * (1 + .2 * Math.sin(t * 50)); g.strokeStyle = c; g.lineCap = "round"; g.beginPath(); g.moveTo(ex, ey); g.lineTo(hx, hy); g.stroke(); });
          let k = L; if (Math.cos(a) > 0) k = Math.min(k, (W - ex) / Math.cos(a)); else k = Math.min(k, -ex / Math.cos(a)); if (Math.sin(a) > 0) k = Math.min(k, (H - ey) / Math.sin(a)); else k = Math.min(k, -ey / Math.sin(a));   // étincelles là où le rayon touche le bord
          for (let m = 0; m < 2; m++) e.spark({x: ex + Math.cos(a) * k, y: ey + Math.sin(a) * k, vx: -Math.cos(a) * rnd(1, 9) + rnd(-4, 4), vy: -Math.sin(a) * rnd(1, 9) + rnd(-4, 4), c: pick(["#FFE14D", "#FF8A3D", "#fff"]), r: rnd(2, 4), d: .03, gr: .15}); } });
      g.restore(); e.drawFx(); }},

    long: {cats: ["long"], tag: "LOOOOONG TOUF", draw(e) { const {g, W, H, t} = e, i = im("long"); if (!i) return; const w = Math.min(W * .34, H * .22), sc = w / i.width, a = .3, b = .74, hA = i.height * a * sc, hC = i.height * (1 - b) * sc, hB0 = i.height * (b - a) * sc;
      for (let k = -1; k < 9; k++) { g.fillStyle = k % 2 ? "#12B5A6" : "#0B6E8C"; g.globalAlpha = .8; const y = ((k * H / 8 + t * H * .35) % (H * 1.25)) - H / 8; g.fillRect(-20, y, W + 40, H / 8 + 1); } g.globalAlpha = 1;   // le décor défile : il monte, monte
      const up = Math.min(1.05, elas(cl(.35, 1.25, t))), base = H * 1.0, maxB = H * .95 - hA - hC, wob = Math.sin(t * 9) * (1 - cl(1.2, 3.2, t)) * .05, hB = hB0 * .6 + Math.max(0, maxB - hB0 * .6) * up * (1 + wob), x = W / 2, sway = Math.sin(t * 2.6) * w * .18 * up, top = base - hC - hB - hA;
      const slice = (n, sway0, sway1, y, h, s0, s1) => { const N = 10; for (let k = 0; k < N; k++) { const u = k / N, ox = sway0 + (sway1 - sway0) * u; g.drawImage(i, 0, i.height * (s0 + (s1 - s0) * u), i.width, i.height * (s1 - s0) / N + .5, x - w / 2 + ox, y + h * u, w, h / N + 1.2); } };
      const inT = back(cl(0, .35, t)), dy = (1 - inT) * H * .6; g.save(); g.translate(0, dy); e.glow(x, H * .4, e.U * .6, "#FFE14D", .55);
      slice(0, sway, sway * .9, top, hA, 0, a); slice(1, sway * .9, 0, top + hA, hB, a, b); slice(2, 0, 0, base - hC, hC, b, 1); g.restore();
      e.once("t", 1.0, () => { e.burst(x + sway, Math.max(20, top), 80, 1.6, ["#FFE14D", "#fff", "#FF5AA8"]); }); e.every("r", .05, () => e.rise(x, w * 1.8, H * .9, ["#FFE14D", "#3DF2FF"]));
      if (t > .9) { const k = elas(cl(.9, 1.5, t)), s = Math.min(W * .1, H * .1) * k; e.word("↑", x - w * 1.05, H * .4 + Math.sin(t * 8) * 12, s * 1.5, "#FFE14D"); e.word("↑", x + w * 1.05, H * .4 + Math.sin(t * 8 + 1) * 12, s * 1.5, "#FFE14D"); }
      e.drawFx(); }},

    cosmos: {cats: ["sofa", "kid", "dream", "sit"], tag: "CENTER OF THE UNIVERSE", draw(e) { const {g, W, H, t, S} = e, x = W / 2, y = H * .42, w = e.fit("sofa", W * .62, H * .46) * out3(cl(0, .6, t)), R = Math.min(W * .47, H * .5), tilt = -.22;
      if (!S.st) S.st = Array.from({length: 170}, () => ({a: rnd(0, TAU), r: rnd(.02, 1), v: rnd(.12, .5)}));
      g.fillStyle = "#070322"; g.globalAlpha = .8; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; e.glow(W * .2, H * .25, e.U * .7, "#5B1FFF", .5); e.glow(W * .85, H * .7, e.U * .7, "#FF2D8A", .38);
      const L = Math.hypot(W, H) * .6; g.strokeStyle = "#fff"; S.st.forEach(s => { s.r += s.v * .016 * e.dt * (.4 + s.r * 2); if (s.r > 1) s.r = .03; const r0 = s.r * L, r1 = r0 + s.v * s.r * 46; g.globalAlpha = Math.min(1, s.r * 1.6); g.lineWidth = .7 + s.r * 2; g.beginPath(); g.moveTo(x + Math.cos(s.a) * r0, y + Math.sin(s.a) * r0); g.lineTo(x + Math.cos(s.a) * r1, y + Math.sin(s.a) * r1); g.stroke(); }); g.globalAlpha = 1;
      const k = back(cl(.3, .9, t)), half = f => { g.save(); g.translate(x, y); g.rotate(tilt); ["#FFE14D", "#FF8A3D", "#FF5AA8", "#3DF2FF"].forEach((c, j) => { g.globalAlpha = .85 - j * .12; g.strokeStyle = c; g.lineWidth = e.U * .016; g.beginPath(); g.ellipse(0, 0, Math.max(1, R * (.8 + j * .05) * k), Math.max(1, R * (.22 + j * .018) * k), 0, f ? 0 : Math.PI, f ? Math.PI : TAU); g.stroke(); }); g.restore(); };
      const sats = ["kid", "dream", "sit"].map((n, j) => { const a = t * 2.1 + j * TAU / 3, px = Math.cos(a) * R * .98 * k, py = Math.sin(a) * R * .3 * k; return {n, z: Math.sin(a), x: x + px * Math.cos(tilt) - py * Math.sin(tilt), y: y + px * Math.sin(tilt) + py * Math.cos(tilt), a}; });
      const sat = s => e.cat(s.n, s.x, s.y, e.U * .13 * (1 + .35 * s.z), {rot: Math.sin(s.a * 2) * .3, aura: "#3DF2FF", power: .8});
      half(0); sats.filter(s => s.z < 0).forEach(sat); e.cat("sofa", x, y + Math.sin(t * 2.4) * 10, w, {rot: Math.sin(t * 1.5) * .07, aura: ["#8A5BFF", "#3DF2FF"]}); half(1); sats.filter(s => s.z >= 0).forEach(sat); e.drawFx(); }},

    throne: {cats: ["throne", "sit"], tag: "ALL HAIL TOUF", draw(e) { const {g, W, H, t} = e, w = e.fit("throne", W * .66, H * .68), hh = e.hOf("throne", w), k = cl(.1, 1.15, t), x = W / 2, y = H * .41 - (1 - out3(k)) * H * .95;
      g.fillStyle = "#2a0845"; g.globalAlpha = .75; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; e.rays(x, H * .3, 26, t * .22, "#FFC93D", "transparent", .5); e.glow(x, H * .32, e.U * .85, "#FFE9A0", .75);
      e.every("g", .04, () => e.spark({x: rnd(0, W), y: -10, vx: rnd(-.6, .6), vy: rnd(1, 3), c: pick(["#FFE14D", "#FFC93D", "#fff"]), r: rnd(1.5, 4), d: .007, gr: .02}));
      e.once("l", 1.1, () => { e.ring(x, y + hh * .45, "#FFE14D", 24, 16, .25); e.burst(x - w * .4, y, 46, 1.4, ["#FFE14D", "#fff"]); e.burst(x + w * .4, y, 46, 1.4, ["#FFE14D", "#fff"]); });
      const gw = Math.min(W * .25, H * .24), bow = Math.sin(cl(1.25, 2.1, t) * Math.PI) * .5, gi = back(cl(.55, 1, t));   // la garde s'incline
      e.cat("throne", x, y + Math.sin(t * 3) * 3, w, {aura: ["#FFC93D"], power: .9});
      [-1, 1].forEach(s => e.cat("sit", x + s * Math.min(W * .5 - gw * .46, w * .5 + gw * .62) + s * (1 - gi) * W * .5, H * .62, gw, {flip: s > 0, rot: -s * bow * -1, aura: "#FFE14D", power: .5}));
      const c = elas(cl(1.2, 1.8, t)); if (c > 0) e.word("👑", x - w * .2, y - hh * .22 - (1 - c) * 60, w * .15 * Math.max(c, .01), "#FFE14D", -.1, "transparent"); e.drawFx(); }},

    disco: {cats: ["lounge", "proud", "sink", "window", "sit"], tag: "TOUF FEVER", draw(e) { const {g, W, H, t} = e, beat = t * 2.1, b = Math.abs(Math.sin(beat * Math.PI)), fy = H * .56, n = 8, hue = Math.floor(beat);
      g.fillStyle = "#0d0330"; g.globalAlpha = .9; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1;
      for (let r = 0; r < 6; r++) { const y0 = fy + (H - fy) * (r / 6) ** 1.6, y1 = fy + (H - fy) * ((r + 1) / 6) ** 1.6, s0 = .55 + (y0 - fy) / (H - fy) * 1.5, s1 = .55 + (y1 - fy) / (H - fy) * 1.5; for (let c = 0; c < n; c++) { const u0 = c / n - .5, u1 = (c + 1) / n - .5; g.fillStyle = `hsl(${(c * 47 + r * 83 + hue * 60) % 360} 95% ${(c + r + hue) % 2 ? 58 : 26}%)`; g.beginPath(); g.moveTo(W / 2 + u0 * W * s0, y0); g.lineTo(W / 2 + u1 * W * s0, y0); g.lineTo(W / 2 + u1 * W * s1, y1); g.lineTo(W / 2 + u0 * W * s1, y1); g.fill(); } }
      g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + Math.sin(t * 1.7 + i * 1.3) * .8; g.fillStyle = `hsla(${(i * 60 + t * 90) % 360},100%,60%,.2)`; g.beginPath(); g.moveTo(W / 2, H * .1); g.lineTo(W / 2 + Math.cos(a - .1) * H * 1.3, H * .1 + Math.sin(a - .1) * H * 1.3); g.lineTo(W / 2 + Math.cos(a + .1) * H * 1.3, H * .1 + Math.sin(a + .1) * H * 1.3); g.fill(); } g.restore();
      const br = e.U * .075, by = H * .1 - (1 - back(cl(0, .5, t))) * H * .3; g.strokeStyle = "#889"; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, -20); g.lineTo(W / 2, by); g.stroke(); g.save(); g.beginPath(); g.arc(W / 2, by, br, 0, TAU); g.clip(); for (let a = 0; a < 9; a++) for (let c = 0; c < 9; c++) { g.fillStyle = `hsl(${(a * 40 + c * 70 + t * 200) % 360} 70% ${45 + 45 * Math.abs(Math.sin(a * 3 + c * 5 + t * 6))}%)`; g.fillRect(W / 2 - br + a * br / 4.5, by - br + c * br / 4.5, br / 4.5 - 1, br / 4.5 - 1); } g.restore();
      const row = [["proud", -.36, .2], ["sink", .36, .2], ["window", -.2, .17], ["sit", .2, .17]]; row.forEach(([c, dx, s], j) => { const k = back(cl(.1 + j * .1, .6 + j * .1, t)), w = Math.min(W * s * 1.15, H * s * .8), bb = Math.abs(Math.sin(beat * Math.PI + (j % 2) * Math.PI / 2)); e.cat(c, W * (.5 + dx), H * (j < 2 ? .58 : .46) - bb * H * .04 + (1 - k) * H * .7, w, {flip: Math.floor(beat + j) % 2, rot: Math.sin(beat * Math.PI + j) * .13, sy: .93 + .1 * bb, sx: 1.05 - .07 * bb, aura: ["#FF2D8A", "#3DF2FF", "#FFE14D"][(hue + j) % 3]}); });
      const w = e.fit("lounge", W * .5, H * .52); e.cat("lounge", W / 2, H * .5 - b * H * .05, w * elas(cl(.15, .9, t)), {rot: Math.sin(beat * Math.PI) * .17, sy: .92 + .13 * b, sx: 1.06 - .1 * b, aura: ["#FF2D8A", "#3DF2FF"]});
      e.every("n", .22, () => e.spark({x: rnd(W * .1, W * .9), y: H * .55, vx: rnd(-1, 1), vy: rnd(-5, -2.5), c: pick(COLS), r: e.U * .06, d: .012, txt: pick(["♪", "♫", "★"])})); e.drawFx(); }},

    rain: {cats: ["kid", "dream", "sit", "proud", "sink", "window", "lounge", "nap", "tilt", "roar"], tag: "RAINING CATS", draw(e) { const {g, W, H, t, S} = e, N = 24, fl = H * .8;
      if (!S.c) S.c = Array.from({length: N}, (_, i) => ({n: pick(SC.rain.cats), x: rnd(W * .06, W * .94), y: -rnd(60, 200), vx: rnd(-2, 2), vy: 0, r: rnd(-.6, .6), vr: rnd(-.08, .08), s: e.U * rnd(.17, .3), at: i * .085, hit: 0}));
      const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#0a3d91"); q.addColorStop(1, "#21c8d8"); g.globalAlpha = .88; g.fillStyle = q; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = .35; g.fillStyle = "#fff"; for (let i = 0; i < 46; i++) g.fillRect((i * 131) % W, (i * 89 + t * H * 2.2) % H, 2, 22); g.globalAlpha = 1;
      e.drawFx(); S.c.forEach(c => { if (t < c.at) return; c.vy += H * .00105 * e.dt; c.x += c.vx * e.dt; c.y += c.vy * e.dt; c.r += c.vr * e.dt; c.hit = Math.max(0, c.hit - .07 * e.dt);
        if (c.y > fl - c.s * .42) { c.y = fl - c.s * .42; if (c.vy > 3) { c.hit = 1; e.ring(c.x, fl, "#fff", 7, 5, .25); } c.vy *= -.62; c.vr = rnd(-.07, .07); c.vx += rnd(-1, 1); } if (c.x < c.s * .3 || c.x > W - c.s * .3) { c.vx *= -1; c.x = Math.max(c.s * .3, Math.min(W - c.s * .3, c.x)); }
        const i = im(c.n), w = i && i.height > i.width ? c.s * i.width / i.height : c.s; e.cat(c.n, c.x, c.y, w * 1.1, {rot: c.r, sx: 1 + .25 * c.hit, sy: 1 - .22 * c.hit, aura: "#fff", power: .35}); }); }},

    peek: {cats: ["paws"], tag: "TOUF APPROVES", draw(e) { const {g, W, H, t} = e, w = e.fit("paws", W * .98, H * .86), hh = e.hOf("paws", w), up = back(cl(.15, .7, t)) * (1 - .25 * Math.sin(cl(.9, 1.35, t) * Math.PI)), look = Math.sin(cl(.75, 2.1, t) * TAU) * W * .05;
      e.rays(W / 2, H * .5, 22, t * .3, "#FF5AA8", "#FF8AC4", .6); e.glow(W / 2, H * .45, e.U * .8, "#fff", .55);
      e.every("h", .07, () => e.spark({x: rnd(W * .05, W * .95), y: H * .8, vx: rnd(-1, 1), vy: rnd(-8, -4), c: pick(["#FF1F6B", "#fff", "#FFE14D"]), r: e.U * rnd(.035, .09), d: .011, txt: "♥"})); e.drawFx();
      const p = Math.sin(cl(2.1, 2.5, t) * Math.PI) * .09;   // petit coup de tête vers l'écran
      e.cat("paws", W / 2 + look, H * 1.02 - hh * .5 * 1.05 + (1 - up) * hh, w * (1 + p), {rot: look / W * .8, sy: 1 + .012 * Math.sin(t * 5), aura: ["#FF2D8A", "#FFB3D6"], power: .6});
      if (t > 2.2) { const k = elas(cl(2.2, 2.8, t)); e.word("PURRRFECT", W / 2, H * .09, Math.min(W * .15, H * .13) * k, "#FFE14D", -.05, "#C2185B"); } }},

    signal: {cats: ["cone"], tag: "AURA SIGNAL LOCKED", draw(e) { const {g, W, H, t} = e, w = e.fit("cone", W * .9, H * .55) * (.85 + .15 * elas(cl(0, .8, t))), hh = e.hOf("cone", w), x = W / 2 + (1 - out3(cl(0, .4, t))) * W, y = H * .47, cx = x - w * .29, cy = y - hh * .2;
      g.fillStyle = "#021a12"; g.globalAlpha = .88; g.fillRect(-20, -20, W + 40, H + 40); g.strokeStyle = "#1dff8a"; g.globalAlpha = .16; g.lineWidth = 1; const s = e.U / 11; for (let a = W / 2 % s; a < W; a += s) { g.beginPath(); g.moveTo(a, 0); g.lineTo(a, H); g.stroke(); } for (let a = 0; a < H; a += s) { g.beginPath(); g.moveTo(0, a); g.lineTo(W, a); g.stroke(); } g.globalAlpha = 1;
      g.save(); g.translate(cx, cy); g.rotate(t * 2.6); g.fillStyle = "#1dff8a"; for (let i = 0; i < 18; i++) { g.globalAlpha = .26 * (1 - i / 18); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, Math.hypot(W, H), -i * .045, -(i - 1) * .045); g.fill(); } g.restore();   // balayage radar
      if (t > .45) e.every("o", .2, () => e.ring(cx, cy, pick(["#1dff8a", "#3DF2FF", "#FFE14D"]), 17, 12)); e.cat("cone", x, y, w, {rot: Math.sin(t * 3) * .05, aura: ["#1dff8a", "#3DF2FF"]}); e.glow(cx, cy, w * .2, "#1dff8a", .35 + .25 * Math.sin(t * 9)); e.drawFx();
      const m = ["BEEP", "BOOP", "MEOW"]; m.forEach((a, j) => { const at = .8 + j * .55, k = elas(cl(at, at + .5, t)); if (t > at) e.word(a, W * (.24 + .26 * j), H * (.13 + .03 * (j % 2)), Math.min(W * .1, H * .1) * Math.max(k, .01), ["#1dff8a", "#3DF2FF", "#FFE14D"][j], (j - 1) * .08); }); }},

    mandala: {cats: ["tilt"], tag: "PURE AURA", draw(e) { const {g, W, H, t} = e, x = W / 2, y = H * .43, k = out3(cl(.1, .9, t)), br = 1 + .05 * Math.sin(t * 6); e.rays(x, y, 36, t * .4, `hsl(${t * 70 % 360},90%,45%)`, `hsl(${(t * 70 + 140) % 360},90%,28%)`, .8); e.glow(x, y, e.U * .7, "#fff", .5);
      [[12, .62, .17, -1.0], [8, .4, .22, 1.3]].forEach(([n, r, s, v], j) => { for (let i = 0; i < n; i++) { const a = i * TAU / n + t * v, R = e.U * r * k * (1 + .07 * Math.sin(t * 5 + j * 2)); e.cat("tilt", x + Math.cos(a) * R, y + Math.sin(a) * R, e.U * s * k + 1, {rot: a + Math.PI / 2, flip: i % 2}); } });
      e.every("o", .3, () => e.ring(x, y, pick(COLS), 20, 10)); e.every("r", .03, () => e.rise(x, e.U * .7, y + e.U * .25, COLS)); e.drawFx(); e.cat("tilt", x, y, e.U * .5 * elas(cl(0, .8, t)) * br + 1, {rot: Math.sin(t * 2.2) * .12, aura: ["#FFE14D", "#FF2D8A"]}); }},

    fireworks: {cats: ["dream"], tag: "LOOK WHAT YOU DID", draw(e) { const {g, W, H, t, S} = e, w = e.fit("dream", W * .56, H * .46), hh = e.hOf("dream", w); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#070322"); q.addColorStop(1, "#3b1270"); g.globalAlpha = .8; g.fillStyle = q; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1;
      if (!S.r) S.r = []; if (t < 2.9) e.every("l", .2, () => S.r.push({x: rnd(W * .08, W * .92), y: H, v: H * rnd(.017, .024), to: H * rnd(.07, .38)})); S.r = S.r.filter(r => { r.y -= r.v * e.dt; e.spark({x: r.x, y: r.y, c: "#FFE9A0", r: 2, d: .07}); if (r.y > r.to) return true; e.burst(r.x, r.y, 46, 1.5); e.burst(r.x, r.y, 22, .7); e.ring(r.x, r.y, pick(COLS), 12, 5); S.f = 1; (S.g ||= []).push({x: r.x, y: r.y, a: 1, c: pick(COLS)}); return false; }); S.f = Math.max(0, (S.f || 0) - .04 * e.dt);
      (S.g || []).forEach(q => { if ((q.a -= .03 * e.dt) > 0) e.glow(q.x, q.y, e.U * .5, q.c, q.a * .55); });
      e.drawFx(); e.cat("dream", W / 2, H * .56 + (1 - back(cl(0, .5, t))) * H * .6, w, {rot: -.03 + .03 * Math.sin(t * 2), sy: 1 + .015 * Math.sin(t * 5), aura: ["#FFE14D", "#FF5AA8"], power: .45 + .55 * (S.f || 0)}); }}   // l'aura s'allume à chaque explosion
  };

  /* halos à préparer avant la scène (sinon la première image saccade) */
  const GLOW = {roar: {roar: ["#FF5A1F", "#FFE14D"]}, hero: {hero: ["#FF2D6F", "#FFE14D"]}, stare: {stare: ["#8A2BFF", "#FF2D6F"]}, cosmos: {sofa: ["#8A5BFF", "#3DF2FF"], kid: ["#3DF2FF"], dream: ["#3DF2FF"], sit: ["#3DF2FF"]},
    throne: {throne: ["#FFC93D"], sit: ["#FFE14D"]}, disco: {lounge: ["#FF2D8A", "#3DF2FF"], ...Object.fromEntries(["proud", "sink", "window", "sit"].map(n => [n, ["#FF2D8A", "#3DF2FF", "#FFE14D"]]))},
    rain: Object.fromEntries(SC.rain.cats.map(n => [n, ["#fff"]])), peek: {paws: ["#FF2D8A", "#FFB3D6"]}, signal: {cone: ["#1dff8a", "#3DF2FF"]}, mandala: {tilt: ["#FFE14D", "#FF2D8A"]}, fireworks: {dream: ["#FFE14D", "#FF5AA8"]}};
  const warming = {};
  const warm = k => warming[k] || (warming[k] = (async () => { await Promise.all(SC[k].cats.map(load)); for (const [n, cs] of Object.entries(GLOW[k] || {})) for (const c of cs) { const h = halo(n, c); if (h && !h.ok) { try { h.c = await createImageBitmap(h.c); } catch {} h.ok = true; } await new Promise(r => setTimeout(r)); } /* bitmap : le flou est vraiment calculé ici, pas à la première image */ })());

  /* ---------- tirage, texte, boucle */
  let raf = 0, end = 0, run = 0, ready = null;
  const KEY_BAG = "touf-bag";
  function next() {
    let bag = []; try { bag = JSON.parse(localStorage.getItem(KEY_BAG) || "[]").filter(k => SC[k]); } catch {}
    const last = localStorage.getItem(KEY_BAG + "-last");
    if (!bag.length) { bag = Object.keys(SC); for (let i = bag.length - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag.at(-1) === last) bag.unshift(bag.pop()); }
    const k = bag.pop(); try { localStorage.setItem(KEY_BAG, JSON.stringify(bag)); localStorage.setItem(KEY_BAG + "-last", k); } catch {}
    return k;
  }
  const letters = (s, d0) => [...s].map((c, i) => `<i style="animation-delay:${(d0 + i * .025).toFixed(3)}s">${c}</i>`).join("");
  const ahead = () => { if (!ready) warm(ready = next()); };   // la prochaine scène attend, prête
  window.congrats = async function (name) {
    const id = ++run, key = SC[name] ? name : ready || next(), sc = SC[key], calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let o = document.getElementById("congrats");
    if (!o) { o = document.createElement("div"); o.id = "congrats"; o.innerHTML = `<canvas></canvas><div class="cg-pop"><div class="cg-txt"></div><div class="cg-sub"></div></div>`; o.onclick = () => { end = 0; }; document.body.appendChild(o); }
    if (key === ready) ready = null;
    await Promise.race([warm(key), new Promise(r => setTimeout(r, 900))]);   // déjà prêt en temps normal
    if (id !== run) return;
    cancelAnimationFrame(raf);
    o.querySelector(".cg-txt").innerHTML = letters("CONGRA-", .15) + `<b>${letters("TOUF", .32)}</b>` + letters("-LATIONS", .42);
    const pts = (5 + Math.floor(Math.random() * 90)) * 100, sub = o.querySelector(".cg-sub"); sub.innerHTML = `${sc.tag} · <em>+0 AURA</em>`; const em = sub.querySelector("em");
    o.classList.remove("on", "out"); void o.offsetWidth; o.classList.add("on");
    const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H))), p = play(sc, o, W, H, dpr), D = 3.5; let t0 = performance.now(), last = t0; end = t0 + D * 1000;
    const stop = () => { o.classList.add("out"); setTimeout(() => { if (id === run) o.classList.remove("on", "out"); }, 280); setTimeout(ahead, 600); };
    const step = now => { if (id !== run) return; const t = Math.max(0, (now - t0) / 1000), dt = Math.min((now - last) / 16.7, 3); last = now;
      em.textContent = `+${Math.round(pts * out3(cl(.7, 1.9, t))).toLocaleString("en-US")} AURA`;
      try { p.frame(calm ? 2.4 : t, calm ? 0 : dt); } catch (x) { console.error("touf", key, x); end = 0; }   // une scène qui rate ne bloque jamais l'appli
      if (now < end) raf = requestAnimationFrame(step); else stop(); };
    raf = requestAnimationFrame(step); navigator.vibrate?.(key === "roar" ? [40, 60, 220] : [30, 40, 60]);
  };
  Object.assign(window.congrats, {scenes: Object.keys(SC), lab: {SC, play, load, warm}});   // banc d'essai
  setTimeout(ahead, 2500);   // après l'ouverture, sans la ralentir
})();
