/* ============================================================
   🎵 Audio screen, like FlipaClip's
   - Each sound is a block on a row, with its wiggly sound picture (waveform).
   - Grab a block and drag it to move it (sideways = when, up/down = which row).
   - Grab the bars on its ends to make it shorter or longer.
   - Tap a block for: copy, edit, delete, split.
   - The line in the middle is "now". Drag the timeline to move through your animation.
   - While recording you see the sound wiggle as it comes in.
   Sound starts stay on frames (s.frame); s.row is the row; P.audRows[r] = {mute, lock}.
   ============================================================ */
const AUD = { open: false, tp: 0, pxs: 420, sel: null, rowH: 70, headW: 58, undo: [], redo: [], drag: null, ptrs: new Map(), raf: 0, lastFi: -1, peaks: new WeakMap(), menuFor: null };
const audSec = i => ticksAt(i) / P.fps;                                 // time a frame starts
const audTotal = () => totalTicks() / P.fps;
const audFrameAt = t => frameAtTickF(Math.max(0, t) * P.fps);            // frame (with a fraction) at a time
const audStart = s => audSec(s.frame);
const audEnd = s => audStart(s) + sndNorm(s).len;
const audRows = () => (P.audRows = P.audRows || {});
const audRow = r => audRows()[r] || {};
const audFmt = t => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`; };

function audFixRows() {          // give every sound a row, without overlapping
  const used = [];
  P.sounds.slice().sort((a, b) => audStart(a) - audStart(b)).forEach(s => {
    if (s.row != null && !used.some(u => u.r === s.row && audStart(s) < u.e - .001 && audEnd(s) > u.s + .001)) { used.push({ r: s.row, s: audStart(s), e: audEnd(s) }); return; }
    let r = 0; while (used.some(u => u.r === r && audStart(s) < u.e - .001 && audEnd(s) > u.s + .001)) r++;
    s.row = r; used.push({ r, s: audStart(s), e: audEnd(s) });
  });
}
function audFreeRow(s, want) {
  let r = want || 0;
  const hit = r2 => P.sounds.some(o => o !== s && (o.row || 0) === r2 && audStart(s) < audEnd(o) - .001 && audEnd(s) > audStart(o) + .001);
  while (hit(r)) r++; return r;
}
const audSnap = () => ({ s: P.sounds.map(x => ({ ...x })), r: JSON.parse(JSON.stringify(audRows())) });
function audPush() { AUD.undo.push(audSnap()); if (AUD.undo.length > 60) AUD.undo.shift(); AUD.redo = []; audUndoBtns(); }
function audApply(sn) { const bufs = new Map(P.sounds.map(x => [x.id, x._buf])); P.sounds = sn.s.map(x => ({ ...x, _buf: x._buf || bufs.get(x.id) })); P.audRows = sn.r; AUD.sel = null; audChanged(); }
function audUndoBtns() { const u = $('#audUndo'), r = $('#audRedo'); if (u) u.disabled = !AUD.undo.length; if (r) r.disabled = !AUD.redo.length; }
function audChanged() { saveSoon(); try { renderSoundRow(); } catch {} try { fcSndBar(); } catch {} audMenuHide(); audDraw(); audHeads(); }

function audPeaks(b) {           // 200 loudness numbers per second
  let p = AUD.peaks.get(b); if (p) return p;
  const d = b.getChannelData(0), per = Math.max(1, Math.floor(b.sampleRate / 200)), n = Math.ceil(d.length / per); p = new Float32Array(n);
  for (let i = 0; i < n; i++) { let m = 0; const e = Math.min(d.length, (i + 1) * per); for (let k = i * per; k < e; k += 4) { const v = Math.abs(d[k]); if (v > m) m = v; } p[i] = m; }
  let top = 0; for (const v of p) top = Math.max(top, v); if (top > 0) for (let i = 0; i < n; i++) p[i] /= top;
  AUD.peaks.set(b, p); return p;
}

/* ---------- open / close ---------- */
async function audOpen() {
  if (!P || AUD.open) return;
  if (playing) stopPlay();
  if (place) commitPlace();
  await loadSoundBufs(); audFixRows();
  AUD.open = true; AUD.sel = null; AUD.undo = []; AUD.redo = []; AUD.tp = audSec(cur.i) + .0005; AUD.lastFi = cur.i;
  const el = document.createElement('div'); el.id = 'aud';
  el.innerHTML = `<div class="audTop"><button class="fcb" id="audX" title="Close">⌄</button><b>Audio</b><span class="audT" id="audTime">00:00.000</span>
      <button class="fcb" id="audUndo" title="Undo">${fcI('undo')}</button><button class="fcb" id="audRedo" title="Redo">${fcI('redo')}</button></div>
    <div class="audCtl"><button class="fcb" id="audMute" title="Turn all sounds off / on">🔊</button><span style="flex:1"></span>
      <button class="fcb" id="audFirst" title="Start">${fcI('first')}</button><button class="fcb acc" id="audPlay" title="Play">${fcI('play')}</button><button class="fcb" id="audLast" title="End">${fcI('last')}</button>
      <span style="flex:1"></span><button class="fcb audAdd" id="audAdd" title="Add a sound">＋</button></div>
    <div class="audMain"><div class="audHeads" id="audHeads"></div><div class="audLane" id="audLane"><canvas id="audCv"></canvas></div></div>
    <div class="audFr"><div style="width:${AUD.headW}px;flex:none"></div><canvas id="audFrCv"></canvas></div>
    <div class="audMenu" id="audMenu" hidden></div>`;
  document.body.appendChild(el); document.body.classList.add('audOpen');
  $('#audX').onclick = audClose;
  $('#audUndo').onclick = () => { const u = AUD.undo.pop(); if (!u) return; AUD.redo.push(audSnap()); audApply(u); audUndoBtns(); };
  $('#audRedo').onclick = () => { const r = AUD.redo.pop(); if (!r) return; AUD.undo.push(audSnap()); audApply(r); audUndoBtns(); };
  $('#audMute').onclick = () => { audPush(); const all = P.sounds.length && P.sounds.every(s => s.mute); P.sounds.forEach(s => s.mute = !all); audChanged(); toast(all ? '🔊 Sounds on' : '🔇 All sounds off'); };
  $('#audPlay').onclick = audPlay;
  $('#audFirst').onclick = () => { if (playing) stopPlay(); AUD.tp = 0.0005; audSync(true); };
  $('#audLast').onclick = () => { if (playing) stopPlay(); AUD.tp = audSec(P.frames.length - 1) + .0005; audSync(true); };
  $('#audAdd').onclick = e => audAddMenu(e.currentTarget);
  audWire(); audUndoBtns(); audHeads();
  addEventListener('resize', audDraw);
  const loop = () => { if (!AUD.open) return; audTick(); AUD.raf = requestAnimationFrame(loop); }; loop();
}
function audClose() {
  if (!AUD.open) return;
  if (recState) stopRecording();
  if (playing) stopPlay();
  AUD.open = false; cancelAnimationFrame(AUD.raf); removeEventListener('resize', audDraw);
  const el = $('#aud'); if (el) el.remove(); document.body.classList.remove('audOpen');
  try { renderSoundRow(); } catch {} saveSoon(); updateUI();
}

/* ---------- play / follow ---------- */
function audPlay() {
  if (playing) { stopPlay(); return; }
  const fi = Math.min(P.frames.length - 1, Math.floor(audFrameAt(AUD.tp)));
  run(async () => { if (fi !== cur.i) await goTo(fi); startPlay(); });
}
function audTick() {
  const pb = $('#audPlay'); if (pb) { const on = !!playing; if (pb.dataset.on !== String(on)) { pb.dataset.on = on; pb.innerHTML = on ? '<b style="font-size:18px">■</b>' : fcI('play'); } }
  if (playing && playing.tStart) {
    const total = totalTicks(), abs = playing.t0 + (performance.now() - playing.tStart) / (1000 / P.fps);
    AUD.tp = (recState ? abs : abs % total) / P.fps; audDraw();
  } else if (recState || window.REC) audDraw();
  const tt = $('#audTime'); if (tt) tt.textContent = audFmt(AUD.tp);
}
// after moving through time: show that frame in the studio
function audSync(now) {
  const fi = clamp(Math.floor(audFrameAt(AUD.tp)), 0, P.frames.length - 1);
  if (fi !== AUD.lastFi || now) { AUD.lastFi = fi; if (typeof fcGo === 'function') fcGo(fi); else goTo(fi); }
  if (!now && typeof fcScrubAt === 'function') fcScrubAt(AUD.tp * P.fps);
  audDraw();
}

/* ---------- drawing ---------- */
function audRowsN() { return Math.max(4, ...P.sounds.map(s => (s.row || 0) + 2)); }
function audHeads() {
  const h = $('#audHeads'); if (!h) return;
  const n = audRowsN();
  h.innerHTML = `<div style="height:30px"></div>` + Array.from({ length: n }, (_, r) => `<div class="audHead" style="height:${AUD.rowH}px">
    <button data-rm="${r}" title="Mute this row">${audRow(r).mute ? '🔇' : '🔈'}</button><button data-rl="${r}" title="Lock this row">${audRow(r).lock ? '🔒' : '🔓'}</button></div>`).join('');
  h.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { audPush(); const r = +b.dataset.rm, o = audRows()[r] = { ...audRow(r) }; o.mute = !o.mute; audChanged(); });
  h.querySelectorAll('[data-rl]').forEach(b => b.onclick = () => { audPush(); const r = +b.dataset.rl, o = audRows()[r] = { ...audRow(r) }; o.lock = !o.lock; audChanged(); });
}
function audGeo() {
  const lane = $('#audLane'), cv = $('#audCv'); if (!lane || !cv) return null;
  const W = lane.clientWidth, H = 30 + audRowsN() * AUD.rowH, d = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  return { lane, cv, W, H, d, cx: W / 2 };
}
const audX = (G, t) => G.cx + (t - AUD.tp) * AUD.pxs;
function audBlock(G, s) { const x0 = audX(G, audStart(s)), x1 = audX(G, audEnd(s)), y0 = 30 + (s.row || 0) * AUD.rowH + 6; return { x0, x1: Math.max(x1, x0 + 24), y0, y1: y0 + AUD.rowH - 12 }; }
function audDraw() {
  if (!AUD.open || !P) return;
  const G = audGeo(); if (!G) return;
  const g = G.cv.getContext('2d'), acc = getComputedStyle(document.documentElement).getPropertyValue('--fcAcc').trim() || '#6fd6c2', accT = getComputedStyle(document.documentElement).getPropertyValue('--fcAccTxt').trim() || '#13827a';
  g.setTransform(G.d, 0, 0, G.d, 0, 0); g.clearRect(0, 0, G.W, G.H);
  // the part before the start is gray
  const x0 = audX(G, 0); if (x0 > 0) { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, x0, G.H); }
  const xe = audX(G, audTotal()); if (xe < G.W) { g.fillStyle = '#fafafa'; g.fillRect(Math.max(0, xe), 30, G.W, G.H); }
  // ruler
  g.fillStyle = '#fff'; g.fillRect(Math.max(0, x0), 0, G.W, 30); g.strokeStyle = '#ccc'; g.fillStyle = '#999'; g.font = '11px system-ui'; g.lineWidth = 1;
  const tA = AUD.tp - G.cx / AUD.pxs, tB = AUD.tp + (G.W - G.cx) / AUD.pxs, stepT = AUD.pxs > 150 ? .1 : AUD.pxs > 50 ? .5 : 1;
  for (let t = Math.max(0, Math.floor(tA / stepT) * stepT); t <= tB; t += stepT) {
    const x = Math.round(audX(G, t)) + .5, big = Math.abs(t - Math.round(t)) < 1e-6;
    g.beginPath(); g.moveTo(x, big ? 6 : 20); g.lineTo(x, 28); g.stroke();
    if (big) g.fillText(audFmt(t).slice(0, 5), x + 4, 15);
  }
  // rows
  g.strokeStyle = '#eee'; for (let r = 0; r <= audRowsN(); r++) { const y = 30 + r * AUD.rowH + .5; g.beginPath(); g.moveTo(0, y); g.lineTo(G.W, y); g.stroke(); }
  // sounds
  for (const s of P.sounds) {
    const B = audBlock(G, s); if (B.x1 < -10 || B.x0 > G.W + 10) continue;
    const sel = AUD.sel === s.id, off = s.mute || audRow(s.row || 0).mute, col = off ? '#aaa' : acc, colT = off ? '#888' : accT, hw = 16;
    g.save(); g.beginPath(); g.roundRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0, 8); g.fillStyle = sel ? '#fff' : off ? '#f4f4f4' : 'rgba(255,255,255,.9)'; g.fill();
    g.lineWidth = sel ? 3 : 1.5; g.strokeStyle = col; g.stroke(); g.clip();
    // waveform
    const b = s._buf;
    if (b) {
      const p = audPeaks(b), mid = (B.y0 + B.y1) / 2 + 6, amp = (B.y1 - B.y0) / 2 - 12; g.fillStyle = col;
      const xa = Math.max(B.x0 + (sel ? hw : 2), 0), xb = Math.min(B.x1 - (sel ? hw : 2), G.W);
      for (let x = xa; x < xb; x += 2) {
        const t = s.ofs + (x - B.x0) / AUD.pxs, i = Math.floor(t * 200), j = Math.max(i + 1, Math.floor((t + 2 / AUD.pxs) * 200));
        let m = 0; for (let k = i; k < j && k < p.length; k++) if (p[k] > m) m = p[k];
        const h = Math.max(.5, m * amp); g.fillRect(x, mid - h, 1.5, h * 2);
      }
    }
    g.fillStyle = colT; g.font = '600 12px system-ui';
    g.fillText(s.name, Math.max(B.x0, 0) + (sel ? hw + 4 : 8), B.y0 + 15);
    const dt = audFmt(s.len); const tw = g.measureText(dt).width; if (B.x1 - B.x0 > tw + 90) g.fillText(dt, B.x1 - tw - (sel ? hw + 4 : 8), B.y0 + 15);
    if (s.lock || audRow(s.row || 0).lock) g.fillText('🔒', B.x1 - 22, B.y1 - 6);
    // grab bars on the ends
    if (sel) {
      g.fillStyle = col; g.fillRect(B.x0, B.y0, hw, B.y1 - B.y0); g.fillRect(B.x1 - hw, B.y0, hw, B.y1 - B.y0);
      g.strokeStyle = '#fff'; g.lineWidth = 2; const ym = (B.y0 + B.y1) / 2;
      for (const xx of [B.x0 + hw / 2, B.x1 - hw / 2]) { g.beginPath(); g.moveTo(xx - 2.5, ym - 9); g.lineTo(xx - 2.5, ym + 9); g.moveTo(xx + 2.5, ym - 9); g.lineTo(xx + 2.5, ym + 9); g.stroke(); }
    }
    g.restore();
  }
  // recording right now: a red block that grows, with the live wiggle
  const R = window.REC;
  if (R && R.levels) {
    const t0 = audSec(R.start), dur = R.levels.length * R.per / R.sr, x0r = audX(G, t0), x1r = audX(G, t0 + dur), y0 = 30 + audFreeRowAt(t0, t0 + Math.max(dur, .1)) * AUD.rowH + 6, y1 = y0 + AUD.rowH - 12;
    g.save(); g.beginPath(); g.roundRect(x0r, y0, Math.max(10, x1r - x0r), y1 - y0, 8); g.fillStyle = '#fff2f1'; g.fill(); g.strokeStyle = '#ff3b30'; g.lineWidth = 2; g.stroke(); g.clip();
    g.fillStyle = '#ff3b30'; const mid = (y0 + y1) / 2 + 6, amp = (y1 - y0) / 2 - 12, wpx = R.per / R.sr * AUD.pxs;
    R.levels.forEach((v, i) => { const x = x0r + i * wpx; if (x < -2 || x > G.W) return; const h = Math.max(.5, Math.min(1, v * 3) * amp); g.fillRect(x, mid - h, Math.max(1, wpx - .5), h * 2); });
    g.font = '700 12px system-ui'; g.fillText('🎤 Recording…', Math.max(x0r, 0) + 8, y0 + 15); g.restore();
  }
  // "now" line
  g.strokeStyle = '#555'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(G.cx, 22); g.lineTo(G.cx, G.H); g.stroke();
  g.fillStyle = '#777'; g.beginPath(); g.moveTo(G.cx - 6, 16); g.lineTo(G.cx + 6, 16); g.lineTo(G.cx, 24); g.fill();
  audDrawFrames(G);
  audMenuPlace(G);
}
function audFreeRowAt(a, b) { let r = 0; while (P.sounds.some(o => (o.row || 0) === r && a < audEnd(o) && b > audStart(o))) r++; return r; }
function audDrawFrames(G) {
  const cv = $('#audFrCv'); if (!cv) return;
  const W = G.W, H = 58, d = G.d;
  if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  const g = cv.getContext('2d'), acc = getComputedStyle(document.documentElement).getPropertyValue('--fcAcc').trim() || '#6fd6c2';
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  const fi = clamp(Math.floor(audFrameAt(AUD.tp)), 0, P.frames.length - 1);
  for (let i = 0; i < P.frames.length; i++) {
    const a = audX(G, audSec(i)), b = audX(G, audSec(i + 1)); if (b < 0) continue; if (a > W) break;
    g.beginPath(); g.roundRect(a + 2, 6, Math.max(4, b - a - 4), H - 12, 7);
    g.fillStyle = i === fi ? 'rgba(111,214,194,.18)' : '#fff'; g.fill(); g.setLineDash(i === fi ? [] : [4, 3]); g.strokeStyle = i === fi ? acc : '#bbb'; g.lineWidth = i === fi ? 2 : 1; g.stroke(); g.setLineDash([]);
    if (b - a > 18) { g.fillStyle = i === fi ? '#13827a' : '#333'; g.font = '700 11px system-ui'; g.textAlign = 'right'; g.fillText(String(i + 1), b - 8, 20); g.textAlign = 'left'; }
  }
}

/* ---------- touching the timeline ---------- */
function audHit(G, x, y) {
  for (const s of P.sounds.slice().reverse()) {
    const B = audBlock(G, s); if (x < B.x0 - 4 || x > B.x1 + 4 || y < B.y0 || y > B.y1) continue;
    const sel = AUD.sel === s.id, edge = sel ? 22 : 12;
    if (B.x1 - B.x0 > 40 || sel) { if (x <= B.x0 + edge) return { s, part: 'l' }; if (x >= B.x1 - edge) return { s, part: 'r' }; }
    return { s, part: 'm' };
  }
  return null;
}
function audWire() {
  const cv = $('#audCv'), lane = $('#audLane'), fr = $('#audFrCv');
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId); AUD.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (AUD.ptrs.size === 2) { const [a, b] = [...AUD.ptrs.values()]; AUD.drag = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), pxs0: AUD.pxs }; return; }
    if (AUD.ptrs.size > 2) return;
    const G = audGeo(), p = pos(e), h = audHit(G, p.x, p.y);
    const locked = h && (h.s.lock || audRow(h.s.row || 0).lock);
    if (h && !locked && (h.part !== 'm' ? AUD.sel === h.s.id || true : true)) {
      const s = h.s; sndNorm(s);
      AUD.drag = { kind: h.part, s, x0: p.x, y0: p.y, moved: false, o: { frame: s.frame, ofs: s.ofs, len: s.len, row: s.row || 0, start: audStart(s), end: audEnd(s) }, pushed: false, wasSel: AUD.sel === s.id };
      if (h.part !== 'm') { AUD.sel = s.id; audMenuHide(); audDraw(); }
    } else AUD.drag = { kind: 'scrub', x0: p.x, y0: p.y, tp0: AUD.tp, moved: false, hit: h, st: lane.scrollTop, cy: e.clientY };
  });
  cv.addEventListener('pointermove', e => {
    if (!AUD.ptrs.has(e.pointerId)) return; AUD.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const D = AUD.drag; if (!D) return;
    if (D.kind === 'pinch') { const [a, b] = [...AUD.ptrs.values()]; if (!b) return; AUD.pxs = clamp(D.pxs0 * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(10, D.d0), 20, 1500); audDraw(); return; }
    const p = pos(e), dx = p.x - D.x0, dy = p.y - D.y0;
    if (!D.moved && Math.hypot(dx, dy) < 6) return;
    D.moved = true;
    if (D.kind === 'scrub') {
      if (playing) stopPlay();
      AUD.tp = clamp(D.tp0 - dx / AUD.pxs, 0, audTotal() + 30); lane.scrollTop = D.st - (e.clientY - D.cy); audSync(); return;
    }
    const s = D.s, o = D.o; if (!D.pushed) { audPush(); D.pushed = true; AUD.sel = s.id; audMenuHide(); }
    const tAt = x => AUD.tp + (x - audGeo().cx) / AUD.pxs;
    if (D.kind === 'm') {   // move: snaps to frames, rows up and down
      const nt = o.start + dx / AUD.pxs; s.frame = clamp(Math.round(audFrameAt(nt)), 0, P.frames.length - 1);
      s.row = clamp(o.row + Math.round(dy / AUD.rowH), 0, audRowsN());
    } else if (D.kind === 'l') {   // left bar: start later or earlier (cuts the beginning)
      const nt = clamp(tAt(p.x), o.start - o.ofs, o.end - .05), nf = clamp(Math.round(audFrameAt(nt)), 0, P.frames.length - 1), ns = audSec(nf);
      const ofs = o.ofs + (ns - o.start); if (ofs >= 0 && ns < o.end - .02) { s.frame = nf; s.ofs = ofs; s.len = o.end - ns; }
    } else {                        // right bar: end sooner or later
      s.len = clamp(o.len + dx / AUD.pxs, .05, (s.dur || 1) - s.ofs);
    }
    audDraw();
  });
  const up = e => {
    if (!AUD.ptrs.has(e.pointerId)) return; AUD.ptrs.delete(e.pointerId);
    const D = AUD.drag; if (AUD.ptrs.size) return; AUD.drag = null; if (!D || D.kind === 'pinch') return;
    if (D.kind === 'scrub') {
      if (!D.moved) { AUD.sel = null; audMenuHide(); if (D.hit) toast('🔒 That row or sound is locked.'); }
      audDraw(); return;
    }
    if (!D.moved) { AUD.sel = D.s.id; if (dblTap('aud' + D.s.id)) audEdit(D.s); else audMenuShow(D.s); audDraw(); return; }   // tap: select + menu. Double-tap: edit
    if (D.kind === 'm') { const r = audFreeRow(D.s, D.s.row); D.s.row = r; }
    audChanged(); AUD.sel = D.s.id; audDraw(); audHeads();
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  lane.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) { AUD.pxs = clamp(AUD.pxs * Math.exp(-e.deltaY * .01), 20, 1500); audDraw(); return; }
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) { if (playing) stopPlay(); AUD.tp = clamp(AUD.tp + (e.deltaX || e.deltaY) / AUD.pxs, 0, audTotal() + 30); audSync(); }
    else lane.scrollTop += e.deltaY;
  }, { passive: false });
  // the frames strip: drag to move through time, tap a frame to go there
  let fd = null;
  fr.addEventListener('pointerdown', e => { fr.setPointerCapture(e.pointerId); fd = { x: e.clientX, tp0: AUD.tp, moved: false }; });
  fr.addEventListener('pointermove', e => { if (!fd) return; const dx = e.clientX - fd.x; if (!fd.moved && Math.abs(dx) < 6) return; fd.moved = true; if (playing) stopPlay(); AUD.tp = clamp(fd.tp0 - dx / AUD.pxs, 0, audTotal() + 30); audSync(); });
  fr.addEventListener('pointerup', e => {
    if (fd && !fd.moved) { const G = audGeo(), r = fr.getBoundingClientRect(), t = AUD.tp + (e.clientX - r.left - G.cx) / AUD.pxs, i = clamp(Math.floor(audFrameAt(t)), 0, P.frames.length - 1); if (playing) stopPlay(); AUD.tp = audSec(i) + .0005; audSync(true); }
    fd = null;
  });
  addEventListener('keydown', audKeys);
}
function audKeys(e) {
  if (!AUD.open) { removeEventListener('keydown', audKeys); return; }
  if (e.target.closest && e.target.closest('input,textarea') || $('#sheets').children.length) return;
  const s = P.sounds.find(x => x.id === AUD.sel);
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (AUD.sel) { AUD.sel = null; audMenuHide(); audDraw(); } else audClose(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && s) { e.preventDefault(); e.stopImmediatePropagation(); audDel(s); }
  else if (e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); audPlay(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopImmediatePropagation(); (e.shiftKey ? $('#audRedo') : $('#audUndo')).click(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); const fi = clamp(Math.floor(audFrameAt(AUD.tp)) + (e.key === 'ArrowLeft' ? -1 : 1), 0, P.frames.length - 1); AUD.tp = audSec(fi) + .0005; audSync(true); }
}

/* ---------- the little menu: copy, edit, delete, split ---------- */
function audMenuShow(s) {
  const m = $('#audMenu'); if (!m) return; AUD.menuFor = s.id;
  m.innerHTML = `<button data-a="copy" title="Copy">⧉<small>Copy</small></button><button data-a="edit" title="Edit">✏️<small>Edit</small></button><button data-a="del" title="Delete">🗑<small>Delete</small></button><button data-a="split" title="Split at the line">✂️<small>Split</small></button>`;
  m.hidden = false;
  m.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const x = P.sounds.find(y => y.id === AUD.menuFor); if (!x) return audMenuHide();
    ({ copy: audCopy, edit: audEdit, del: audDel, split: audSplit })[b.dataset.a](x);
  });
  audDraw();
}
function audMenuHide() { const m = $('#audMenu'); if (m) m.hidden = true; AUD.menuFor = null; }
function audMenuPlace(G) {
  const m = $('#audMenu'); if (!m || m.hidden) return;
  const s = P.sounds.find(y => y.id === AUD.menuFor); if (!s) return audMenuHide();
  const B = audBlock(G, s), lr = G.lane.getBoundingClientRect(), mw = m.offsetWidth || 230, mh = m.offsetHeight || 52;
  let x = lr.left + clamp(G.cx, Math.max(B.x0, 0), Math.min(B.x1, G.W)) - mw / 2, y = lr.top + B.y1 - G.lane.scrollTop + 6;
  if (y + mh > innerHeight - 70) y = lr.top + B.y0 - G.lane.scrollTop - mh - 6;
  m.style.left = clamp(x, 6, innerWidth - mw - 6) + 'px'; m.style.top = clamp(y, 6, innerHeight - mh - 6) + 'px';
}
function audCopy(s) {
  audPush(); sndNorm(s);
  const n = { ...s, id: uid(), name: s.name.replace(/( copy)*$/, '') + ' copy' };
  n.frame = clamp(Math.round(audFrameAt(audEnd(s))), 0, P.frames.length - 1); n.row = audFreeRow(n, s.row || 0);
  P.sounds.push(n); AUD.sel = n.id; audChanged(); audMenuShow(n); toast('⧉ Copied');
}
function audDel(s) { audPush(); P.sounds.splice(P.sounds.indexOf(s), 1); AUD.sel = null; audChanged(); toast('🗑 Sound deleted (↶ to bring it back)'); }
function audSplit(s) {
  sndNorm(s);
  const f = Math.round(audFrameAt(AUD.tp)), t = audSec(f);
  if (t <= audStart(s) + .02 || t >= audEnd(s) - .02) return toast('Move the line onto the sound where you want to cut it.');
  audPush();
  const cut = t - audStart(s), n = { ...s, id: uid(), frame: f, ofs: s.ofs + cut, len: s.len - cut };
  s.len = cut; P.sounds.push(n); AUD.sel = n.id; audChanged(); toast('✂️ Split in two');
}
function audEdit(s) {
  audMenuHide();
  const S = typeof fcSheet === 'function' ? fcSheet : sheet;
  const b = S(`${X}<h2>✏️ Edit sound</h2>
    <h3>NAME</h3><input class="field" id="aeN" maxlength="30" value="${esc(s.name)}">
    <h3>VOLUME <span id="aeVv">${Math.round(s.vol * 100)}%</span></h3><input type="range" id="aeV" min="0" max="200" value="${Math.round(s.vol * 100)}" style="width:100%">
    <div class="row" style="margin-top:10px"><button class="tb" id="aeP">▶ LISTEN</button><button class="tb" id="aeM">${s.mute ? '🔇 MUTED' : '🔈 ON'}</button><button class="tb" id="aeL">${s.lock ? '🔒 LOCKED' : '🔓 NOT LOCKED'}</button><button class="tb" id="aeF">↺ FULL LENGTH</button></div>
    <div class="row" style="margin-top:10px"><button class="tb red" id="aeOk">✓ DONE</button></div>
    <p class="note" style="margin-top:14px;text-align:right"><a href="#" id="aeMore" style="color:#999;font-size:12px">more sound settings…</a></p>`, () => audChanged());
  audPush();
  b.querySelector('#aeN').oninput = e => { s.name = e.target.value.slice(0, 30) || 'Sound'; };
  b.querySelector('#aeV').oninput = e => { s.vol = e.target.value / 100; b.querySelector('#aeVv').textContent = e.target.value + '%'; };
  b.querySelector('#aeP').onclick = () => previewSound(s);
  b.querySelector('#aeM').onclick = e => { s.mute = !s.mute; e.target.textContent = s.mute ? '🔇 MUTED' : '🔈 ON'; };
  b.querySelector('#aeL').onclick = e => { s.lock = !s.lock; e.target.textContent = s.lock ? '🔒 LOCKED' : '🔓 NOT LOCKED'; };
  b.querySelector('#aeF').onclick = () => { s.ofs = 0; s.len = s.dur; s.row = audFreeRow(s, s.row || 0); toast('↺ Back to its full length'); };
  b.querySelector('#aeOk').onclick = () => b.close();
  b.querySelector('#aeMore').onclick = e => { e.preventDefault(); b.close(); soundSheet(); };
}

/* ---------- ＋ add a sound ---------- */
function audAddMenu(anchor) {
  const here = () => { const f = clamp(Math.floor(audFrameAt(AUD.tp)), 0, P.frames.length - 1); return run(async () => { if (f !== cur.i) await goTo(f); }); };
  const after = s => { if (!s) return; s.row = audFreeRow(s, 0); AUD.sel = s.id; audChanged(); };
  popMenu(anchor, [
    { t: '🎤 Record voice', fn: async () => { await here(); startRecording(); } },
    { t: '🎵 Sound effects', fn: async () => { await here(); sfxSheet(); } },
    { t: '📁 Sound file (mp3, m4a, wav…)', fn: async () => { await here(); pickSoundFile(false, after); } },
    { t: '🎞️ Sound from a video', fn: async () => { await here(); pickSoundFile(true, after); } },
  ]);
}
// new sounds (sound effects, recordings) go to a free row
function audNewSound(s) { if (!AUD.open || !s) return; s.row = audFreeRow(s, 0); AUD.sel = s.id; audChanged(); }

/* ---------- the live wiggle while recording (also on the STOP button) ---------- */
function recWaveLoop() {
  const R = window.REC, c = $('#recWave'); if (!R) return;
  if (c) {
    const g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H); g.fillStyle = '#fff';
    const L = R.levels, n = Math.floor(W / 3);
    for (let i = 0; i < n; i++) { const v = L[L.length - n + i] || 0, h = Math.max(1, Math.min(1, v * 3) * H / 2); g.fillRect(i * 3, H / 2 - h, 2, h * 2); }
  }
  requestAnimationFrame(recWaveLoop);
}
