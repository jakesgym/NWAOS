/* ============================================================
   FlipaClip-style screen for NWAOS Animation Maker.
   Uses the studio's own engine (index.html). Everything here is
   named fc… so it never clashes with the studio's names.
   ============================================================ */
'use strict';

const FCI = {
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  first: '<path d="M6 5v14"/><path d="M18 5 9 12l9 7z"/>',
  last: '<path d="M18 5v14"/><path d="M6 5l9 7-9 7z"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  share: '<path d="M12 3v13"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  dots: '<circle cx="12" cy="5" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="19" r="1.7" fill="currentColor"/>',
  more: '<circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  trash: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  paste: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 11h6M9 15h4"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  brush: '<path d="M15 4l5 5-10 10H5v-5z"/><path d="M13 6l5 5"/>',
  eraser: '<path d="M8 20h12"/><path d="M3.5 14.5 13 5l6 6-9 9H8z"/><path d="m8.5 9.5 6 6"/>',
  fill: '<path d="M4 11l7-7 7 7-7 7z"/><path d="M4 11h14"/><path d="M20 14s2 2.6 2 4a2 2 0 0 1-4 0c0-1.4 2-4 2-4z" fill="currentColor"/>',
  text: '<path d="M5 7V4h14v3"/><path d="M12 4v16"/><path d="M9 20h6"/>',
  lasso: '<ellipse cx="12" cy="9" rx="8" ry="5" stroke-dasharray="3 3"/><path d="M7 13c-1.5 2.5 0 5 3 5"/>',
  ruler: '<rect x="2" y="8" width="20" height="8" rx="1" transform="rotate(-30 12 12)"/><path d="m7 13 1.5 2.5M10 11.5l1 1.7M13 9.8l1.5 2.5M16 8.2l1 1.7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
};
const fcI = k => `<svg viewBox="0 0 24 24">${FCI[k]}</svg>`;
const fcGrip = () => `<div class="fcGrip" title="Drag to move"><i>${'<b></b>'.repeat(6)}</i></div>`;
const FC_MAIN_TOOLS = [['brush', 'Pen / brush (P)'], ['eraser', 'Eraser (E)'], ['fill', 'Fill (F)'], ['text', 'Text (T)'], ['lasso', 'Lasso (L)']];
const FC_MORE_TOOLS = [['blur', '🌫️', 'Blur'], ['smudge', '👆', 'Smudge'], ['shape', '⬜', 'Shapes'], ['magic', '✂️', 'Magic cut'], ['move', '✋', 'Move'],
  ['camera', '🎥', 'Camera'], ['picker', '💧', 'Pick a color'], ['ruler', '📏', 'Ruler'], ['chars', '🐌', 'NWAOS characters']];
const fcOn = () => document.body.classList.contains('fc');
function fcTheme() {
  const T = st.theme = Object.assign({ btn: '#ffffff', bg: '#f2f2f2', acc: 'auto' }, st.theme || {});
  if (T.acc === '#3fb26f') T.acc = 'auto';   // the old green default: now the picked color follows the site's 🎨 colors
  const lum = h => { const [r, g, b] = fcHex2Rgb(h); return (r * 299 + g * 587 + b * 114) / 1000; };
  const bs = document.body.style;
  bs.setProperty('--fcBtn', T.btn); bs.setProperty('--fcBg', T.bg);
  if (T.acc === 'auto') { bs.removeProperty('--fcAcc'); bs.removeProperty('--fcAccTxt'); bs.removeProperty('--fcOnAcc'); }
  else { bs.setProperty('--fcAcc', T.acc); bs.setProperty('--fcAccTxt', T.acc); bs.setProperty('--fcOnAcc', lum(T.acc) > 150 ? '#111' : '#fff'); }
  bs.setProperty('--fcInk', lum(T.btn) < 120 ? '#ffffff' : '#2b2b2b');
}
function fcSheet(html, onClose) { const b = sheet(html, onClose); b.querySelector('.sheet').classList.add('fcs'); return b; }
let fcSaveT = 0;
const fcSave = () => { clearTimeout(fcSaveT); fcSaveT = setTimeout(saveSt, 250); };

/* ---------- build the screen ---------- */
function fcBuild() {
  const app = $('#app'), stage = $('#stage');
  const top = document.createElement('header'); top.id = 'fcTop';
  top.innerHTML = `
    <div class="fcg" data-g="topL"><button class="fcb" id="fcX" title="Close">${fcI('x')}</button></div>
    <div class="mid"><div class="fcSeg" data-g="seg"><button data-m="studio">Studio</button><button data-m="classic">Classic</button></div></div>
    <div class="fcg" data-g="topR"><button class="fcb hid" id="fcFit" title="Fit to screen">${fcI('fit')}</button>
      <button class="fcb" id="fcShare" title="Make a movie or GIF">${fcI('share')}</button><button class="fcb" id="fcDots" title="Menu">${fcI('dots')}</button></div>`;
  app.insertBefore(top, app.firstChild);
  const bot = document.createElement('footer'); bot.id = 'fcBot';
  bot.innerHTML = `<div class="fcHandle" id="fcHandle" title="Drag up for layer rows"></div>
    <div class="fcg" data-g="undo"><button class="fcb" id="fcUndo" title="Undo (Ctrl+Z)">${fcI('undo')}</button><button class="fcb" id="fcRedo" title="Redo (Ctrl+Y)">${fcI('redo')}</button></div>
    <div class="fcg frames" data-g="frames">
      <button class="fcb fcLayerBtn" id="fcLayer" title="Layers"><canvas width="68" height="52"></canvas><span>Layer 1</span></button>
      <button class="fcb" id="fcFirst" title="First frame">${fcI('first')}</button>
      <div class="fcStrip" id="fcStrip"></div>
      <button class="fcb acc" id="fcPlay" title="Play (Space)">${fcI('play')}</button>
      <button class="fcb" id="fcLast" title="Last frame">${fcI('last')}</button>
      <span class="fcTime" id="fcTime">00:00.01</span></div>
    <div class="fcg" data-g="media"><button class="fcb" id="fcMedia" title="Image / Video">${fcI('image')}</button><button class="fcb" id="fcAudio" title="Add audio">${fcI('music')}</button>
      <button class="fcb" id="fcClear" title="Clear this layer on this frame">${fcI('trash')}</button></div>
    <div class="fcg" data-g="clip"><button class="fcb" id="fcCopy" title="Copy this frame">${fcI('copy')}</button><button class="fcb" id="fcPaste" title="Paste onto this frame">${fcI('paste')}</button></div>`;
  app.appendChild(bot);
  const tools = document.createElement('div'); tools.id = 'fcTools'; tools.className = 'fcFloat';
  tools.innerHTML = fcGrip() + FC_MAIN_TOOLS.map(([k, n]) => `<button class="fcb fcTool" data-fct="${k}" data-nm="${n.split(' (')[0].split(' / ')[0]}" title="${n} (tap twice for options)">${fcI(k)}</button>`).join('') +
    `<button class="fcb fcTool" id="fcMoreT" data-nm="More" title="More tools">${fcI('more')}</button>`;
  stage.appendChild(tools);
  const opt = document.createElement('div'); opt.id = 'fcOpt'; opt.className = 'fcFloat'; stage.appendChild(opt);
  const pf = document.createElement('div'); pf.id = 'fcPF'; pf.className = 'fcFloat';
  pf.innerHTML = fcGrip() + `<button class="fcb" data-pf="undo">${fcI('undo')}</button><button class="fcb" data-pf="redo">${fcI('redo')}</button>
    <button class="fcb" data-pf="first">${fcI('first')}</button><button class="fcb acc" data-pf="play">${fcI('play')}</button><button class="fcb" data-pf="last">${fcI('last')}</button><span class="fcTime" id="fcTime2"></span>`;
  stage.appendChild(pf);
  const rows = document.createElement('div'); rows.id = 'fcRows';
  rows.innerHTML = `<div class="fcHandle" id="fcHandle2"></div><div class="fcRowsIn" id="fcRowsIn"></div><div class="fcMini" id="fcMini" hidden><canvas id="fcMiniCv"></canvas>
    <div class="r"><button class="fcb acc" id="fcMiniPlay">${fcI('play')}</button><span class="fcTime" id="fcMiniT"></span><span style="flex:1"></span><button class="fcb" id="fcMiniX" title="Close">${fcI('x')}</button></div></div>`;
  stage.appendChild(rows);
  const pk = document.createElement('img'); pk.id = 'fcPeekImg'; pk.hidden = true; pk.alt = ''; stage.insertBefore(pk, stage.children[1] || null);
  const lay = document.createElement('div'); lay.id = 'fcLayers'; document.body.appendChild(lay);
  const peek = document.createElement('div'); peek.id = 'fcPeek';
  peek.innerHTML = `<div class="fcHandle" id="fcHandle3" title="Pull up the bar"></div><button class="pk" id="fcPkAdd" title="New frame">＋</button><button class="pk acc" id="fcPkPlay" title="Play">${fcI('play')}</button>`;
  stage.appendChild(peek);
  const home = document.createElement('div'); home.id = 'fcHome'; document.body.appendChild(home);
  fcWire();
}

/* ---------- turning it on and off ---------- */
function fcSet(on) {
  st.fcUI = on ? 'flip' : 'nwaos'; saveSt();
  document.body.classList.toggle('fc', on);
  fcMode(st.fcMode || 'studio', true);
  requestAnimationFrame(() => { fit(); fcAll(); });
  if (!on) { document.body.classList.remove('fcRowsOpen'); $('#fcLayers').classList.remove('open'); }
}
function fcMode(m, quiet) {
  st.fcMode = m; fcSave();
  document.body.classList.toggle('fcClassic', m === 'classic');
  document.querySelectorAll('#fcTop [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  if (m === 'classic') { document.body.classList.remove('fcRowsOpen'); if (!st.tlBig) { st.tlBig = true; saveSt(); } }
  if (fcOn() && P) { renderTimeline(); requestAnimationFrame(() => { fit(); fcPlaceAll(); }); }
  if (!quiet) toast(m === 'classic' ? 'Classic: every layer gets its own row.' : 'Studio');
}

/* ---------- events from the studio ---------- */
function fcEvent(k, a) {
  if (!P) return;
  if (k === 'tl') { fcStrip(); fcRowsRender(); fcMark(); fcUI(); if (fcHomeWait && P.id !== fcHomeWait) { fcHomeWait = false; fcHomeClose(); } }
  else if (k === 'mark') { fcMark(); fcRowsMark(); fcUI(); fcStripBar(); }
  else if (k === 'thumb') { fcThumb(a); fcRowsCol(a); fcLayerThumb(); }
  else if (k === 'ui') fcUI();
  else if (k === 'play') { fcPlayIc(a); fcFull(a && !(playing && playing.rec) && st.playFull !== false); }
  else if (k === 'pf') { fcMarkStrip(a, false); fcTimeSet(a); }
  else if (k === 'view') $('#fcFit').classList.toggle('hid', !V.custom);
}
function fcAll() { fcPrefs(); if (!P || !fcOn()) return; fcStrip(); fcRowsRender(); fcMark(); fcUI(); fcPlaceAll(); $('#fcFit').classList.toggle('hid', !V.custom); }

/* ---------- frame strip (Studio) ---------- */
const fcFH = () => innerWidth < 700 ? 40 : 52, fcFW = () => Math.round(clamp(fcFH() * CW / CH, 30, 110));
function fcStrip() {
  const s = $('#fcStrip'); if (!s) return; const w = fcFW();
  const half = Math.max(0, s.clientWidth / 2 - w / 2); fcStripW = s.clientWidth;
  s.innerHTML = `<i class="sp" style="flex:0 0 ${half}px"></i>` + P.frames.map((f, i) => `<button class="fcFr${i === cur.i ? ' on' : ''}${f.ghost ? ' gst' : ''}${(f.hold || 1) > 1 ? ' multi' : ''}" data-ff="${i}" style="width:${fcHoldW(f.hold)}px;height:${fcFH()}px">${fcFrIn(f, i)}</button>`).join('') +
    Array.from({ length: fcGhostN() }, (_, k) => `<button class="fcGh" data-gf="${k}" style="width:${w}px;height:${fcFH()}px" title="Not made yet: tap it to draw on it"><b>${P.frames.length + k + 1}</b></button>`).join('') +
    `<button class="fcAdd" id="fcAdd" style="width:${w}px;height:${fcFH()}px" title="New frame (hold for more)">＋</button>` +
    `<i class="sp" style="flex:0 0 ${Math.max(0, half - w - 6)}px"></i>`;
  s.querySelectorAll('[data-ff]').forEach(el => { el._held = onHold(el, () => frameMenu(+el.dataset.ff, el)); });
  const add = $('#fcAdd'); add._held = onHold(add, () => addMenu(add));
  fcStripBar(); fcSndBar();
}
// the sound bar above the frames: one thin bar per sound, lined up with the frames. Tap it to open 🎵 Audio
// dotted "not made yet" frames under the part of a sound that goes past your last frame
function fcGhostN() {
  if (!P || !P.sounds.length) return 0;
  const end = Math.max(...P.sounds.map(x => ticksBefore(Math.min(x.frame, P.frames.length)) + sndNorm(x).len * P.fps));
  return clamp(Math.ceil(end - totalTicks() - .01), 0, 600);
}
function fcSndBar() {
  const s = $('#fcStrip'); if (!s || !P) return;
  s.querySelectorAll('.fcSnd,.fcSndLine').forEach(e => e.remove());
  const on = P.sounds.length > 0; s.classList.toggle('hasSnd', on);
  let arrow = document.getElementById('fcNow');
  if (on && !arrow) { arrow = document.createElement('i'); arrow.id = 'fcNow'; s.parentNode.appendChild(arrow); }
  if (arrow) { arrow.hidden = !on; if (on) { arrow.style.left = (s.offsetLeft + s.clientWidth / 2) + 'px'; arrow.style.top = (s.offsetTop + 2 + 26) + 'px'; } }
  if (!on) return;
  const els = [...s.querySelectorAll('.fcFr')]; if (!els.length) return;
  if (P.sounds.some(x => !x._buf)) { if (!fcSndBar.loading) { fcSndBar.loading = true; loadSoundBufs().then(() => { fcSndBar.loading = false; fcSndBar(); }); } }
  const xAt = t => {   // where a time (in seconds) is in the strip
    const tk = t * P.fps; let a = 0;
    for (let i = 0; i < P.frames.length; i++) { const h = P.frames[i].hold || 1, el = els[i]; if (tk < a + h) return el.offsetLeft + (tk - a) / h * el.offsetWidth; a += h; }
    const gh = s.querySelectorAll('.fcGh'), k = Math.floor(tk - a), fr = tk - a - k;
    if (gh[k]) return gh[k].offsetLeft + fr * gh[k].offsetWidth;
    if (gh.length) { const g2 = gh[gh.length - 1]; return g2.offsetLeft + g2.offsetWidth; }
    const last = els[els.length - 1], step = fcFW() + 6; return last.offsetLeft + last.offsetWidth + (tk - a) * step;
  };
  const H = 26, line = document.createElement('i'); line.className = 'fcSndLine';
  line.style.cssText = `left:${els[0].offsetLeft}px;width:${Math.max(xAt(Math.max(...P.sounds.map(x => ticksBefore(Math.min(x.frame, P.frames.length)) / P.fps + sndNorm(x).len))), els[els.length - 1].offsetLeft + els[els.length - 1].offsetWidth) - els[0].offsetLeft}px;top:${2 + H / 2}px`;
  line.onclick = () => typeof audOpen === 'function' && audOpen(); s.appendChild(line);
  const d = Math.min(2, devicePixelRatio || 1);
  P.sounds.forEach(x => {
    sndNorm(x); const t0 = ticksBefore(Math.min(x.frame, P.frames.length)) / P.fps, a = xAt(t0), b = xAt(t0 + x.len), w = Math.max(4, Math.round(b - a));
    const c = document.createElement('canvas'); c.className = 'fcSnd' + (x.mute ? ' off' : ''); c.title = '🔊 ' + x.name + ' (tap to open Audio)';
    c.width = Math.min(8000, w * d); c.height = H * d; c.style.cssText = `left:${a}px;width:${w}px;top:2px;height:${H}px`;
    const g = c.getContext('2d'); g.scale(c.width / w, d); g.fillStyle = x.mute ? '#aaa' : '#4a6cf0';
    if (x._buf && typeof audPeaks === 'function') {
      const p = audPeaks(x._buf), mid = H / 2, amp = H / 2 - 1;
      for (let px = 0; px < w; px += 1.5) {
        const i0 = Math.floor((x.ofs + px / w * x.len) * 200), i1 = Math.max(i0 + 1, Math.floor((x.ofs + (px + 1.5) / w * x.len) * 200));
        let m = 0; for (let k = i0; k < i1 && k < p.length; k++) if (p[k] > m) m = p[k];
        if (m > .02) { const h = m * amp; g.fillRect(px, mid - h, 1.5, h * 2); }
      }
    }
    c.onclick = e => { e.stopPropagation(); typeof audOpen === 'function' && audOpen(); };
    s.appendChild(c);
  });
}
// hear the sound while you slide through frames
let fcScrubSrcs = [], fcScrubLoad = false;
function fcScrubSound(i, tick) {
  if (!P || !P.sounds.length || playing || recState) return;
  if (P.sounds.some(x => !x._buf)) { if (!fcScrubLoad) { fcScrubLoad = true; loadSoundBufs().finally(() => { fcScrubLoad = false; }); } return; }
  fcScrubSrcs.forEach(x => { try { x.stop(); } catch {} }); fcScrubSrcs = [];
  const ctx = AC(), t = (tick != null ? tick : ticksBefore(i)) / P.fps, dur = Math.max(.09, Math.min(.35, (P.frames[i] ? P.frames[i].hold || 1 : 1) / P.fps));
  for (const x of P.sounds) {
    if (!x._buf || x.mute || (P.audRows && P.audRows[x.row || 0] && P.audRows[x.row || 0].mute)) continue;
    sndNorm(x); const st0 = ticksBefore(Math.min(x.frame, P.frames.length)) / P.fps, into = t - st0;
    if (into < 0 || into >= x.len) continue;
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = x._buf; src.connect(g).connect(ctx.destination);
    const now = ctx.currentTime, len = Math.min(dur, x.len - into); g.gain.setValueAtTime(x.vol, now); g.gain.setValueAtTime(x.vol, now + Math.max(0, len - .03)); g.gain.linearRampToValueAtTime(0, now + len);
    src.start(now, x.ofs + into, len); fcScrubSrcs.push(src);
  }
}
// what's inside a frame in the strip. A long frame is cut into little connected boxes, one per beat
function fcFrIn(f, i) {
  const h = f.hold || 1, im = f.url ? `<img src="${f.url}" alt="">` : '';
  if (h <= 1) return im + `<b>${i + 1}</b>`;
  const w = fcFW(), here = fcSubFor === i ? fcSub : -1;
  return Array.from({ length: h }, (_, k) => `<span class="cl${k === here ? ' here' : ''}" data-cl="${k}" style="width:${w}px">${im}${k === 0 ? `<b>${i + 1}</b><u>×${h}</u>` : ''}</span>`).join('');
}
let fcSub = 0, fcSubFor = -1, fcNearSub = 0;   // which little box of a long frame you're on
// how wide a frame looks in the strip: longer frames look longer (up to 6 wide)
function fcHoldW(h) { const w = fcFW(); h = h || 1; return Math.round(w * h + 6 * (h - 1)); }
// the little bar on the end of the frame you're on: drag it to make the frame last longer
function fcStripBar() {
  document.querySelectorAll('#fcStrip .xb').forEach(e => e.remove());
  const el = document.querySelector(`.fcFr[data-ff="${cur.i}"]`); if (!el || playing) return;
  const bar = document.createElement('i'); bar.className = 'xb'; bar.title = 'Drag to make this frame last longer'; el.appendChild(bar);
  bar.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); bar.setPointerCapture(e.pointerId);
    const f = P.frames[cur.i], h0 = f.hold || 1, x0 = e.clientX, step = fcFW() + 6; let moved = false;
    const tip = document.createElement('div'); tip.className = 'fcBubble'; document.body.appendChild(tip);
    const show = () => { const r = el.getBoundingClientRect(); tip.style.left = r.right + 'px'; tip.style.top = r.top + 'px'; tip.textContent = `×${f.hold} · ${(f.hold / P.fps).toFixed(2)} s`; };
    show();
    const mv = ev => { if (Math.abs(ev.clientX - x0) > 4) moved = true; f.hold = clamp(h0 + Math.round((ev.clientX - x0) / step), 1, 240); el.style.width = fcHoldW(f.hold) + 'px'; show(); };
    const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); tip.remove();
      if (f.hold !== h0) { renderTimeline(); saveSoon(); } };
    bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  });
  bar.addEventListener('click', e => e.stopPropagation());
}
function fcThumb(i) {
  const el = document.querySelector(`.fcFr[data-ff="${i}"]`), f = P.frames[i]; if (!el || !f) return;
  el.innerHTML = fcFrIn(f, i);
  if (i === cur.i) fcStripBar();
}
// the frame you're on always sits in the middle of the strip; slide the strip and whatever reaches the middle becomes the frame
let fcStripW = 0, fcAuto = false, fcTouch = false, fcShown = -1, fcScT = 0, fcGoT = null, fcGoBusy = false;
function fcStripOn(i) { document.querySelectorAll('.fcFr.on').forEach(e => e.classList.remove('on')); const el = document.querySelector(`.fcFr[data-ff="${i}"]`); if (el) el.classList.add('on'); return el; }
// slide the strip smoothly (our own animation, so it feels the same on every device)
let fcGl = null;
function fcGlideStop() { if (fcGl) { cancelAnimationFrame(fcGl.raf); fcGl = null; } }
function fcGlide(s, to) {
  to = Math.max(0, Math.min(to, s.scrollWidth - s.clientWidth));
  if (fcGl && Math.abs(fcGl.to - to) < 2) return;            // already sliding there
  fcGlideStop();
  const from = s.scrollLeft, dist = to - from; if (Math.abs(dist) < 1) return;
  const dur = clamp(180 + Math.abs(dist) * .25, 200, 420), t0 = performance.now();
  const G = fcGl = { to, raf: 0 };
  const step = now => {
    if (fcGl !== G) return;
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    fcAuto = true; clearTimeout(fcScT); fcScT = setTimeout(fcScrollEnd, 160);
    s.scrollLeft = from + dist * e;
    if (k < 1) G.raf = requestAnimationFrame(step); else fcGl = null;
  };
  G.raf = requestAnimationFrame(step);
}
function fcCenter(i, smooth) {
  const s = $('#fcStrip'), el = document.querySelector(`.fcFr[data-ff="${i}"]`); if (!s || !el || !s.clientWidth) return;
  if (Math.abs(s.clientWidth - fcStripW) > 2) { fcStrip(); return fcCenter(i, false); }   // the bar changed size: fix the room at the ends
  const f = P.frames[i], h = (f && f.hold) || 1, sub = fcSubFor === i ? clamp(fcSub, 0, h - 1) : 0, cw = fcFW() + 6;
  const sr = s.getBoundingClientRect(), er = el.getBoundingClientRect(), cx = h > 1 ? er.left + sub * cw + fcFW() / 2 : er.left + er.width / 2, d = cx - (sr.left + sr.width / 2);
  el.querySelectorAll('.cl').forEach((c, k) => c.classList.toggle('here', k === sub));
  if (Math.abs(d) < 1.5) return;
  fcAuto = true; clearTimeout(fcScT); fcScT = setTimeout(fcScrollEnd, 220);
  if (smooth) fcGlide(s, s.scrollLeft + d); else { fcGlideStop(); s.scrollLeft += d; }
}
function fcMarkStrip(i, smooth) {
  fcShown = i; if (!fcStripOn(i)) return;
  if (!fcTouch) fcCenter(i, smooth);
}
function fcNearest() {
  const s = $('#fcStrip'), mid = s.scrollLeft + s.clientWidth / 2, base = s.offsetLeft; let best = cur.i, bd = 1e9;
  let inside = null;
  s.querySelectorAll('.fcFr').forEach(el => {
    const l = el.offsetLeft - base, r = l + el.offsetWidth;
    if (mid >= l - 3 && mid <= r + 3 && inside === null) { inside = +el.dataset.ff; fcNearSub = clamp(Math.floor((mid - l) / (fcFW() + 6)), 0, (P.frames[inside].hold || 1) - 1); }
    const c = l + el.offsetWidth / 2, d = Math.abs(c - mid); if (d < bd) { bd = d; best = +el.dataset.ff; }
  });
  if (inside !== null) return inside;
  fcNearSub = 0; return best;
}
function fcScroll() {
  clearTimeout(fcScT); fcScT = setTimeout(fcScrollEnd, 130);
  if (fcAuto || playing || !P) return;
  fcScrubAt(fcTickAtMid());
  const g = fcNearestGhost();
  if (g === null || g !== fcShownG) document.querySelectorAll('.fcGh.on').forEach(e => e.classList.remove('on'));
  if (g !== null) { if (fcShownG !== g || fcShown !== -2) { fcShownG = g; fcShown = -2; fcStripOn(-1); const ge = document.querySelector(`.fcGh[data-gf="${g}"]`); if (ge) ge.classList.add('on'); fcPeekShow(0, true); } return; }
  fcShownG = null;
  const i = fcNearest(); if (i === fcShown) return;
  fcShown = i; fcStripOn(i); fcPeekShow(i); fcTimeSet(i);
}
// the exact time (in beats) under the middle of the strip, between frames too
function fcTickAtMid() {
  const s = $('#fcStrip'), mid = s.scrollLeft + s.clientWidth / 2;
  const els = s.querySelectorAll('.fcFr');
  for (const el of els) { const l = el.offsetLeft, r = l + el.offsetWidth; if (mid >= l && mid <= r + 6) { const i = +el.dataset.ff, h = P.frames[i].hold || 1; return ticksBefore(i) + clamp((mid - l) / Math.max(1, el.offsetWidth), 0, .999) * h; } }
  for (const el of s.querySelectorAll('.fcGh')) { const l = el.offsetLeft, r = l + el.offsetWidth; if (mid >= l && mid <= r + 6) return totalTicks() + +el.dataset.gf + clamp((mid - l) / Math.max(1, el.offsetWidth), 0, .999); }
  return null;
}
// smooth scrubbing: little overlapping bits of sound that fade in and out, following your finger
let fcGrainT = 0, fcGrainTick = null;
function fcScrubAt(tick) {
  if (tick == null || !P || !P.sounds.length || playing || recState) return;
  if (P.sounds.some(x => !x._buf)) { if (!fcScrubLoad) { fcScrubLoad = true; loadSoundBufs().finally(() => { fcScrubLoad = false; }); } return; }
  const now = performance.now(); if (now - fcGrainT < 40 || (fcGrainTick !== null && Math.abs(tick - fcGrainTick) < .02)) return;
  fcGrainT = now; fcGrainTick = tick;
  fcPlayBit(tick / P.fps, .1);
}
function fcPlayBit(t, dur) {
  const ctx = AC(), now = ctx.currentTime, fade = Math.min(.02, dur / 4);
  for (const x of P.sounds) {
    if (!x._buf || x.mute || (P.audRows && P.audRows[x.row || 0] && P.audRows[x.row || 0].mute)) continue;
    sndNorm(x); const into = t - ticksBefore(Math.min(x.frame, P.frames.length)) / P.fps;
    if (into < 0 || into >= x.len) continue;
    const len = Math.min(dur, x.len - into); if (len < .01) continue;
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = x._buf; src.connect(g).connect(ctx.destination);
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(x.vol, now + fade); g.gain.setValueAtTime(x.vol, now + Math.max(fade, len - fade)); g.gain.linearRampToValueAtTime(0, now + len);
    src.start(now, x.ofs + into, len + .01); fcScrubSrcs.push(src); src.onended = () => { const k = fcScrubSrcs.indexOf(src); if (k >= 0) fcScrubSrcs.splice(k, 1); };
  }
}
// is the middle of the strip over a dotted "not made yet" frame? (so you hear sounds there too)
let fcShownG = null;
function fcNearestGhost() {
  const s = $('#fcStrip'), gh = s.querySelectorAll('.fcGh'); if (!gh.length) return null;
  const fr = s.querySelectorAll('.fcFr'), last = fr[fr.length - 1], mid = s.scrollLeft + s.clientWidth / 2; if (!last || mid < last.offsetLeft + last.offsetWidth) return null;
  let best = null, bd = 1e9; gh.forEach(el => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = +el.dataset.gf; } });
  return best;
}
function fcScrollEnd() {
  if (fcAuto) { fcAuto = false; return; }
  if (playing || !P) return;
  if (!fcTouch) { const g = fcNearestGhost(); if (g !== null) { fcShownG = null; ghostTo(g); return; } }   // let go over a dotted frame: go to it
  if (fcTouch) { fcScT = setTimeout(fcScrollEnd, 130); const i = fcNearest(); fcSub = fcNearSub; fcSubFor = i; if (i !== cur.i || fcGoT !== null) fcGo(i); return; }
  const i = fcNearest(); fcSub = fcNearSub; fcSubFor = i; if (i !== cur.i || fcGoT !== null) fcGo(i); else fcCenter(i, true);
}
// go to a frame: show its picture right away, then load it for drawing (quick taps don't pile up)
function fcGo(i) {
  if (!P || playing) return;
  fcGoT = i; fcShown = i; fcStripOn(i); fcPeekShow(i); fcTimeSet(i);
  if (fcGoBusy) return; fcGoBusy = true;
  run(async () => {
    try { while (fcGoT !== null) { const t = fcGoT; fcGoT = null; if (t !== cur.i) { try { await goTo(t); } catch (e) { console.warn('go to frame, trying again', e); await wait(60); await loadFrame(t); } } } }
    finally { fcGoBusy = false; fcGoT = null; fcPeekHide(); if (!fcTouch) fcCenter(cur.i, true); }
  });
}
const fcViewUrls = new Map();
function fcViewUrl(b) {
  let u = fcViewUrls.get(b); if (u) return u;
  u = URL.createObjectURL(b); fcViewUrls.set(b, u);
  if (fcViewUrls.size > 24) { const [k, old] = fcViewUrls.entries().next().value; fcViewUrls.delete(k); setTimeout(() => URL.revokeObjectURL(old), 3000); }
  return u;
}
// an empty page (just the background), for empty frames and dotted frames while you slide
let fcBlank = { key: '', url: '' };
function fcBlankUrl(cam) {
  const key = (P.id || '') + JSON.stringify(P.bg || '') + JSON.stringify(cam);
  if (fcBlank.key !== key) { try { fcBlank = { key, url: viewOf(null, cam).toDataURL('image/jpeg', .8) }; } catch { fcBlank = { key, url: '' }; } }
  return fcBlank.url;
}
function fcPeekShow(i, ghost) {
  const im = $('#fcPeekImg'), f = ghost ? { cam: P.frames[P.frames.length - 1].cam } : P.frames[i]; if (!im) return;
  if ((!ghost && i === cur.i) || !f) return fcPeekHide();
  const src = (!ghost && (f.view ? fcViewUrl(f.view) : f.url)) || fcBlankUrl(f.cam); if (!src) return fcPeekHide();
  const cb = camBox(f), cx = V.w / 2, cy = V.h / 2;
  im.style.width = cb.w + 'px'; im.style.height = cb.h + 'px';
  im.style.transform = `translate(${cx}px,${cy}px) rotate(${V.r}rad) translate(${-cx}px,${-cy}px) translate(${V.ox}px,${V.oy}px) scale(${V.s}) translate(${cb.x}px,${cb.y}px)`;
  if (im.dataset.src !== src) { im.dataset.src = src; im.src = src; }
  im.hidden = false;
}
function fcPeekHide() { const im = $('#fcPeekImg'); if (im) im.hidden = true; }
function fcTimeTxt(i) {
  const t = ticksBefore(i), fps = P.fps || 12, sec = Math.floor(t / fps), fr = t % fps + 1;
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}.${String(fr).padStart(2, '0')}`;
}
function fcTimeSet(i) { const t = fcTimeTxt(i); $('#fcTime').textContent = t; $('#fcTime2').textContent = t; const m = $('#fcMiniT'); if (m && !fcMiniP) m.textContent = t; }
function fcMark() {
  if (fcGoT !== null) return;   // still flipping: the strip follows your finger, not the loading
  fcPeekHide(); fcMarkStrip(cur.i, !playing); fcTimeSet(cur.i); fcLayerThumb(); fcMiniShow(cur.i);
}
function fcPlayIc(on) {
  const ic = fcI(on ? 'stop' : 'play');
  $('#fcPlay').innerHTML = ic; document.querySelector('[data-pf="play"]').innerHTML = ic;
  if (!on) fcMark();
}

/* ---------- tool bar + option bar ---------- */
function fcUI() {
  if (!P || !fcOn()) return;
  const t = st.tool, more = FC_MORE_TOOLS.find(m => m[0] === t);
  document.querySelectorAll('[data-fct]').forEach(b => b.classList.toggle('on', b.dataset.fct === t && !place));
  const mb = $('#fcMoreT'); mb.classList.toggle('on', !!more);
  mb.innerHTML = more ? `<span class="em">${more[1]}</span>` : fcI('more');
  $('#fcUndo').disabled = !undoS.length; $('#fcRedo').disabled = !redoS.length;
  document.querySelector('[data-pf="undo"]').disabled = !undoS.length; document.querySelector('[data-pf="redo"]').disabled = !redoS.length;
  const L = selLayer(), nm = sel === 'ALL' ? 'All layers' : L ? L.name : '';
  $('#fcLayer span').textContent = nm;
  $('#fcClear').classList.toggle('hid', !fcHasDrawing() && !place);
  $('#fcClear').title = place ? 'Throw away what you picked up' : 'Clear this layer on this frame';
  $('#fcPaste').disabled = !frameClip && !selClip;
  $('#fcCopy').title = place && place.kind === 'float' ? 'Copy what you lassoed' : 'Copy this frame';
  if ($('#fcOpt').classList.contains('open')) fcOptRender();
  if ($('#fcLayers').classList.contains('open')) fcLayersRender();
}
function fcHasDrawing() {
  const f = P.frames[cur.i]; if (!f) return false;
  const ids = sel === 'ALL' ? P.layers.map(l => l.id) : [sel];
  return ids.some(id => f.data[id] || cur.dirty.has(id));
}
function fcLayerThumb() {
  const c = $('#fcLayer canvas'); if (!c || !P) return; const g = c.getContext('2d'), cb = camBox();
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  const src = sel === 'ALL' ? viewComp : cur.cv.get(sel); if (src) try { g.drawImage(src, cb.x, cb.y, cb.w, cb.h, 0, 0, c.width, c.height); } catch {}
}
function fcToolTap(t, el) {
  if (playing) return;
  if (t === 'text' && typeof fcTextDialog === 'function') {
    const dbl = dblTap('tooltext'), again = st.tool === 'text' && !place;
    if (!again) setTool('text');
    if (dbl || again) { fcOptToggle(true); return; }
    toast('Tap the page where you want your words. Tap T twice for font, size and color.'); return;
  }
  if (t === 'text') { $('#textBtn').click(); return; }
  if (t === 'chars') { openStickers('move'); return; }
  if (t === 'ruler') { fcRulerMenu(el); return; }
  const dbl = dblTap('tool' + t);
  if (t === 'lasso' && (dbl || (st.tool === 'lasso' && !place))) { lassoAll(); return; }   // tap lasso twice: select everything on the layer
  if (t === 'lasso' && place && place.kind === 'float') { commitPlace(); return; }
  const again = st.tool === t && !place;
  if (!again) setTool(t);
  if (again || dbl) fcOptToggle(true);
  if (t === 'magic' && !again) { toast('Tap a color to cut it away, or 🧽 Remove BG to wipe the whole background.'); fcOptToggle(true); }
  if (t === 'camera' && !again) toast('Drag to move the camera box. Tap 🎥 twice for options.');
  if ((t === 'blur' || t === 'smudge') && !again) toast(`${t === 'blur' ? '🌫️ Blur' : '👆 Smudge'}: rub over your drawing. Tap twice for size and strength.`);
}
function fcOptToggle(open) {
  const o = $('#fcOpt'); const want = open === undefined ? !o.classList.contains('open') : open;
  o.classList.toggle('open', want); if (want) { fcOptRender(); fcPlace(o, 'opt', { fx: .5, fy: .16 }); }
}
// option bar for the tool you're on
function fcOptRender() {
  const o = $('#fcOpt'), t = st.tool;
  const chip = (id, inner, lbl, title) => `<button class="fcb fcChip" id="${id}" title="${title || lbl}">${inner}<small>${lbl}</small></button>`;
  const dot = (v, col) => { const d = clamp(v / 3 + 4, 4, 26); return `<i class="dot" style="display:block;width:${d}px;height:${d}px;background:${col}"></i>`; };
  const swatch = (c, a) => `<span class="sw"><i style="background:${c};opacity:${a}"></i></span>`;
  let h = fcGrip();
  if (t === 'brush') h += chip('fcoBrush', `<span style="font-size:20px">${BRUSHES[st.brush].ic}</span>`, BRUSHES[st.brush].n.split(' ')[0].toLowerCase().replace(/^./, c => c.toUpperCase()), 'Brushes') +
    chip('fcoSize', dot(st.size, '#2b2b2b'), String(st.size), 'Size: hold and drag up/down') + chip('fcoColor', swatch(st.color, st.alpha), Math.round(st.alpha * 100) + '%', 'Color: tap to pick, hold and drag for see-through') +
    chip('fcoRuler', fcI('ruler'), st.ruler === 'none' ? 'Ruler' : 'On', 'Ruler and shapes');
  else if (t === 'eraser') h += chip('fcoEk', `<span style="font-size:20px">${{ hard: '⚫', soft: '🌫️', airbrush: '💨', pencil: '✏️' }[st.eraser] || '⚫'}</span>`, { hard: 'Hard', soft: 'Soft', airbrush: 'Airbrush', pencil: 'Pencil' }[st.eraser] || 'Hard', 'Eraser kind') +
    chip('fcoSize', dot(st.eSize, '#fff;border:2px solid #2b2b2b'), String(st.eSize), 'Size: hold and drag') + chip('fcoEa', `<span style="font-size:18px">💪</span>`, Math.round((st.eAlpha == null ? 1 : st.eAlpha) * 100) + '%', 'Strength: hold and drag');
  else if (t === 'fill') h += chip('fcoColor', swatch(st.fillColor || st.color, st.fillAlpha == null ? 1 : st.fillAlpha), Math.round((st.fillAlpha == null ? 1 : st.fillAlpha) * 100) + '%', 'Fill color (its own color)') +
    chip('fcoFillSet', '<span style="font-size:18px">⚙️</span>', st.fillRef === 'all' ? 'All layers' : 'This layer', 'Fill settings') + chip('fcoTol', '<span style="font-size:18px">🎯</span>', String(st.fillTol), 'How close colors need to be (hold and drag)');
  else if (t === 'blur' || t === 'smudge') h += chip('fcoSize', dot(st.fxSize, '#9ad'), String(st.fxSize), 'Size: hold and drag') + chip('fcoStr', '<span style="font-size:18px">💪</span>', Math.round(st.fxStr * 100) + '%', 'Strength: hold and drag');
  else if (t === 'shape') h += chip('fcoShape', `<span style="font-size:20px">${{ line: '╱', rect: '▭', oval: '◯', lasso: '🫓' }[st.shape]}</span>`, { line: 'Line', rect: 'Box', oval: 'Circle', lasso: 'Lasso fill' }[st.shape], 'Shape') +
    chip('fcoSize', dot(st.size, '#2b2b2b'), String(st.size), 'Size') + chip('fcoColor', swatch(st.color, st.alpha), Math.round(st.alpha * 100) + '%', 'Color') + chip('fcoSf', `<span style="font-size:18px">${st.shapeFill ? '⬛' : '⬜'}</span>`, st.shapeFill ? 'Filled' : 'Outline', 'Fill boxes and circles in');
  else if (t === 'lasso') h += chip('fcoLfill', `<span style="font-size:18px">${st.lassoFill !== false ? '🟦' : '➰'}</span>`, st.lassoFill !== false ? 'Fill on' : 'Fill off', 'Show the blue fill while you circle') + chip('fcoAll', '<span style="font-size:18px">⬚</span>', 'Select all', 'Select everything on this layer (or tap the lasso twice)') + chip('fcoPaste', fcI('paste'), 'Paste', 'Paste what you copied') + chip('fcoLf', '<span style="font-size:18px">🫓</span>', 'Lasso fill', 'Draw around an area to fill it');
  else if (t === 'magic') h += chip('fcoBg', '<span style="font-size:18px">🧽</span>', 'Remove BG', 'Remove the whole background in one tap') + chip('fcoMs', '<span style="font-size:18px">⚙️</span>', 'Settings', 'Magic cut settings') + chip('fcoMp', '<span style="font-size:18px">📷</span>', 'Photo', 'Magic cut a photo');
  else if (t === 'text') h += chip('fcoTadd', `<span style="font:700 20px system-ui">T<sup style="color:var(--fcAccTxt,#13827a)">+</sup></span>`, 'Add', 'Add text') +
    chip('fcoFont', `<span class="sw" style="font:italic 15px Georgia,serif">Aa</span>`, typeof textFontNow === 'function' ? textFontName(textFontNow()).slice(0, 9) : 'Font', 'Font') +
    chip('fcoTsize', dot(Math.min(60, (st.textSize || 80) / 3), '#2b2b2b'), String(st.textSize || 80), 'Size: hold and drag up/down') +
    chip('fcoColor', swatch(st.textColor || '#111111', 1), 'Color', 'Text color') +
    chip('fcoTout', `<span style="font:900 18px system-ui;color:#fff;-webkit-text-stroke:${st.textOutline !== false ? '2px #111' : '0'};${st.textOutline !== false ? '' : 'color:#111'}">A</span>`, st.textOutline !== false ? 'Outline' : 'No outline', 'Black outline around the letters');
  else if (t === 'camera') h += chip('fcoCam', '<span style="font-size:18px">⚙️</span>', 'Settings', 'Camera settings');
  else h += `<small style="padding:0 10px;font:600 12px system-ui;color:#777">No options for this tool</small>`;
  h += `<button class="fcb" id="fcoX" title="Close">${fcI('x')}</button>`;
  o.innerHTML = h; fcGripWire(o, 'opt');
  const q = s => o.querySelector(s), on = (s, fn) => { const e = q(s); if (e) e.onclick = fn; };
  // hold-and-drag chips
  const sz = q('#fcoSize');
  if (sz) {
    const key = t === 'eraser' ? 'eSize' : (t === 'blur' || t === 'smudge') ? 'fxSize' : 'size';
    fcDragChip(sz, { get: () => st[key], set: v => { st[key] = v; }, min: 1, max: 200, per: .5, round: 1, fmt: v => `<i style="width:${clamp(v / 2, 3, 60)}px;height:${clamp(v / 2, 3, 60)}px"></i>${v}`,
      tap: () => { if (key === 'fxSize') return; const er = key === 'eSize'; const b = fcSheet(`${X}<h2>${er ? 'Eraser' : 'Brush'} size</h2>${sizeControls(er)}`, updateUI); wireSize(b, er); } });
  }
  const col = q('#fcoColor');
  if (col && t === 'text') col.onclick = () => fcColor('text');
  else if (col) {
    const fill = t === 'fill', ak = fill ? 'fillAlpha' : 'alpha';
    fcDragChip(col, { get: () => Math.round((st[ak] == null ? 1 : st[ak]) * 100), set: v => { st[ak] = v / 100; }, min: 5, max: 100, per: .5, round: 1,
      fmt: v => `<i style="width:26px;height:26px;background:${fill ? st.fillColor || st.color : st.color};opacity:${v / 100}"></i>${v}%`, tap: () => fcColor(fill ? 'fill' : 'brush') });
  }
  const ea = q('#fcoEa'); if (ea) fcDragChip(ea, { get: () => Math.round((st.eAlpha == null ? 1 : st.eAlpha) * 100), set: v => { st.eAlpha = v / 100; }, min: 5, max: 100, per: .5, round: 1, fmt: v => `Strength ${v}%` });
  const str = q('#fcoStr'); if (str) fcDragChip(str, { get: () => Math.round(st.fxStr * 100), set: v => { st.fxStr = v / 100; }, min: 5, max: 100, per: .5, round: 1, fmt: v => `Strength ${v}%` });
  const tol = q('#fcoTol'); if (tol) fcDragChip(tol, { get: () => st.fillTol, set: v => { st.fillTol = v; }, min: 0, max: 120, per: .4, round: 1, fmt: v => `Closeness ${v}`, tap: () => refSheet('fill') });
  on('#fcoBrush', fcBrushes);
  on('#fcoTadd', () => fcTextDialog(null)); on('#fcoFont', fcFontList);
  on('#fcoTout', () => { st.textOutline = st.textOutline === false; saveSt(); fcOptRender(); });
  const tsz = q('#fcoTsize'); if (tsz) fcDragChip(tsz, { get: () => st.textSize || 80, set: v => { st.textSize = v; }, min: 16, max: 400, per: 1, round: 1, fmt: v => `Size ${v}` });
  on('#fcoRuler', e => fcRulerMenu(e.currentTarget));
  on('#fcoEk', e => popMenu(e.currentTarget, [['hard', '⚫ Hard'], ['soft', '🌫️ Soft'], ['airbrush', '💨 Airbrush eraser'], ['pencil', '✏️ Pencil eraser']]
    .map(([k, n]) => ({ t: n, on: st.eraser === k, fn: () => { st.eraser = k; saveSt(); fcOptRender(); } }))));
  on('#fcoFillSet', () => refSheet('fill'));
  on('#fcoShape', e => popMenu(e.currentTarget, [['line', '╱ Line'], ['rect', '▭ Box'], ['oval', '◯ Circle'], ['lasso', '🫓 Lasso fill']].map(([k, n]) => ({ t: n, on: st.shape === k, fn: () => { st.shape = k; saveSt(); fcOptRender(); } }))));
  on('#fcoSf', () => { st.shapeFill = !st.shapeFill; saveSt(); fcOptRender(); });
  on('#fcoAll', lassoAll);
  on('#fcoLfill', () => { st.lassoFill = st.lassoFill === false; saveSt(); fcOptRender(); toast(st.lassoFill ? 'The lasso fills in while you circle.' : 'The lasso is just a dotted line now.'); });
  on('#fcoPaste', () => { if (selClip) pasteSel(); else toast('Lasso something, then tap 📄 COPY first.'); });
  on('#fcoLf', () => { st.shape = 'lasso'; saveSt(); setTool('shape'); });
  on('#fcoBg', removeBg);
  on('#fcoMs', () => refSheet('magic'));
  on('#fcoMp', () => openStickers('own'));
  on('#fcoCam', cameraSheet);
  on('#fcoX', () => fcOptToggle(false));
}
// hold a chip and drag up/down (or sideways) to change a number; a plain tap does "tap"
function fcDragChip(el, o) {
  el.addEventListener('wheel', e => { e.preventDefault(); const v = clamp(Math.round((o.get() - Math.sign(e.deltaY) * Math.max(1, (o.max - o.min) / 50)) / o.round) * o.round, o.min, o.max);
    o.set(v); const sm = el.querySelector('small'); if (sm) sm.textContent = /%/.test(sm.textContent) ? v + '%' : String(v); clearTimeout(el._wt); el._wt = setTimeout(() => { saveSt(); updateUI(); }, 300); draw(); }, { passive: false });
  el.title = (el.title || '') + ' (computer: scroll the mouse wheel over it)';
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {}
    const x0 = e.clientX, y0 = e.clientY, v0 = o.get(); let drag = false, bub = null;
    const show = () => { bub = document.createElement('div'); bub.className = 'fcBubble'; document.body.appendChild(bub); upd(); };
    const upd = () => { if (!bub) return; const r = el.getBoundingClientRect(); bub.style.left = r.left + r.width / 2 + 'px'; bub.style.top = r.top + 'px'; bub.innerHTML = o.fmt(o.get()); };
    const ht = setTimeout(() => { drag = true; show(); }, 320);
    const mv = ev => {
      const dy = y0 - ev.clientY, dx = ev.clientX - x0;
      if (!drag && Math.hypot(dx, dy) > 6) { drag = true; clearTimeout(ht); show(); }
      if (!drag) return;
      const v = clamp(Math.round((v0 + (Math.abs(dy) >= Math.abs(dx) ? dy : dx) * o.per) / o.round) * o.round, o.min, o.max);
      o.set(v); upd(); const sm = el.querySelector('small'); if (sm) sm.textContent = /%/.test(sm.textContent) ? v + '%' : String(v);
    };
    const up = () => {
      clearTimeout(ht); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      if (bub) bub.remove();
      if (drag) { saveSt(); updateUI(); draw(); } else if (o.tap) o.tap();
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}
function fcRulerMenu(anchor) {
  const r = (k, n) => ({ t: n, on: st.ruler === k, fn: () => { st.ruler = k; saveSt(); if (st.tool !== 'brush' && st.tool !== 'eraser') setTool('brush'); updateUI(); draw(); } });
  const s = (k, n) => ({ t: n, on: st.tool === 'shape' && st.shape === k, fn: () => { st.shape = k; saveSt(); setTool('shape'); } });
  popMenu(anchor, [r('none', '🚫 Ruler off'), r('line', '📏 Straight lines'), r('mirrorX', '↔️ Mirror left/right'), r('mirrorY', '↕️ Mirror up/down'), r('mirrorXY', '✳️ Mirror 4 ways'),
    s('line', '╱ Line shape'), s('rect', '▭ Square / box'), s('oval', '◯ Circle'), s('lasso', '🫓 Lasso fill')]);
}

/* ---------- brushes list + a settings page for each brush ---------- */
function fcPickBrush(k) {
  st.bset = st.bset || {};
  st.bset[st.brush] = { size: st.size, alpha: st.alpha, stab: st.stab };
  st.brush = k; const m = st.bset[k]; if (m) Object.assign(st, m);
  if (st.tool !== 'brush') st.tool = 'brush';
  saveSt(); updateUI();
}
function fcSample(c, k, w) {
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const B = BRUSHES[k];
  const S = { B, w: w || 8, color: st.color === '#ffffff' ? '#111' : st.color, box: { x0: 0, y0: 0, x1: 0, y1: 0 }, rem: 0 }; if (B.tex) S.stamp = tinted(TEX[B.tex], S.color);
  const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push({ x: 12 + t * (c.width - 24), y: c.height / 2 + Math.sin(t * 6.3) * c.height * .25 }); }
  const tmp = newCv(c.width, c.height); drawSample(tmp.getContext('2d'), S, pts); g.globalAlpha = B.salpha || 1; g.drawImage(tmp, 0, 0); g.globalAlpha = 1;
}
function fcBrushes() {
  const b = fcSheet(`${X}<div id="fcBrIn"></div>`, updateUI), box = b.querySelector('#fcBrIn');
  const list = () => {
    box.innerHTML = `<h2>Brushes</h2><div>${Object.entries(BRUSHES).map(([k, B]) => `<div class="fcBr${k === st.brush ? ' on' : ''}" data-k="${k}"><canvas width="300" height="88" data-s="${k}"></canvas><b>${esc(B.n.toLowerCase().replace(/(^|\s|\()(\w)/g, (m, a, c) => a + c.toUpperCase()))}</b><button class="go" data-go="${k}" title="Settings">›</button></div>`).join('')}</div>`;
    box.querySelectorAll('[data-s]').forEach(c => fcSample(c, c.dataset.s, 9));
    box.querySelectorAll('[data-k]').forEach(r => r.onclick = e => { if (e.target.closest('[data-go]')) return; fcPickBrush(r.dataset.k); box.querySelectorAll('.fcBr').forEach(x => x.classList.toggle('on', x === r)); });
    box.querySelectorAll('[data-go]').forEach(x => x.onclick = () => { fcPickBrush(x.dataset.go); page(x.dataset.go); });
  };
  const page = k => {
    const B = BRUSHES[k];
    box.innerHTML = `<div class="row" style="align-items:center;gap:8px"><button class="fcb" id="fbBack">${fcI('back')}</button><h2 style="margin:0">${esc(B.n)}</h2></div>
      <canvas id="fbPv" width="560" height="120" style="width:100%;height:120px;border:1px solid #eee;border-radius:12px;margin-top:10px"></canvas>
      <p class="note">${esc(B.d)}</p>
      <div class="fcSl"><label>Stabilizer</label><input type="range" id="fbSt" min="0" max="10" value="${st.stab}"><output id="fbStV">${st.stab}</output></div>
      <div class="fcSl"><label>Thickness</label><input type="range" id="fbTh" min="1" max="200" value="${st.size}"><output id="fbThV">${st.size}</output></div>
      <div class="fcSl"><label>Opacity</label><input type="range" id="fbOp" min="5" max="100" value="${Math.round(st.alpha * 100)}"><output id="fbOpV">${Math.round(st.alpha * 100)}%</output></div>
      <div class="fcSl"><label>Color</label><button class="fcb" id="fbCol" style="width:52px;border:1px solid #ddd;background:${st.color}"></button><span style="flex:1"></span></div>
      <label class="check"><input type="checkbox" id="fbPr" ${st.pressure ? 'checked' : ''}> Press harder = thicker (Apple Pencil / pen)</label>`;
    const pv = () => { const c = box.querySelector('#fbPv'); fcSample(c, k, Math.min(st.size, 50)); c.style.opacity = st.alpha; };
    pv();
    const sl = (id, fn, f) => box.querySelector(id).oninput = e => { fn(+e.target.value); box.querySelector(id + 'V').textContent = f ? f(+e.target.value) : e.target.value; saveSt(); updateUI(); pv(); };
    sl('#fbSt', v => st.stab = v); sl('#fbTh', v => st.size = v); sl('#fbOp', v => st.alpha = v / 100, v => v + '%');
    box.querySelector('#fbPr').onchange = e => { st.pressure = e.target.checked; saveSt(); };
    box.querySelector('#fbCol').onclick = () => { b.close(); fcColor('brush'); };
    box.querySelector('#fbBack').onclick = list;
  };
  list();
}

/* ---------- color panel ---------- */
function fcHex2Rgb(h) { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const fcRgb2Hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
function fcRgb2Hsv(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
function fcHsv2Rgb(h, s, v) { h = ((h % 360) + 360) % 360; const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c; let r, g, b; if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; }
let fcSwg = (() => { try { return JSON.parse(localStorage.getItem('nwaos_anim_swgroups') || 'null'); } catch { return null; } })();
if (!fcSwg || !Array.isArray(fcSwg.groups) || !fcSwg.groups.length) fcSwg = { active: 0, groups: [{ name: 'My colors', colors: (typeof swatches !== 'undefined' && swatches ? swatches : DEF_SW).slice() }] };
const fcSwSave = () => { try { localStorage.setItem('nwaos_anim_swgroups', JSON.stringify(fcSwg)); } catch {} };
let fcPickFor = null;   // eyedropper: the next tap on the page picks a color for this
function fcColor(target) {
  const fill = target === 'fill', txt = target === 'text', ck = fill ? 'fillColor' : txt ? 'textColor' : 'color', ak = fill ? 'fillAlpha' : txt ? 'textAlpha' : 'alpha';
  const old = { c: st[ck] || st.color, a: st[ak] == null ? 1 : st[ak] };
  let [H, S, Vv] = fcRgb2Hsv(...fcHex2Rgb(old.c)), A = old.a, tab = st.fcColTab || 'wheel', delMode = false;
  const b = fcSheet(`${X}<div class="fcCol"><h2>${fill ? 'Fill color' : txt ? 'Text color' : 'Color'}</h2>
    <div class="ctop"><button class="fcb" id="ccEye" title="Eyedropper: tap the page to pick">💧</button>
      <div class="on2" title="Old / new"><i id="ccOld" style="background:${old.c};opacity:${old.a}"></i><i id="ccNew"></i></div>
      <button class="fcb" id="ccAdd" title="Save this color">＋</button></div>
    <div class="fcTabs">${[['wheel', 'Wheel'], ['classic', 'Classic'], ['harmony', 'Harmony'], ['value', 'Value'], ['swatch', 'Swatch']].map(([k, n]) => `<button data-tab="${k}">${n}</button>`).join('')}</div>
    <div id="ccBody"></div></div>`, () => { saveSt(); updateUI(); });
  const body = b.querySelector('#ccBody');
  const hex = () => fcRgb2Hex(...fcHsv2Rgb(H, S, Vv));
  const apply = () => {
    st[ck] = hex(); st[ak] = Math.round(A * 100) / 100; fcSave();
    b.querySelector('#ccNew').style.cssText = `background:${st[ck]};opacity:${A}`;
    if (!fill && ['eraser', 'picker', 'move', 'camera', 'lasso', 'magic', 'blur', 'smudge'].includes(st.tool)) { st.tool = 'brush'; }
    updateUI();
  };
  b.querySelector('#ccOld').onclick = () => { [H, S, Vv] = fcRgb2Hsv(...fcHex2Rgb(old.c)); A = old.a; apply(); render(); };
  b.querySelector('#ccEye').onclick = () => { fcPickFor = target; b.close(); toast('💧 Tap the page to pick a color.'); };
  b.querySelector('#ccAdd').onclick = () => { const G = fcSwg.groups[fcSwg.active] || fcSwg.groups[0]; G.colors.push(hex()); fcSwSave(); toast(`Saved to "${G.name}"`); if (tab === 'swatch') render(); };
  b.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => { tab = st.fcColTab = x.dataset.tab; fcSave(); render(); });
  // a draggable slider bar
  const bar = (cls, bg, val, set) => {
    const el = document.createElement('div'); el.className = cls; el.innerHTML = `<i style="background:${bg}"></i><div class="fcKnob" style="left:${val * 100}%"></div>`;
    const go = e => { const r = el.getBoundingClientRect(), v = clamp((e.clientX - r.left) / r.width, 0, 1); el.querySelector('.fcKnob').style.left = v * 100 + '%'; set(v); apply(); };
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); go(e); el.onpointermove = go; });
    el.addEventListener('pointerup', () => { el.onpointermove = null; }); return el;
  };
  const alphaBar = () => bar('fcAlphaBar', `linear-gradient(90deg,transparent,${hex()})`, A, v => { A = Math.max(.05, v); });
  const pad = (w, h, drawFn, pick) => {
    const c = document.createElement('canvas'); c.className = 'pad'; c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px';
    const redraw = () => { const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, w, h); drawFn(g); };
    const go = (e, first) => { const r = c.getBoundingClientRect(); if (pick((e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height, first)) { apply(); redraw(); syncBars(); } };
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); go(e, true); c.onpointermove = ev => go(ev, false); });
    c.addEventListener('pointerup', () => { c.onpointermove = null; c._mode = null; });
    redraw(); c._redraw = redraw; return c;
  };
  let syncBars = () => {};
  const knob = (g, x, y) => { g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x, y, 10.5, 0, 7); g.stroke(); };
  const svSquare = (g, x, y, w, h) => {
    g.fillStyle = fcRgb2Hex(...fcHsv2Rgb(H, 1, 1)); g.fillRect(x, y, w, h);
    let gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    knob(g, x + S * w, y + (1 - Vv) * h);
  };
  const render = () => {
    b.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === tab));
    body.innerHTML = ''; syncBars = () => {};
    if (tab === 'wheel') {
      const R = 130, ri = 104, sq = Math.floor(ri * 1.3);
      body.appendChild(pad(R * 2, R * 2, g => {
        for (let a = 0; a < 360; a += 1) { g.beginPath(); g.strokeStyle = `hsl(${a},100%,50%)`; g.lineWidth = R - ri; g.arc(R, R, (R + ri) / 2, (a - 91) * Math.PI / 180, (a - 89) * Math.PI / 180); g.stroke(); }
        svSquare(g, R - sq / 2, R - sq / 2, sq, sq);
        const ang = (H - 90) * Math.PI / 180; knob(g, R + Math.cos(ang) * (R + ri) / 2, R + Math.sin(ang) * (R + ri) / 2);
      }, (x, y, first) => {
        const d = Math.hypot(x - R, y - R);
        if (first) pick.mode = d > ri - 4 ? 'h' : 'sv';
        if (pick.mode === 'h') { H = (Math.atan2(y - R, x - R) * 180 / Math.PI + 90 + 360) % 360; return true; }
        S = clamp((x - (R - sq / 2)) / sq, 0, 1); Vv = clamp(1 - (y - (R - sq / 2)) / sq, 0, 1); return true;
      }));
      const ab = alphaBar(); body.appendChild(ab); syncBars = () => { ab.querySelector('i').style.background = `linear-gradient(90deg,transparent,${hex()})`; };
    } else if (tab === 'classic') {
      const w = 300, h = 190;
      const p = pad(w, h, g => svSquare(g, 0, 0, w, h), (x, y) => { S = clamp(x / w, 0, 1); Vv = clamp(1 - y / h, 0, 1); return true; });
      body.appendChild(p);
      const hb = bar('fcHueBar', 'transparent', H / 360, v => { H = v * 360; p._redraw(); syncBars(); });
      body.appendChild(hb); const ab = alphaBar(); body.appendChild(ab);
      syncBars = () => { ab.querySelector('i').style.background = `linear-gradient(90deg,transparent,${hex()})`; };
    } else if (tab === 'harmony') {
      const R = 120;
      const disc = pad(R * 2, R * 2, g => {
        for (let a = 0; a < 360; a += 2) { const gr = g.createRadialGradient(R, R, 0, R, R, R); gr.addColorStop(0, '#fff'); gr.addColorStop(1, `hsl(${a},100%,50%)`); g.fillStyle = gr; g.beginPath(); g.moveTo(R, R); g.arc(R, R, R, (a - 91) * Math.PI / 180, (a - 88) * Math.PI / 180); g.fill(); }
        g.fillStyle = `rgba(0,0,0,${1 - Vv})`; g.beginPath(); g.arc(R, R, R, 0, 7); g.fill();
        const dots = [[H, 4], [H + 180, 0], [H + 120, 0], [H + 240, 0]];
        dots.forEach(([h, big]) => { const a = (h - 90) * Math.PI / 180; const x = R + Math.cos(a) * S * R, y = R + Math.sin(a) * S * R; if (big) knob(g, x, y); else { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } });
      }, (x, y) => { const dx = x - R, dy = y - R; H = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360; S = clamp(Math.hypot(dx, dy) / R, 0, 1); return true; });
      body.appendChild(disc);
      const vb = bar('fcValBar', `linear-gradient(90deg,#000,${fcRgb2Hex(...fcHsv2Rgb(H, S, 1))})`, Vv, v => { Vv = v; disc._redraw(); syncBars(); });
      body.appendChild(vb);
      const hm = document.createElement('div'); hm.className = 'fcHarm'; body.appendChild(hm);
      const paintH = () => { hm.innerHTML = [['Complement', 180], ['Triad', 120], ['Triad', 240], ['Next to it', 30], ['Next to it', -30]].map(([n, d]) => `<button title="${n}" data-hd="${d}" style="background:${fcRgb2Hex(...fcHsv2Rgb(H + d, S, Vv))}"></button>`).join('');
        hm.querySelectorAll('[data-hd]').forEach(x => x.onclick = () => { H = (H + +x.dataset.hd + 360) % 360; apply(); render(); }); };
      const ab = alphaBar(); body.appendChild(ab); paintH();
      syncBars = () => { vb.querySelector('i').style.background = `linear-gradient(90deg,#000,${fcRgb2Hex(...fcHsv2Rgb(H, S, 1))})`; ab.querySelector('i').style.background = `linear-gradient(90deg,transparent,${hex()})`; paintH(); };
    } else if (tab === 'value') {
      const [r, g, bb] = fcHsv2Rgb(H, S, Vv).map(Math.round);
      body.innerHTML = `<div class="fcNums" style="grid-template-columns:2fr 1fr"><label>HEX<input id="vHex" value="${hex().toUpperCase()}" maxlength="7"></label><label>ALPHA %<input id="vA" type="number" min="5" max="100" value="${Math.round(A * 100)}"></label></div>
        <div class="fcNums" style="margin-top:10px;grid-template-columns:repeat(3,1fr)"><label>H<input id="vH" type="number" min="0" max="360" value="${Math.round(H)}"></label><label>S %<input id="vS" type="number" min="0" max="100" value="${Math.round(S * 100)}"></label><label>V %<input id="vV" type="number" min="0" max="100" value="${Math.round(Vv * 100)}"></label></div>
        <div class="fcNums" style="margin-top:10px;grid-template-columns:repeat(3,1fr)"><label>R<input id="vR" type="number" min="0" max="255" value="${r}"></label><label>G<input id="vG" type="number" min="0" max="255" value="${g}"></label><label>B<input id="vB" type="number" min="0" max="255" value="${bb}"></label></div>`;
      const v = id => +body.querySelector(id).value || 0;
      body.querySelector('#vHex').onchange = e => { const t = e.target.value.trim(); if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(t)) { [H, S, Vv] = fcRgb2Hsv(...fcHex2Rgb(t)); apply(); render(); } };
      body.querySelector('#vA').onchange = () => { A = clamp(v('#vA'), 5, 100) / 100; apply(); render(); };
      ['#vH', '#vS', '#vV'].forEach(id => body.querySelector(id).onchange = () => { H = clamp(v('#vH'), 0, 360); S = clamp(v('#vS'), 0, 100) / 100; Vv = clamp(v('#vV'), 0, 100) / 100; apply(); render(); });
      ['#vR', '#vG', '#vB'].forEach(id => body.querySelector(id).onchange = () => { [H, S, Vv] = fcRgb2Hsv(clamp(v('#vR'), 0, 255), clamp(v('#vG'), 0, 255), clamp(v('#vB'), 0, 255)); apply(); render(); });
    } else {
      const cur0 = hex();
      body.innerHTML = fcSwg.groups.map((G, gi) => `<div class="fcGrp${gi === fcSwg.active ? ' act' : ''}"><div class="gh">
          <button class="chk${gi === fcSwg.active ? ' on' : ''}" data-act="${gi}" title="Use this group (＋ saves here)">✓</button>
          <input data-nm="${gi}" value="${esc(G.name)}" maxlength="30" title="Name this group">
          <button data-gadd="${gi}" title="Save the color into this group">＋</button>${fcSwg.groups.length > 1 ? `<button data-gdel="${gi}" title="Delete this group">🗑</button>` : ''}</div>
        <div class="fcSws${delMode ? ' del' : ''}">${G.colors.map((c, k) => `<button data-sw="${gi}|${k}" class="${c.toLowerCase() === cur0 ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>`).join('') +
        `<div class="row"><button class="tb sm" id="gNew">＋ NEW GROUP</button><button class="tb sm${delMode ? ' on' : ''}" id="gDelM">${delMode ? '✓ DONE' : '✏️ REMOVE COLORS'}</button></div>`;
      body.querySelectorAll('[data-act]').forEach(x => x.onclick = () => { fcSwg.active = +x.dataset.act; fcSwSave(); render(); });
      body.querySelectorAll('[data-nm]').forEach(x => x.oninput = () => { fcSwg.groups[+x.dataset.nm].name = x.value.slice(0, 30) || 'Colors'; fcSwSave(); });
      body.querySelectorAll('[data-gadd]').forEach(x => x.onclick = () => { fcSwg.groups[+x.dataset.gadd].colors.push(hex()); fcSwSave(); render(); });
      body.querySelectorAll('[data-gdel]').forEach(x => x.onclick = () => { const gi = +x.dataset.gdel; if (!confirm(`Delete the group "${fcSwg.groups[gi].name}"?`)) return; fcSwg.groups.splice(gi, 1); fcSwg.active = Math.min(fcSwg.active, fcSwg.groups.length - 1); fcSwSave(); render(); });
      body.querySelectorAll('[data-sw]').forEach(x => x.onclick = () => {
        const [gi, k] = x.dataset.sw.split('|').map(Number);
        if (delMode) { fcSwg.groups[gi].colors.splice(k, 1); fcSwSave(); render(); return; }
        [H, S, Vv] = fcRgb2Hsv(...fcHex2Rgb(fcSwg.groups[gi].colors[k])); apply(); render();
      });
      body.querySelector('#gNew').onclick = () => { fcSwg.groups.push({ name: 'Group ' + (fcSwg.groups.length + 1), colors: [] }); fcSwg.active = fcSwg.groups.length - 1; fcSwSave(); render(); };
      body.querySelector('#gDelM').onclick = () => { delMode = !delMode; render(); };
      const ab = alphaBar(); body.appendChild(ab);
    }
  };
  const pick = {};   // remembers what the wheel drag started on
  b.querySelector('#ccNew').style.cssText = `background:${old.c};opacity:${old.a}`;
  render();
}
// eyedropper from the color panel: the next tap on the page picks
$('#view').addEventListener('pointerdown', e => {
  if (!fcPickFor || !P) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const p = toDoc(e), x = clamp(Math.floor(p.x), 0, SW - 1), y = clamp(Math.floor(p.y), 0, SH - 1), c = newCv(1, 1), g = c.getContext('2d', { willReadFrequently: true });
  g.translate(-x, -y); drawBg(g); g.drawImage(viewComp, 0, 0);
  const [r, gg, b] = g.getImageData(0, 0, 1, 1).data, hex = fcRgb2Hex(r, gg, b), t = fcPickFor; fcPickFor = null;
  if (t === 'fill') st.fillColor = hex; else st.color = hex; saveSt(); updateUI();
  toast(`💧 Picked ${hex.toUpperCase()}`); fcColor(t);
}, true);

/* ---------- layers popover ---------- */
function fcLayersOpen() {
  const L = $('#fcLayers'); if (L.classList.contains('open')) { L.classList.remove('open'); return; }
  L.classList.add('open'); fcLayersRender();
  const r = $('#fcLayer').getBoundingClientRect();
  L.style.left = clamp(r.left, 6, innerWidth - L.offsetWidth - 6) + 'px'; L.style.top = Math.max(6, r.top - L.offsetHeight - 10) + 'px';
  setTimeout(() => addEventListener('pointerdown', function off(e) { if (!L.contains(e.target) && !e.target.closest('#fcLayer,.menu,.back')) { L.classList.remove('open'); removeEventListener('pointerdown', off, true); } }, true), 0);
}
function fcLayersRender() {
  const box = $('#fcLayers'), cb = camBox();
  box.innerHTML = `<div class="fcLh"><span>Layers</span><button class="fcb acc" id="fclAdd" title="New layer">＋</button></div><div class="lst">` +
    P.layers.slice().reverse().map(L => `<div class="fcL${L.id === sel ? ' on' : ''}" data-l="${L.id}"><span class="lgrip" data-lg="${L.id}" title="Drag to move this layer up or down">☰</span><span>${L.type === 'text' ? '🔤' : L.guide ? '📐' : '📚'}</span><canvas width="112" height="76" data-th="${L.id}"></canvas>
      <b>${esc(L.name)}${L.locked ? ' 🔒' : ''}</b><span class="op" data-op="${L.id}" title="Hold and drag for see-through">${Math.round(L.opacity * 100)}%</span>
      <button data-v="${L.id}" title="Show / hide">${L.vis ? '👁' : '🚫'}</button><button data-m="${L.id}" title="Layer menu">⋯</button></div>`).join('') +
    `<div class="fcL${sel === 'ALL' ? ' on' : ''}" data-l="ALL"><span>🗂️</span><canvas width="112" height="76" data-th="ALL"></canvas><b>All layers</b></div></div>`;
  box.querySelectorAll('[data-th]').forEach(c => { const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); const s = c.dataset.th === 'ALL' ? viewComp : cur.cv.get(c.dataset.th); if (s) try { g.drawImage(s, cb.x, cb.y, cb.w, cb.h, 0, 0, c.width, c.height); } catch {} });
  box.querySelector('#fclAdd').onclick = () => { addLayer(); fcLayersRender(); };
  box.querySelectorAll('[data-lg]').forEach(g => g.addEventListener('pointerdown', fcLayerDrag));
  box.querySelectorAll('[data-l]').forEach(r => r.onclick = e => {
    if (e.target.closest('[data-v],[data-m],[data-op]')) return;
    const id = r.dataset.l; if (dblTap('lay' + id) && id !== 'ALL') return fcLayerMenu(id, r);
    sel = id; updateUI(); saveSoon(); if (st.tlBig) markTimeline(); fcLayersRender();
  });
  box.querySelectorAll('[data-v]').forEach(x => x.onclick = () => { const L = layerById(x.dataset.v); L.vis = !L.vis; staleAll(); draw(); renderTimeline(); saveSoon(); fcLayersRender(); });
  box.querySelectorAll('[data-m]').forEach(x => x.onclick = () => fcLayerMenu(x.dataset.m, x));
  box.querySelectorAll('[data-op]').forEach(x => { const L = layerById(x.dataset.op);
    fcDragChip(x, { get: () => Math.round(L.opacity * 100), set: v => { L.opacity = v / 100; x.textContent = v + '%'; staleAll(); draw(); }, min: 0, max: 100, per: .5, round: 1, fmt: v => `See-through ${v}%`, tap: () => layerSettings(L.id) }); });
}
// drag a layer up or down in the list (never below "All layers", which always stays at the bottom)
function fcLayerDrag(e) {
  e.preventDefault(); e.stopPropagation();
  const g = e.currentTarget, row = g.closest('.fcL'), list = row.parentElement, id = g.dataset.lg;
  const rows = [...list.querySelectorAll('.fcL[data-l]:not([data-l="ALL"])')], r0 = row.getBoundingClientRect(), y0 = e.clientY;
  let to = rows.indexOf(row);
  try { g.setPointerCapture(e.pointerId); } catch {}
  row.classList.add('drag');
  const mv = ev => {
    const dy = ev.clientY - y0; row.style.transform = `translateY(${dy}px)`;
    const mid = r0.top + r0.height / 2 + dy; to = rows.length - 1;
    for (let k = 0; k < rows.length; k++) { const rr = rows[k].getBoundingClientRect(); if (rows[k] !== row && mid < rr.top + rr.height / 2) { to = k > rows.indexOf(row) ? k - 1 : k; break; } }
    rows.forEach((x, k) => { if (x === row) return; const from = rows.indexOf(row); let sh = 0;
      if (from < to && k > from && k <= to) sh = -r0.height - 4; else if (from > to && k < from && k >= to) sh = r0.height + 4; x.style.transform = sh ? `translateY(${sh}px)` : ''; });
  };
  const up = () => {
    g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
    rows.forEach(x => { x.style.transform = ''; }); row.classList.remove('drag');
    const from = rows.indexOf(row); if (to === from) return;
    const L = layerById(id), order = P.layers.slice().reverse();   // the list shows the top layer first
    order.splice(from, 1); order.splice(to, 0, L); P.layers = order.reverse();
    staleAll(true); draw(); renderTimeline(); saveSoon(); fcLayersRender(); toast(`Moved "${L.name}"`);
  };
  g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
}
function fcLayerMenu(id, anchor) {
  const L = layerById(id); if (!L) return;
  const ls = () => { layerSettings(id); return layerSettings.last; };
  popMenu(anchor, [
    { t: '✏️ Rename', fn: () => { const b = ls(); const i = b.querySelector('#lName'); i.focus(); i.select(); } },
    { t: `🔒 Lock${L.locked ? ' ✓' : ''}`, on: L.locked, fn: () => { L.locked = !L.locked; updateUI(); saveSoon(); toast(L.locked ? `🔒 "${L.name}" is locked` : 'Unlocked'); } },
    { t: `📐 Guide layer${L.guide ? ' ✓' : ''}`, on: L.guide, fn: () => { L.guide = !L.guide; staleAll(true); draw(); updateUI(); saveSoon(); toast(L.guide ? '📐 Guide layer: you see it, the movie doesn\'t.' : 'Back in the movie'); } },
    { t: '🎛 Blending mode', fn: () => ls().querySelector('#lBl').focus() },
    { t: '🌫 Opacity', fn: () => ls().querySelector('#lOp').focus() },
    { t: '🔐 Alpha lock', fn: () => ls().querySelector('#lLk').focus() },
    { t: '✂ Clipping mask', fn: () => ls().querySelector('#lCl').focus() },
    { t: '✨ Glow', fn: () => ls().querySelector('#gOn').focus() },
    { t: '⧉ Duplicate', fn: () => ls().querySelector('#lDup').click() },
    { t: '⤓ Merge down', fn: () => ls().querySelector('#lMerge').click() },
    { t: '🗑 Delete', fn: () => ls().querySelector('#lDel').click() },
  ]);
}

/* ---------- rows panel: drag the handle up ---------- */
const fcUrls = new WeakMap();
const fcUrl = b => { let u = fcUrls.get(b); if (!u) { u = URL.createObjectURL(b); fcUrls.set(b, u); } return u; };
function fcRowsSet(frac) {
  frac = clamp(frac, 0, 1); st.fcRowsH = frac; fcSave();
  const open = frac > .05 && !document.body.classList.contains('fcClassic');
  document.body.classList.toggle('fcRowsOpen', open);
  $('#fcRows').style.height = Math.round(frac * 100) + '%';
  $('#fcMini').hidden = frac < .9;
  if (open) { fcRowsRender(); fcMiniShow(cur.i); } else fcMiniStop();
}
function fcHandleWire(h) {
  h.addEventListener('pointerdown', e => {
    e.preventDefault(); h.setPointerCapture(e.pointerId);
    const sr = $('#stage').getBoundingClientRect(), y0 = e.clientY, wasOpen = document.body.classList.contains('fcRowsOpen'); let moved = false;
    const mv = ev => { if (Math.abs(ev.clientY - y0) > 6) moved = true; if (!moved || (!wasOpen && ev.clientY > y0)) return; const f = (sr.bottom - ev.clientY) / sr.height; document.body.classList.add('fcRowsOpen'); $('#fcRows').style.height = clamp(f, 0, 1) * 100 + '%'; };
    const up = ev => {
      h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      if (h.id === 'fcHandle' && !wasOpen && moved && ev.clientY - y0 > 30) return fcBotHide(true);
      if (!moved) return fcRowsSet(st.fcRowsH > .05 && document.body.classList.contains('fcRowsOpen') ? 0 : .5);
      const f = (sr.bottom - ev.clientY) / sr.height; fcRowsSet(f < .22 ? 0 : f < .75 ? .5 : 1);
    };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
}
function fcCellW() { return Math.round(clamp(66 * CW / CH, 48, 140)); }
function fcCellHtml(f, i, L, w) {
  const v = f.data[L.id];
  if (i === cur.i && L.type !== 'text') return `<canvas width="${w * 2}" height="92" data-cc="${L.id}" style="left:0;top:0;width:100%;height:100%"></canvas>`;
  if (!v) return '';
  if (L.type === 'text' || !(v instanceof Blob)) return '<span class="t">T</span>';
  const cb = camBox(f), k = w / cb.w;
  return `<img loading="lazy" src="${fcUrl(v)}" alt="" style="width:${SW * k}px;height:${SH * k}px;left:${-cb.x * k}px;top:${-cb.y * k}px">`;
}
function fcRowsRender() {
  if (!P || !document.body.classList.contains('fcRowsOpen')) return;
  const box = $('#fcRowsIn'), w = fcCellW(), sx = box.scrollLeft, sy = box.scrollTop;
  const nums = `<div class="fcRow fcNumRow"><div class="fcRH" style="font:700 11px system-ui;color:#888">Frames</div><div class="fcCells">${P.frames.map((f, i) => `<span style="width:${w + 4}px" class="${i === cur.i ? 'cur' : ''}" data-n="${i}">${i + 1}</span>`).join('')}</div></div>`;
  const rows = P.layers.slice().reverse().map(L => `<div class="fcRow${L.id === sel ? ' sel' : ''}" data-rl="${L.id}"><div class="fcRH"><span class="ic">${L.type === 'text' ? '🔤' : L.guide ? '📐' : '📚'}</span>
      <button class="nm" data-rn="${L.id}">${esc(L.name)}${L.locked ? ' 🔒' : ''}</button><button class="eye" data-rv="${L.id}">${L.vis ? '👁' : '🚫'}</button></div>
      <div class="fcCells">${P.frames.map((f, i) => { const k = fcLk(i, L.id); return `<button class="fcCell${i === cur.i ? ' cur' : ''}${k.p ? ' lkP' : ''}${k.n ? ' lkN' : ''}" style="width:${w}px" data-rc="${i}|${L.id}">${fcCellHtml(f, i, L, w)}${L.type === 'draw' && !k.n && fcBlock(cur.i, L.id)[1] === i ? `<i class="xb" data-xb="${L.id}" title="Drag to stretch this drawing over more frames"></i>` : ''}</button>`; }).join('')}</div></div>`).join('');
  const step = w + 4, snd = P.sounds.map(s => { sndNorm(s); const x = s.frame * step + 4, ww = Math.max(30, (sndEndF(s) - s.frame) * step - 4);
    return `<div class="fcRow"><div class="fcRH"><span class="ic">🔊</span><button class="nm" data-sn="${s.id}">${esc(s.name)}</button><button class="eye" data-sm="${s.id}">${s.mute ? '🔇' : '🔈'}</button></div>
      <div class="fcSnd" style="width:${(P.frames.length + 2) * step}px"><div class="bar${s.mute ? ' mute' : ''}" data-sn="${s.id}" style="left:${x}px;width:${ww}px">${s.lock ? '🔒' : '🔊'} ${esc(s.name)}</div></div></div>`; }).join('');
  box.innerHTML = nums + rows + snd + `<div class="fcRow"><div class="fcRH"><button class="nm" id="frAddL" style="text-align:center">＋ Layer</button><button class="nm" id="frAddS" style="text-align:center">＋ Sound</button></div></div>`;
  box.scrollLeft = sx; box.scrollTop = sy;
  fcRowsCur();
}
function fcRowsCur() {
  const cb = camBox();
  document.querySelectorAll('#fcRowsIn [data-cc]').forEach(c => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const s = cur.cv.get(c.dataset.cc); if (s) try { g.drawImage(s, cb.x, cb.y, cb.w, cb.h, 0, 0, c.width, c.height); } catch {} });
}
function fcRowsCol(i) {
  if (!document.body.classList.contains('fcRowsOpen') || !P.frames[i]) return;
  const w = fcCellW();
  P.layers.forEach(L => { const el = document.querySelector(`#fcRowsIn [data-rc="${i}|${L.id}"]`); if (el) el.innerHTML = fcCellHtml(P.frames[i], i, L, w); });
  if (i === cur.i) fcRowsCur();
}
let fcRowsLast = -1;
function fcRowsMark() {
  if (!document.body.classList.contains('fcRowsOpen')) return;
  return fcRowsRender();
  if (fcRowsLast !== cur.i && fcRowsLast >= 0 && fcRowsLast < P.frames.length) { const was = fcRowsLast; fcRowsLast = cur.i; fcRowsCol(was); }
  fcRowsLast = cur.i;
  document.querySelectorAll('#fcRowsIn .cur').forEach(e => e.classList.remove('cur'));
  document.querySelectorAll(`#fcRowsIn [data-rc^="${cur.i}|"], #fcRowsIn [data-n="${cur.i}"]`).forEach(e => e.classList.add('cur'));
  document.querySelectorAll('#fcRowsIn [data-rl]').forEach(r => r.classList.toggle('sel', r.dataset.rl === sel));
  fcRowsCol(cur.i);
  const el = document.querySelector(`#fcRowsIn [data-n="${cur.i}"]`), box = $('#fcRowsIn');
  const hw = (box.querySelector('.fcRH') || {}).offsetWidth || 170;
  if (el) { const l = el.offsetLeft - hw; if (l < box.scrollLeft || l + el.offsetWidth > box.scrollLeft + box.clientWidth - hw) box.scrollLeft = l - (box.clientWidth - hw) / 2; }
}
// little player in the corner when the rows fill the screen
let fcMiniP = null;
function fcMiniShow(i) {
  const c = $('#fcMiniCv'); if (!c || $('#fcMini').hidden || fcMiniP) return;
  c.width = 376; c.height = Math.round(376 * CH / CW);
  const f = P.frames[i], g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  if (i === cur.i && viewComp) { const cb = camBox(); drawBgCam(g, c, cb); try { g.drawImage(viewComp, cb.x, cb.y, cb.w, cb.h, 0, 0, c.width, c.height); } catch {} }
  else if (f && f.url) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, c.width, c.height); im.src = f.url; }
  $('#fcMiniT').textContent = fcTimeTxt(i);
}
function drawBgCam(g, c, cb) { g.save(); g.scale(c.width / cb.w, c.height / cb.h); g.translate(-cb.x, -cb.y); try { drawBg(g); } catch {} g.restore(); }
function fcMiniStop() { if (fcMiniP) { clearTimeout(fcMiniP.t); fcMiniP = null; $('#fcMiniPlay').innerHTML = fcI('play'); } }
function fcMiniPlay() {
  if (fcMiniP) { fcMiniStop(); fcMiniShow(cur.i); return; }
  const c = $('#fcMiniCv'), g = c.getContext('2d'), imgs = P.frames.map(f => { if (!f.url) return null; const im = new Image(); im.src = f.url; return im; });
  fcMiniP = { i: 0 }; $('#fcMiniPlay').innerHTML = fcI('stop');
  const step = () => {
    if (!fcMiniP) return; const i = fcMiniP.i % P.frames.length, im = imgs[i];
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); if (im && im.complete) g.drawImage(im, 0, 0, c.width, c.height);
    $('#fcMiniT').textContent = fcTimeTxt(i);
    fcMiniP.i++; fcMiniP.t = setTimeout(step, 1000 / P.fps * (P.frames[i].hold || 1));
  };
  step();
}

// stretched layers: frames that share one drawing for a layer
function fcLk(i, lid) { const F = P.frames, g = F[i] && F[i].lk && F[i].lk[lid]; if (!g) return {}; return { p: i > 0 && F[i - 1].lk && F[i - 1].lk[lid] === g, n: i < F.length - 1 && F[i + 1].lk && F[i + 1].lk[lid] === g }; }
function fcBlock(i, lid) { let a = i, b = i; while (fcLk(a, lid).p) a--; while (fcLk(b, lid).n) b++; return [a, b]; }
function fcStretch(lid, start, end, newEnd) {
  run(async () => {
    await commit();
    const F = P.frames, src = F[start], L = layerById(lid); if (!L || L.type !== 'draw') return;
    const g = (src.lk && src.lk[lid]) || uid(), last = Math.max(end, newEnd), items = [];
    for (let j = start; j <= last; j++) items.push(snapFrame(F[j]));
    for (let j = start; j <= last; j++) {
      const f = F[j]; f.lk = f.lk || {};
      if (j <= newEnd) { f.lk[lid] = g; if (j !== start) { if (src.data[lid]) f.data[lid] = src.data[lid]; else delete f.data[lid]; f.stale = true; } }
      else { delete f.lk[lid]; delete f.data[lid]; f.stale = true; }   // made shorter: those frames are empty on this layer again
    }
    if (newEnd === start) delete src.lk[lid];
    pushUndo({ type: 'multi', items, added: [], at: cur.i });
    await loadFrame(cur.i); await ensureComps(); renderTimeline(); saveSoon(); updateUI();
    toast(newEnd > start ? `↔ "${L.name}" stays the same for ${newEnd - start + 1} frames (draw on any of them to change all)` : `"${L.name}" is back to 1 frame`, 4000);
  });
}
function fcRowsBarDown(e) {
  const bar = e.target.closest('[data-xb]'); if (!bar) return;
  e.preventDefault(); e.stopPropagation(); bar.setPointerCapture(e.pointerId);
  const lid = bar.dataset.xb, [start, end] = fcBlock(cur.i, lid), step = fcCellW() + 4, x0 = e.clientX; let ne = end;
  const mv = ev => {
    ne = clamp(end + Math.round((ev.clientX - x0) / step), start, P.frames.length - 1);
    document.querySelectorAll(`#fcRowsIn [data-rc$="|${lid}"]`).forEach(c => { const i = +c.dataset.rc.split('|')[0]; c.classList.toggle('pv', i >= start && i <= ne); c.classList.toggle('cut', i > ne && i <= end); });
  };
  const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up);
    document.querySelectorAll('#fcRowsIn .pv,#fcRowsIn .cut').forEach(c => c.classList.remove('pv', 'cut'));
    if (ne !== end) fcStretch(lid, start, end, ne); };
  bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
}

/* ---------- full screen while playing (keeps your zoom and turn) ---------- */
function fcFull(on) {
  if (!fcOn()) return;
  if (document.body.classList.contains('fcFull') === !!on) return;
  document.body.classList.toggle('fcFull', !!on);
  requestAnimationFrame(() => { fit(); if (!on) fcPlaceAll(); });
}

/* ---------- swipe the bottom bar away ---------- */
function fcBotHide(hide) {
  document.body.classList.toggle('fcBotHid', !!hide); st.fcBotHid = !!hide; fcSave();
  if (hide) fcRowsSet(0);
  requestAnimationFrame(() => { fit(); fcPlaceAll(); });
}

/* ---------- bottom bar actions ---------- */
function fcMediaMenu(anchor) {
  const pickFile = (accept, capture, fn) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (capture) i.setAttribute('capture', capture); i.onchange = () => { const f = i.files[0]; if (f) fn(f); }; i.click(); };
  const img = async f => { if (!drawTarget()) return; try { const im = await loadImg(f), plain = plainCopy(im); startPlace({ kind: 'img', img: plain, plain, orig: im, cut: false, w: plain.width, h: plain.height }); } catch { toast("Couldn't open that picture."); } };
  const any = f => /^video\//.test(f.type) ? videoSheet(f) : img(f);
  popMenu(anchor, [
    { t: '🖼️ Photos / images', fn: () => pickFile('image/*', null, img) },
    { t: '🎞️ Videos', fn: () => pickFile('video/*', null, videoSheet) },
    { t: '📷 Photo camera', fn: () => pickFile('image/*', 'environment', img) },
    { t: '🎥 Video camera', fn: () => pickFile('video/*', 'environment', videoSheet) },
    { t: '📁 Files', fn: () => pickFile('image/*,video/*', null, any) },
    { t: '✨ Magic cut a photo', fn: () => pickFile('image/*', null, magicCutSheet) },
    { t: '🐌 NWAOS characters', fn: () => openStickers('move') },
  ]);
}
function fcAudioMenu(anchor) {
  popMenu(anchor, [
    { t: '🎤 Record voice', fn: startRecording },
    { t: '🎵 Sound effects', fn: sfxSheet },
    { t: '📁 Sound file (mp3, m4a, wav…)', fn: () => pickSoundFile(false) },
    { t: '🎞️ Sound from a video', fn: () => pickSoundFile(true) },
    { t: `🔊 My sounds (${P.sounds.length})`, fn: soundSheet },
  ]);
}
function fcClear() {
  if (playing) return;
  if (place) { if (place.kind === 'float') deleteFloat(); else { cancelPlace(); toast('🗑 Thrown away'); } return; }   // something picked up: throw just that away
  run(async () => {
    const f = P.frames[cur.i], ids = sel === 'ALL' ? drawLayers().filter(l => l.vis && !l.locked).map(l => l.id) : [sel];
    const L = layerById(ids[0]); if (!ids.length) return;
    if (sel !== 'ALL' && L && L.locked) return toast('🔒 This layer is locked.');
    if (sel !== 'ALL' && L && L.type === 'text') { await commit(); const snap = snapFrame(f); delete f.data[L.id]; pushUndo({ type: 'multi', items: [snap], added: [], at: cur.i }); f.stale = true; await loadFrame(cur.i); await ensureComps(); saveSoon(); return toast('Cleared'); }
    const items = ids.map(id => snapRect(id)).filter(Boolean);
    ids.forEach(id => { ctx2(lcv(id)).clearRect(0, 0, SW, SH); markDirty(id); });
    if (items.length) pushUndo({ type: 'px', id: f.id, items });
    draw(); updateUI(); toast('🗑 Cleared (↶ brings it back)');
  });
}
function fcCopy() {
  if (playing) return;
  if (place && place.kind === 'float') { copySel(place); fcClipKind = 'sel'; updateUI(); toast('📄 Copied what you lassoed. Tap 📋 to paste it (on any frame).'); return; }
  fcClipKind = 'frame';
  run(async () => { await commit(); const f = P.frames[cur.i]; frameClip = { data: cloneData(f.data), comp: f.comp, view: f.view, thumb: f.thumb, hold: f.hold, cam: { ...f.cam } }; updateUI(); toast('📄 Frame copied. Go to a frame and tap 📋 to paste it on top.'); });
}
let fcClipKind = 'frame';
function fcPaste() {
  if (playing) return;
  if (selClip && (fcClipKind === 'sel' || !frameClip)) { if (place) commitPlace(); if (st.tool !== 'lasso') setTool('lasso'); pasteSel(); return; }
  if (!frameClip) return;
  run(async () => {
    const f = P.frames[cur.i], items = [];
    for (const [lid, v] of Object.entries(frameClip.data)) {
      const L = layerById(lid); if (!L || L.type !== 'draw' || !(v instanceof Blob) || L.locked) continue;
      const bm = await createImageBitmap(v); items.push(snapRect(lid)); lcv(lid).getContext('2d').drawImage(bm, 0, 0); bm.close && bm.close(); markDirty(lid);
    }
    if (!items.length) return toast('Nothing to paste here.');
    pushUndo({ type: 'px', id: f.id, items: items.filter(Boolean) }); draw(); updateUI(); toast('📋 Pasted on top of this frame');
  });
}

/* ---------- ⋮ menu ---------- */
function fcDots() {
  const O = onion(), G = st.grid || (st.grid = { on: false, size: 60, color: '#2f6bff', alpha: .3 });
  const li = (id, i, t, extra = '<span class="ar">›</span>') => `<button class="fcLi" id="${id}"><span class="i">${i}</span><span class="t">${t}</span>${extra}</button>`;
  const sw = (id, on) => `<span class="fcSw${on ? ' on' : ''}" id="${id}"></span>`;
  const b = fcSheet(`${X}<h2>${esc(P.name || 'My NWAOS Episode')}</h2><div class="fcList">
    ${li('mPs', '⚙️', 'Project settings')}${li('mFv', '🎞️', 'Frames viewer')}
    <div class="fcLi"><span class="i">🧅</span><span class="t">Onion skin</span><button class="tb sm" id="mOe">Edit</button>${sw('mOs', O.on)}</div>
    <div class="fcLi"><span class="i">#️⃣</span><span class="t">Grid</span><button class="tb sm" id="mGe">Edit</button>${sw('mGs', G.on)}</div>
    ${li('mMc', '✂️', 'Magic cut')}${li('mAi', '🖼️', 'Add image')}${li('mAv', '🎞️', 'Add video')}${li('mSd', '🔊', 'Sounds')}${li('mFps', '⏱', `Speed (${P.fps} fps)`)}${li('mBg', '🌄', 'Background')}
    ${li('mCh', '🐌', 'NWAOS characters')}${li('mGal', '🌍', 'Gallery')}${li('mCz', '⚙️', 'Studio settings (customize everything)')}${li('mFont', '🖋️', 'Font Maker (draw your own font)')}${li('mTour', '❓', 'Quick tour')}${li('mKeys', '⌨️', 'Keyboard and mouse')}${canSwitch() ? li('mSw', STUDIO_ALT ? '⭐' : '🎭', STUDIO_ALT ? 'Switch back to PuppetMaster8' : 'Switch to DefinitelyNotAdmin273') : ''}${li('mOld', '🧰', 'Switch to the NWAOS editor')}
    </div><button class="fcBig" id="mMovie">🎬 Make movie</button>`);
  const on = (id, fn) => b.querySelector('#' + id).onclick = () => { b.close(); fn(); };
  on('mPs', fcProjectSheet); on('mFv', fcFramesViewer); on('mOe', onionSheet); on('mGe', fcGridSheet);
  b.querySelector('#mOs').onclick = e => { O.on = !O.on; e.currentTarget.classList.toggle('on', O.on); run(buildOnion).then(draw); updateUI(); saveSoon(); };
  b.querySelector('#mGs').onclick = e => { G.on = !G.on; e.currentTarget.classList.toggle('on', G.on); saveSt(); draw(); };
  on('mMc', () => fcToolTap('magic')); on('mAi', () => fcMediaMenu($('#fcMedia'))); on('mAv', () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*'; i.onchange = () => i.files[0] && videoSheet(i.files[0]); i.click(); });
  on('mSd', soundSheet); on('mFps', () => $('#fpsBtn').click()); on('mBg', () => $('#bgBtn').click()); on('mCh', () => openStickers('move')); on('mGal', () => gallerySheet('all'));
  on('mCz', fcStudioSettings); on('mFont', () => fontMaker()); on('mTour', fcTour); on('mKeys', keysSheet); if (canSwitch()) on('mSw', studioSwitch); on('mOld', () => { fcSet(false); toast('NWAOS editor. Get back with ⋯ MORE → 📱 FlipaClip screen.', 4500); });
  on('mMovie', () => $('#exportBtn').click());
}
function fcGridSheet() {
  const G = st.grid;
  const b = fcSheet(`${X}<h2>Grid</h2><div class="fcLi"><span class="t">Show the grid</span><span class="fcSw${G.on ? ' on' : ''}" id="gOn"></span></div>
    <div class="fcSl"><label>Size</label><input type="range" id="gSz" min="10" max="240" value="${G.size}"><output id="gSzV">${G.size}</output></div>
    <div class="fcSl"><label>Opacity</label><input type="range" id="gOp" min="5" max="100" value="${Math.round(G.alpha * 100)}"><output id="gOpV">${Math.round(G.alpha * 100)}%</output></div>
    <div class="fcSl"><label>Color</label><input type="color" id="gCol" value="${G.color}"></div><p class="note">The grid is only a helper. It isn't in your movie.</p>`, () => { saveSt(); draw(); });
  b.querySelector('#gOn').onclick = e => { G.on = !G.on; e.currentTarget.classList.toggle('on', G.on); draw(); };
  b.querySelector('#gSz').oninput = e => { G.size = +e.target.value; b.querySelector('#gSzV').textContent = G.size; G.on = true; b.querySelector('#gOn').classList.add('on'); draw(); };
  b.querySelector('#gOp').oninput = e => { G.alpha = e.target.value / 100; b.querySelector('#gOpV').textContent = e.target.value + '%'; draw(); };
  b.querySelector('#gCol').oninput = e => { G.color = e.target.value; draw(); };
}
function fcFramesViewer() {
  const b = fcSheet(`${X}<h2>Frames viewer</h2><p class="note">Tap a frame to go to it. Hold it (or tap it twice) for copy, hold longer, move and delete.</p>
    <div class="fcFrGrid">${P.frames.map((f, i) => `<button class="${i === cur.i ? 'on' : ''}" data-v="${i}">${f.url ? `<img src="${f.url}" alt="">` : ''}<b>${i + 1}${f.hold > 1 ? ' ×' + f.hold : ''}</b></button>`).join('')}</div>`);
  b.querySelectorAll('[data-v]').forEach(x => {
    const held = onHold(x, () => { b.close(); frameMenu(+x.dataset.v, $('#fcStrip')); });
    x.onclick = () => { if (held()) return; const i = +x.dataset.v; if (dblTap('fv' + i)) { b.close(); return frameMenu(i, $('#fcStrip')); } b.close(); run(() => goTo(i)); };
  });
}
function fcTour() {
  const steps = [
    ['🖌️', 'Tools', 'The white bar floats. Drag its six dots to put it anywhere. Tap a tool twice to see its options (size, color, brush).'],
    ['👆', 'Hold and drag', 'Hold SIZE or COLOR in the options bar and drag up or down to change the size or the see-through.'],
    ['💧', 'Pick a color', 'Hold your finger still on the drawing to pick that color. On the fill tool it picks the fill color.'],
    ['🤏', 'Zoom and turn', 'Pinch to zoom, twist two fingers to turn the page, tap two fingers to undo. The ⛶ button at the top fits it back.'],
    ['🎞️', 'Frames', 'Tap ＋ for a new frame (hold it for more). Tap a frame twice or hold it for its menu. Drag the little handle up to see every layer in rows.'],
    ...(matchMedia('(hover:hover) and (pointer:fine)').matches ? [['⌨️', 'On a computer', 'Mouse wheel zooms, right-drag moves the page, Alt + click picks a color, Space plays. Press ? for all the keyboard shortcuts.']] : []),
    ['🎬', 'Make a movie', 'The green share button (or ⋮ → Make movie) saves a video or GIF, or publishes it to the NWAOS gallery.'],
  ];
  let k = 0; st.fcTour = true; saveSt();   // seen once is enough (even if you close it early)
  const b = fcSheet(`${X}<div id="tIn"></div>`), box = b.querySelector('#tIn');
  const paint = () => { const [ic, t, d] = steps[k];
    box.innerHTML = `<div style="text-align:center;font-size:54px;margin:6px 0">${ic}</div><h2 style="text-align:center">${t}</h2><p style="font:500 15px/1.45 system-ui;text-align:center">${d}</p>
      <div class="row" style="justify-content:space-between;margin-top:14px"><button class="tb sm" id="tP" ${k ? '' : 'disabled'}>‹ Back</button><span style="font:700 12px system-ui;color:#888">${k + 1} / ${steps.length}</span>
      <button class="tb sm green" id="tN">${k === steps.length - 1 ? 'Done' : 'Next ›'}</button></div>`;
    box.querySelector('#tP').onclick = () => { k--; paint(); }; box.querySelector('#tN').onclick = () => { if (k === steps.length - 1) { b.close(); st.fcTour = true; saveSt(); } else { k++; paint(); } }; };
  paint();
}

/* ---------- customize: move buttons anywhere + colors ---------- */
function fcCustomize() {
  const T = st.theme, presets = [['NWAOS colors', '#ffffff', '#f2f2f2', 'auto'], ['Night', '#2b2b2b', '#1a1a1a', '#6fd6c2'], ['Grey', '#ffffff', '#a3a3a3', '#6fd6c2'], ['PuppetMaster8', '#ffd400', '#e3f4f4', '#0b7c7f'], ['FlipaClip green', '#ffffff', '#f2f2f2', '#3fb26f'], ['Red + green', '#18b84a', '#ff3b30', '#ffd400'], ['Ocean', '#e6f3ff', '#9fd3ff', '#2f6bff'], ['Candy', '#ffe0f0', '#ff6fb5', '#8b3cff']];
  const b = fcSheet(`${X}<h2>Customize screen</h2>
    <button class="fcBig" id="czMove" style="margin-top:4px">✋ Move buttons around</button>
    <p class="note">Drag any group of buttons anywhere (for example undo to the side or the top). Tap DONE when you're finished.</p>
    <h3>Colors</h3>
    <div class="fcSl"><label>Buttons</label><input type="color" id="czBtn" value="${T.btn}"></div>
    <div class="fcSl"><label>Background</label><input type="color" id="czBg" value="${T.bg}"></div>
    <div class="fcSl"><label>Picked color</label><input type="color" id="czAcc" value="${T.acc === 'auto' ? '#6fd6c2' : T.acc}"></div>
    <div class="row">${presets.map(([n, a, c, d], k) => `<button class="tb sm" data-pr="${k}" style="background:${c};color:${a === '#2b2b2b' ? '#fff' : '#111'}"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${a};border:1px solid #0003"></span> ${n}</button>`).join('')}</div>
    <h3>Put it back</h3><div class="row"><button class="tb sm" id="czRp">↺ BUTTONS BACK WHERE THEY WERE</button><button class="tb sm" id="czRc">↺ NORMAL COLORS</button></div>`);
  const set = (k, v) => { T[k] = v; saveSt(); fcTheme(); };
  b.querySelector('#czBtn').oninput = e => set('btn', e.target.value);
  b.querySelector('#czBg').oninput = e => set('bg', e.target.value);
  b.querySelector('#czAcc').oninput = e => set('acc', e.target.value);
  b.querySelectorAll('[data-pr]').forEach(x => x.onclick = () => { const [, a, c, d] = presets[+x.dataset.pr]; Object.assign(T, { btn: a, bg: c, acc: d }); saveSt(); fcTheme(); b.querySelector('#czBtn').value = a; b.querySelector('#czBg').value = c; b.querySelector('#czAcc').value = d === 'auto' ? '#6fd6c2' : d; });
  b.querySelector('#czRp').onclick = () => { st.fcPos = {}; saveSt(); document.querySelectorAll('.fcg.moved').forEach(e => { e.classList.remove('moved'); e.style.left = e.style.top = ''; }); fcPlaceAll(); toast('Buttons are back.'); };
  b.querySelector('#czRc').onclick = () => { Object.assign(T, { btn: '#ffffff', bg: '#f2f2f2', acc: 'auto' }); saveSt(); fcTheme(); b.close(); };
  b.querySelector('#czMove').onclick = () => { b.close(); fcMoveMode(true); };
}
function fcMoveMode(on) {
  document.body.classList.toggle('fcMove', on);
  document.querySelectorAll('.fcMoveBar').forEach(e => e.remove());
  if (!on) { fcPlaceAll(); return; }
  const bar = document.createElement('div'); bar.className = 'fcMoveBar';
  bar.innerHTML = `✋ Drag the button groups anywhere <button class="tb sm green" id="mvDone">DONE</button>`; document.body.appendChild(bar);
  bar.querySelector('#mvDone').onclick = () => fcMoveMode(false);
}
document.addEventListener('pointerdown', e => {
  if (!document.body.classList.contains('fcMove')) return;
  const g = e.target.closest('.fcg[data-g]'); if (!g) return;
  e.preventDefault(); e.stopPropagation();
  const r = g.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
  g.classList.add('moved'); g.style.left = r.left + 'px'; g.style.top = r.top + 'px';
  const mv = ev => { g.style.left = clamp(ev.clientX - dx, 0, innerWidth - r.width) + 'px'; g.style.top = clamp(ev.clientY - dy, 0, innerHeight - r.height) + 'px'; };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
    const rr = g.getBoundingClientRect(); st.fcPos = st.fcPos || {}; st.fcPos['g_' + g.dataset.g] = { fx: rr.left / Math.max(1, innerWidth - rr.width), fy: rr.top / Math.max(1, innerHeight - rr.height) }; saveSt(); requestAnimationFrame(fit); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}, true);

/* ---------- floating things: placing and dragging ---------- */
function fcPlace(el, key, def) {
  const sr = $('#stage').getBoundingClientRect(), p = (st.fcPos && st.fcPos[key]) || def;
  if (key === 'tools' || key === 'opt' || key === 'place') el.classList.toggle('vert', !!(st.fcPos && st.fcPos[key + 'Vert']));
  const w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = clamp(p.fx, 0, 1) * Math.max(0, sr.width - w) + 'px'; el.style.top = clamp(p.fy, 0, 1) * Math.max(0, sr.height - h) + 'px';
}
function fcPlaceAll() {
  if (!fcOn()) return;
  fcPlace($('#fcTools'), 'tools', { fx: .5, fy: .02 });
  if ($('#fcOpt').classList.contains('open')) fcPlace($('#fcOpt'), 'opt', { fx: .5, fy: .16 });
  if (document.body.classList.contains('fcClassic')) fcPlace($('#fcPF'), 'pf', { fx: .98, fy: .97 });
  for (const [k, p] of Object.entries(st.fcPos || {})) {
    if (!k.startsWith('g_')) continue; const g = document.querySelector(`.fcg[data-g="${k.slice(2)}"]`); if (!g) continue;
    g.classList.add('moved'); const w = g.offsetWidth, h = g.offsetHeight;
    g.style.left = clamp(p.fx, 0, 1) * Math.max(0, innerWidth - w) + 'px'; g.style.top = clamp(p.fy, 0, 1) * Math.max(0, innerHeight - h) + 'px';
  }
}
function fcGripWire(el, key) {
  const grip = el.querySelector('.fcGrip'); if (!grip) return;
  grip.addEventListener('pointerdown', e => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId);
    const sr = $('#stage').getBoundingClientRect(), r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = ev => { el.style.left = clamp(ev.clientX - sr.left - dx, 0, sr.width - el.offsetWidth) + 'px'; el.style.top = clamp(ev.clientY - sr.top - dy, 0, sr.height - el.offsetHeight) + 'px'; };
    const up = () => {
      grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
      st.fcPos = st.fcPos || {};
      if (key === 'tools' || key === 'opt' || key === 'place') {   // pushed against the left/right side = stand up tall
        const l = parseFloat(el.style.left), edge = l < 24 || l > sr.width - el.offsetWidth - 24, mid = parseFloat(el.style.top) > 30 && parseFloat(el.style.top) < sr.height - el.offsetHeight - 30;
        const vert = edge && (mid || el.classList.contains('vert')); if (vert !== el.classList.contains('vert')) { el.classList.toggle('vert', vert); }
        st.fcPos[key + 'Vert'] = vert;
      }
      const l = clamp(parseFloat(el.style.left), 0, sr.width - el.offsetWidth), t = clamp(parseFloat(el.style.top), 0, sr.height - el.offsetHeight);
      st.fcPos[key] = { fx: l / Math.max(1, sr.width - el.offsetWidth), fy: t / Math.max(1, sr.height - el.offsetHeight) }; saveSt(); fcPlace(el, key, st.fcPos[key]);
    };
    grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
}

/* ---------- wiring ---------- */
function fcWire() {
  $('#fcX').onclick = () => run(async () => { stopPlay(); await commit(); await saveNow(); fcHomeOpen(); });
  document.querySelectorAll('#fcTop [data-m]').forEach(b => b.onclick = () => fcMode(b.dataset.m));
  $('#fcFit').onclick = centerOnCam;
  $('#fcShare').onclick = () => $('#exportBtn').click();
  $('#fcDots').onclick = fcDots;
  $('#fcUndo').onclick = undo; $('#fcRedo').onclick = redo;
  $('#fcLayer').onclick = fcLayersOpen;
  $('#fcFirst').onclick = () => { if (!playing && cur.i > 0) fcGo(0); };
  $('#fcLast').onclick = () => { if (!playing && cur.i < P.frames.length - 1) fcGo(P.frames.length - 1); };
  $('#fcPlay').onclick = togglePlay;
  $('#fcMedia').onclick = e => fcMediaMenu(e.currentTarget);
  $('#fcAudio').onclick = e => typeof audOpen === 'function' ? audOpen() : fcAudioMenu(e.currentTarget);
  $('#fcClear').onclick = fcClear; $('#fcCopy').onclick = fcCopy; $('#fcPaste').onclick = fcPaste;
  $('#fcStrip').addEventListener('click', e => {
    const a = e.target.closest('#fcAdd'); if (a) { if (a._held && a._held()) return; return addFrame(st.addMode || 'empty'); }
    const gf = e.target.closest('[data-gf]'); if (gf) return ghostTo(+gf.dataset.gf);
    const b = e.target.closest('[data-ff]'); if (!b || playing) return; if (b._held && b._held()) return;
    { const cl = e.target.closest('[data-cl]'); fcSub = cl ? +cl.dataset.cl : 0; fcSubFor = +b.dataset.ff; }
    const i = +b.dataset.ff; if (st.dblFrame !== false && dblTap('ff' + i)) return frameMenu(i, b);
    fcCenter(i, true); if (i !== cur.i) fcGo(i);
    if (P.sounds.length && !playing) { fcScrubSrcs.forEach(x => { try { x.stop(); } catch {} }); fcScrubSrcs = []; const f = P.frames[i], h = f.hold || 1, sub = fcSubFor === i ? clamp(fcSub, 0, h - 1) : 0; if (!P.sounds.some(x => !x._buf)) fcPlayBit((ticksBefore(i) + sub) / P.fps, Math.min(1.5, (h > 1 ? 1 : 1) / P.fps + .12)); else loadSoundBufs(); }
  });
  const strip = $('#fcStrip');
  strip.addEventListener('scroll', fcScroll, { passive: true });
  strip.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); fcAuto = false; strip.scrollLeft += e.deltaY * (e.deltaMode ? 40 : 1); }, { passive: false });
  strip.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('.xb')) return;
    const x0 = e.clientX, sl0 = strip.scrollLeft; let dragging = false;
    const mv = ev => { if (!dragging && Math.abs(ev.clientX - x0) > 6) { dragging = true; fcTouch = true; fcAuto = false; strip.classList.add('drag'); }
      if (dragging) strip.scrollLeft = sl0 - (ev.clientX - x0); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
      if (dragging) { strip.classList.remove('drag'); strip._noClick = true; setTimeout(() => { strip._noClick = false; }, 50); fcTouch = false; clearTimeout(fcScT); fcScT = setTimeout(fcScrollEnd, 60); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  strip.addEventListener('click', e => { if (strip._noClick) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  strip.addEventListener('contextmenu', e => { const b = e.target.closest('[data-ff]'), a = e.target.closest('#fcAdd'); if (!b && !a) return; e.preventDefault(); if (a) addMenu(a); else frameMenu(+b.dataset.ff, b); });
  // right-click a tool = its options; right-click a layer = its menu
  $('#fcTools').addEventListener('contextmenu', e => { const b = e.target.closest('[data-fct]'); if (!b) return; e.preventDefault(); if (st.tool !== b.dataset.fct) fcToolTap(b.dataset.fct, b); fcOptToggle(true); });
  $('#fcLayers').addEventListener('contextmenu', e => { const r = e.target.closest('[data-l]'); if (!r || r.dataset.l === 'ALL') return; e.preventDefault(); fcLayerMenu(r.dataset.l, r); });
  strip.addEventListener('touchstart', () => { fcGlideStop(); fcTouch = true; fcAuto = false; strip._sl0 = strip.scrollLeft; }, { passive: true });
  // a tap (no sliding) must not snap back to the middle frame: that sent you back after tapping ＋
  const tEnd = () => { fcTouch = false; if (Math.abs(strip.scrollLeft - (strip._sl0 ?? -99)) < 3) return; clearTimeout(fcScT); fcScT = setTimeout(fcScrollEnd, 130); };
  strip.addEventListener('touchend', tEnd, { passive: true }); strip.addEventListener('touchcancel', tEnd, { passive: true });
  $('#view').addEventListener('pointerdown', fcPeekHide, true);
  document.querySelectorAll('[data-fct]').forEach(b => b.onclick = () => fcToolTap(b.dataset.fct, b));
  $('#fcMoreT').onclick = e => popMenu(e.currentTarget, FC_MORE_TOOLS.map(([k, ic, n]) => ({ t: `${ic} ${n}`, on: st.tool === k, fn: () => fcToolTap(k, $('#fcMoreT')) })));
  fcGripWire($('#fcTools'), 'tools'); fcGripWire($('#fcPF'), 'pf');
  $('#fcPF').addEventListener('click', e => { const b = e.target.closest('[data-pf]'); if (!b) return; ({ undo, redo, play: togglePlay, first: () => $('#fcFirst').click(), last: () => $('#fcLast').click() })[b.dataset.pf](); });
  fcHandleWire($('#fcHandle')); fcHandleWire($('#fcHandle2'));
  $('#fcRowsIn').addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#frAddL')) { addLayer(); return; }
    if (t.closest('#frAddS')) return fcAudioMenu(t.closest('#frAddS'));
    const v = t.closest('[data-rv]'); if (v) { const L = layerById(v.dataset.rv); L.vis = !L.vis; staleAll(); draw(); renderTimeline(); saveSoon(); return; }
    const n = t.closest('[data-rn]'); if (n) { const id = n.dataset.rn; if (sel === id || dblTap('rn' + id)) return fcLayerMenu(id, n); sel = id; updateUI(); fcRowsMark(); saveSoon(); return; }
    const sm = t.closest('[data-sm]'); if (sm) { const s = P.sounds.find(x => x.id === sm.dataset.sm); s.mute = !s.mute; renderTimeline(); saveSoon(); return; }
    if (t.closest('[data-sn]')) return soundSheet();
    const c = t.closest('[data-rc]'); if (!c || playing) return;
    const [i, lid] = c.dataset.rc.split('|'); if (dblTap('rc' + i)) return frameMenu(+i, c);
    sel = lid; updateUI(); if (+i !== cur.i) run(() => goTo(+i)); else fcRowsMark();
  });
  $('#fcRowsIn').addEventListener('pointerdown', fcRowsBarDown);
  $('#fcPkAdd').onclick = () => addFrame(st.addMode || 'empty'); $('#fcPkPlay').onclick = togglePlay;
  const h3 = $('#fcHandle3'); h3.addEventListener('pointerdown', e => { const y0 = e.clientY; h3.setPointerCapture(e.pointerId);
    h3.onpointerup = ev => { h3.onpointerup = null; if (y0 - ev.clientY > 10 || Math.abs(y0 - ev.clientY) < 6) fcBotHide(false); }; });
  $('#fcMiniPlay').onclick = fcMiniPlay; $('#fcMiniX').onclick = () => { fcMiniStop(); fcRowsSet(.5); };
  addEventListener('resize', () => requestAnimationFrame(fcPlaceAll));
}

/* ---------- start ---------- */
fcBuild(); fcTheme();
if (st.fcUI !== 'nwaos') { document.body.classList.add('fc'); fcMode(st.fcMode || 'studio', true); }
requestAnimationFrame(() => { fit(); fcAll(); if (st.fcRowsH > .05) fcRowsSet(st.fcRowsH); });
if (st.fcBotHid) document.body.classList.add('fcBotHid');
(function waitP() { if (!P) return setTimeout(waitP, 200); fcAll(); if (fcOn() && !/[?&](gallery|channel|watch)=/.test(location.search)) fcHomeOpen(); if (fcOn() && !st.fcTour) (function tourWhenFree() { if (st.fcTour) return; if (document.querySelector('#sheets .back')) return setTimeout(tourWhenFree, 700); fcTour(); })(); })();

/* ---------- home screen: all your animations as tiles ---------- */
let fcHomeWait = false, fcHomeUrls = [], fcHomeTab = 'projects', fcHomeQ = '';
function fcHomeClose() { document.body.classList.remove('fcHomeOn'); fcHomeUrls.forEach(u => URL.revokeObjectURL(u)); fcHomeUrls = []; requestAnimationFrame(() => { fit(); fcPlaceAll(); }); }
const fcLen = p => { const t = Array.isArray(p.frames) ? p.frames.reduce((a, f) => a + (f.hold || 1), 0) : (p.holds || p.frames || 1), sec = Math.floor(t / (p.fps || 12)); return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; };
async function fcHomeOpen() {
  const H = $('#fcHome'); document.body.classList.add('fcHomeOn');
  H.innerHTML = `<header class="hh"><button class="fcb" id="hMenu" title="Menu"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h12M4 17h16"/></svg></button>
      <div class="hlogo"><span class="mark">NWAOS</span><small>animation maker</small></div>
      <span style="display:flex;gap:4px"><button class="fcb hswitch" id="hSwitch" hidden></button><button class="fcb" id="hSearch" title="Search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></button></span></header>
    <input class="hq" id="hQ" placeholder="Search your animations" value="${esc(fcHomeQ)}" ${fcHomeQ ? '' : 'hidden'}>
    <nav class="htabs"><button data-ht="projects">Projects</button><button data-ht="movies">Movies</button><span style="flex:1"></span></nav>
    <div class="hbody" id="hBody"><p class="hnote">Loading…</p></div>
    <footer class="hfoot"><button class="hnav on" id="hHome"><svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M6 5h12M8 2.5h8"/></svg><b>HOME</b></button>
      <button class="hplus" id="hNew" title="New animation">＋</button>
      <button class="hnav" id="hDisc"><svg viewBox="0 0 24 24"><path d="M5 19c1-4 3-6 5-7"/><path d="M14 4c3 0 6 3 6 6l-7 7-6-6z"/><circle cx="15" cy="9" r="1.6"/></svg><b>DISCOVER</b></button></footer>`;
  H.querySelectorAll('[data-ht]').forEach(b => { b.classList.toggle('on', b.dataset.ht === fcHomeTab); b.onclick = () => { fcHomeTab = b.dataset.ht; fcHomeOpen(); }; });
  H.querySelector('#hSwitch').onclick = studioSwitch; fcSwitchBtn();
  H.querySelector('#hMenu').onclick = e => popMenu(e.currentTarget, [
    ...(canSwitch() ? [{ t: STUDIO_ALT ? '⭐ Switch back to PuppetMaster8' : '🎭 Switch to DefinitelyNotAdmin273', fn: studioSwitch }] : []),
    { t: '← Back to the NWAOS site', fn: () => { location.href = '/'; } }, { t: '🌍 NWAOS gallery', fn: () => gallerySheet('all') },
    { t: '⚙️ Studio settings', fn: fcStudioSettings }, { t: '🖋️ Font Maker', fn: () => fontMaker() }, { t: '❓ Quick tour', fn: () => { fcHomeClose(); fcTour(); } }, { t: '🧰 Switch to the NWAOS editor', fn: () => { fcHomeClose(); fcSet(false); } }]);
  H.querySelector('#hSearch').onclick = () => { const q = H.querySelector('#hQ'); q.hidden = !q.hidden; if (!q.hidden) q.focus(); else { fcHomeQ = ''; paint(); } };
  H.querySelector('#hQ').oninput = e => { fcHomeQ = e.target.value; paint(); };
  H.querySelector('#hNew').onclick = () => { fcHomeWait = P ? P.id : 'none'; newSheet(); };
  H.querySelector('#hDisc').onclick = () => gallerySheet('all');
  let local = []; try { local = await DB.all(); } catch (e) { console.warn(e); }
  // animations saved in your account that this device doesn't have yet (or has an older copy of)
  const cloud = typeof cloudList === 'function' ? await cloudList() : [], byId = new Map(local.map(p => [p.id, p]));
  for (const m of cloud) { const l = byId.get(m.id); if (!l) local.push({ ...m, cloud: 'only' }); else if ((m.updated || 0) > (l.updated || 0) + 1000) l.cloudNewer = true; }
  const all = local.sort((a, b) => b.updated - a.updated);
  fcHomeUrls.forEach(u => URL.revokeObjectURL(u)); fcHomeUrls = [];
  const covers = {}; for (const p of all) { if (p.cloud) { covers[p.id] = p.cover || ''; continue; } covers[p.id] = await coverUrl(p); if (covers[p.id]) fcHomeUrls.push(covers[p.id]); }
  const tile = (p, big) => `<div class="htile${big ? ' big' : ''}" data-p="${p.id}"><div class="th" style="background-color:${esc((p.bg && p.bg.color) || '#fff')};${covers[p.id] ? `background-image:url(${covers[p.id]})` : ''};aspect-ratio:${p.cw || 960}/${p.ch || 540}">
      <span class="bd"><i>${fcLen(p)}</i><b>${p.fps || 12} fps</b></span><button class="tm" data-tm="${p.id}" title="More">⋯</button>${p.cloud || p.cloudNewer ? `<span class="cl" title="${p.cloud ? 'In your account, not on this device yet' : 'A newer copy is in your account'}">☁️${p.cloudNewer ? ' newer' : ''}</span>` : ''}</div><div class="nm">${esc(p.name)}</div></div>`;
  function paint() {
    const q = fcHomeQ.trim().toLowerCase(), list = q ? all.filter(p => p.name.toLowerCase().includes(q)) : all, body = H.querySelector('#hBody');
    if (fcHomeTab === 'movies') {
      body.innerHTML = `<p class="hnote">Tap an animation to make it into a movie (video or GIF), or publish it to the NWAOS gallery.</p><h4>ALL</h4><div class="hall">${list.map(p => tile(p)).join('')}</div>
        <div class="row" style="padding:10px 20px"><button class="tb sm" id="hMine">🌍 MY PUBLISHED ANIMATIONS</button></div>`;
      body.querySelector('#hMine').onclick = () => gallerySheet('mine');
    } else body.innerHTML = (q ? '' : `<h4>RECENT</h4><div class="hrecent">${list.slice(0, 6).map(p => tile(p, true)).join('')}</div>`) + `<h4>ALL</h4><div class="hall">${list.map(p => tile(p)).join('') || '<p class="hnote">Nothing found.</p>'}</div>`;
    body.querySelectorAll('[data-p]').forEach(t => {
      const p = all.find(x => x.id === t.dataset.p), held = onHold(t, () => fcTileMenu(p, t));
      t.onclick = e => { if (held() || e.target.closest('[data-tm]')) return; fcOpenFromHome(p, fcHomeTab === 'movies' ? 'movie' : null); };
    });
    body.querySelectorAll('[data-tm]').forEach(b => b.onclick = e => { e.stopPropagation(); fcTileMenu(all.find(x => x.id === b.dataset.tm), b); });
  }
  paint();
}
function fcOpenFromHome(p, then) {
  run(async () => {
    if (p.cloud || p.cloudNewer) {   // bring it down from your account first
      toast('☁️ Getting it from your account…', 20000);
      try { await cloudPull(p.id, n => toast(`☁️ Getting it from your account… (${n})`, 20000)); toast('☁️ Got it!'); }
      catch (e) { console.warn(e); toast("😕 Couldn't get it from your account. Check the internet and try again."); if (p.cloud) return; }
      if (P && P.id === p.id) { P = null; }
    }
    if (!P || p.id !== P.id) await openProject(await DB.get(p.id) || p);
    fcHomeClose();
    if (then === 'movie') $('#exportBtn').click();
    if (then === 'publish') publishSheet();
  });
}
function fcTileMenu(p, anchor) {
  if (p.cloud) return popMenu(anchor, [{ t: '☁️ Get it onto this device and open it', fn: () => fcOpenFromHome(p) },
    { t: '🗑 Delete it from my account', fn: () => { if (!confirm(`Delete "${p.name}" from your account? This can't be undone.`)) return; cloudDelete(p.id).then(fcHomeOpen); } }]);
  popMenu(anchor, [
    { t: '✏️ Open', fn: () => fcOpenFromHome(p) },
    { t: '🌍 Publish to the gallery', fn: () => fcOpenFromHome(p, 'publish') },
    { t: '🎬 Make movie', fn: () => fcOpenFromHome(p, 'movie') },
    { t: '🔤 Rename', fn: () => askName('RENAME', p.name, name => run(async () => { if (P && p.id === P.id) { P.name = name; $('#projName').textContent = name; await saveNow(); } else { const d = await DB.get(p.id); if (!d) return; d.name = name; d.updated = Date.now(); await DB.put(d); if (typeof cloudPush === 'function') cloudPush(p.id); } fcHomeOpen(); })) },
    { t: '⧉ Duplicate', fn: () => run(async () => { if (P && p.id === P.id) { await commit(); await saveNow(); } const src = await hydrate(await DB.get(p.id)); src.id = uid(); src.name = (src.name + ' (Copy)').slice(0, 200); src.updated = Date.now(); await saveRecord(src); if (typeof cloudPush === 'function') cloudPush(src.id); fcHomeOpen(); toast('Copied!'); }) },
    { t: '🗑 Delete', fn: () => { if (!confirm(`Delete "${p.name}"? This can't be undone.`)) return;
      run(async () => { await deleteProject(p.id); if (typeof cloudDelete === 'function') cloudDelete(p.id); if (P && p.id === P.id) { const rest = (await DB.all()).sort((a, c) => c.updated - a.updated); P = null; await openProject(rest[0] || blankProject()); await saveNow(); } toast('Deleted.'); fcHomeOpen(); }); } },
  ]);
}

// copying with the little bar's 📄 COPY also makes the bottom 📋 paste the lasso selection
{ const _copySel = copySel; copySel = function (p) { fcClipKind = 'sel'; return _copySel(p); }; }

// the small floating bar for a picked-up picture / lasso selection: size, turn, flip, stamp a copy (drag it by its six dots)
function fcPlaceBar(p, bar) {
  const anim = p.kind === 'anim', fl = p.kind === 'float';
  const chip = (id, inner, lbl, title) => `<button class="fcb fcChip" id="${id}" title="${title || lbl}">${inner}<small>${lbl}</small></button>`;
  bar.className = 'placebar fcpb fcFloat';
  bar.innerHTML = fcGrip() + chip('pbS', '<span style="font-size:18px">⤡</span>', Math.round(p.scale * 100) + '%', 'Size: hold and drag (corner dots work too)') +
    chip('pbR', '<span style="font-size:18px">↻</span>', p.rot + '°', 'Turn: hold and drag') + chip('pbF', '<span style="font-size:18px">⇋</span>', 'Flip', 'Flip') +
    (fl ? chip('pbC', '<span style="font-size:18px">⧉</span>', 'Stamp', 'Stamp a copy here and keep moving') : '') +
    (p.kind === 'img' ? chip('pbCut', '<span style="font-size:18px">✂️</span>', p.cut ? 'Cut on' : 'Cut off', 'Magic cut the background') : '') +
    (anim ? chip('pbN', '<span style="font-size:18px">🎞️</span>', p.frames + ' fr', 'How many frames: hold and drag') + chip('pbSp', `<span style="font-size:18px">${p.speed === 2 ? '🐢' : '🐇'}</span>`, p.speed === 2 ? 'Slow' : 'Normal', 'Speed') +
      chip('pbW', '<span style="font-size:18px">🚶</span>', p.walk ? 'Walking' : 'Walk', 'Walk across') + (p.walk ? chip('pbOK', '<span style="font-size:18px">✓</span>', 'Put on', 'Put it on') : '') : '');
  bar.hidden = false;
  fcGripWire(bar, 'place'); fcPlace(bar, 'place', { fx: .5, fy: .97 });
  const q = s2 => bar.querySelector(s2);
  fcDragChip(q('#pbS'), { get: () => Math.round(p.scale * 100), set: v => { p.scale = v / 100; draw(); }, min: 5, max: 400, per: 1, round: 1, fmt: v => `Size ${v}%` });
  fcDragChip(q('#pbR'), { get: () => p.rot, set: v => { p.rot = v; draw(); }, min: -180, max: 180, per: 1, round: 1, fmt: v => `Turn ${v}°`, tap: () => { p.rot = (Math.round(p.rot / 90) * 90 + 90 + 180) % 360 - 180; fcPlaceBar(p, bar); draw(); } });
  q('#pbF').onclick = () => { p.flip = !p.flip; draw(); };
  if (fl) q('#pbC').onclick = () => { stampFloat(p); pushUndoFloat(p); p.before = p.parts.map(pt => snapRect(pt.lid)); toast('Stamped a copy. Keep moving!'); };
  const cb = q('#pbCut'); if (cb) cb.onclick = () => { p.cut = !p.cut; if (p.cut && !p.cutImg) p.cutImg = cutOut(p.orig || p.plain); p.img = p.cut ? p.cutImg : p.plain; const s3 = p.scale * p.w; p.w = p.img.width; p.h = p.img.height; p.scale = s3 / p.w; fcPlaceBar(p, bar); draw(); };
  if (anim) {
    fcDragChip(q('#pbN'), { get: () => p.frames, set: v => { p.frames = v; }, min: 1, max: MAXF - cur.i, per: .25, round: 1, fmt: v => `${v} frames`, tap: () => { p.frames = Math.min(MAXF - cur.i, p.frames + 1); fcPlaceBar(p, bar); } });
    q('#pbSp').onclick = () => { p.speed = p.speed === 2 ? 1 : 2; fcPlaceBar(p, bar); };
    q('#pbW').onclick = () => { p.walk = !p.walk; if (p.walk) p.flip = p.x2 < p.x; fcPlaceBar(p, bar); draw(); };
    const ok = q('#pbOK'); if (ok) ok.onclick = commitPlace;
  }
}

/* ---------- project settings (like FlipaClip's): name, background, format, then Save Changes ---------- */
function fcProjectSheet(isNew) {
  isNew = isNew === true;
  const D = isNew ? { name: '', fps: st.newFps || 12, bg: { color: '#ffffff', img: null, src: null, paper: !!st.newPaper }, size: st.newSize || '16:9' } : { name: P.name || '', fps: P.fps || 12, bg: { ...P.bg } };
  const pw = () => isNew ? SIZES[D.size][0] : CW, ph = () => isNew ? SIZES[D.size][1] : CH;
  const sizeLbl = k => ({ '16:9': 'YouTube (16:9)', '4:3': 'Old TV (4:3)', '1:1': 'Square (1:1)', '9:16': 'Shorts (9:16)' }[k] || k);
  const sizeName = isNew ? [D.size] : Object.entries(SIZES).find(([, [w, h]]) => w === CW && h === CH);
  const b = fcSheet(`${X}<div class="ps">
    <label class="psl">Project Name</label><input class="psName" id="psName" maxlength="200" value="${esc(D.name)}" placeholder="My NWAOS Episode">
    <label class="psl">Background</label>
    <div class="psBg"><canvas id="psCv"></canvas><div class="psBtns">
      <button class="fcb" id="psPlaces" title="NWAOS places">🔖</button><button class="fcb" id="psCol" title="A color">🎨</button>
      <button class="fcb" id="psPic" title="A picture">🖼️</button><button class="fcb" id="psCam" title="Take a photo">📷</button>
      <button class="fcb" id="psPaper" title="Paper look">📜</button><input type="color" id="psColIn" hidden></div></div>
    <label class="psl">Format</label>
    <div class="psFmt"><button id="psSize"><span>Canvas Size</span><b id="psSizeV">${sizeName ? sizeLbl(sizeName[0]) : CW + '×' + CH}</b></button><button id="psFps"><span>Frames Per Second</span><b id="psFpsV">${D.fps} FPS</b></button></div>
    ${isNew ? '' : `<label class="psl">More</label>
    <div class="fcList"><button class="fcLi" id="psStage"><span class="i">⤢</span><span class="t">Drawing area (room around the camera)</span><span class="ar">›</span></button>
      <button class="fcLi" id="psMore"><span class="i">⚙️</span><span class="t">Pen and text settings (stabilizer, pressure)</span><span class="ar">›</span></button></div>`}
    <button class="fcBig" id="psSave" ${isNew ? '' : 'disabled'}>${isNew ? 'Create Project' : 'Save Changes'}</button></div>`);
  const q = x => b.querySelector(x), save = q('#psSave');
  const sameBg = (x, y) => (x.color || '') === (y.color || '') && (x.img || null) === (y.img || null) && (x.src || null) === (y.src || null) && !!x.paper === !!y.paper;
  const changed = () => { if (isNew) return; save.disabled = D.name.trim() === (P.name || '') && D.fps === P.fps && sameBg(D.bg, P.bg); };
  // the background preview
  const cv = q('#psCv');
  const paintBg = async () => {
    cv.width = 560; cv.height = Math.round(560 * ph() / pw()); cv.style.maxHeight = '300px'; cv.style.objectFit = 'cover';
    const g = cv.getContext('2d'); g.fillStyle = D.bg.color || '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    const src = D.bg.img ? URL.createObjectURL(D.bg.img) : D.bg.src;
    if (src) { try { const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
      const k = Math.max(cv.width / im.width, cv.height / im.height), w = im.width * k, h = im.height * k; g.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); } catch {} if (D.bg.img) URL.revokeObjectURL(src); }
    if (D.bg.paper) { g.fillStyle = g.createPattern(paperTex(), 'repeat'); g.fillRect(0, 0, cv.width, cv.height); }
    q('#psPaper').classList.toggle('on', !!D.bg.paper); changed();
  };
  paintBg();
  q('#psName').oninput = e => { D.name = e.target.value; changed(); };
  q('#psPlaces').onclick = e => popMenu(e.currentTarget, [{ t: '⬜ Plain white', fn: () => { D.bg = { color: '#ffffff', img: null, src: null, paper: D.bg.paper }; paintBg(); } }]
    .concat(BGS.map(([f, n]) => ({ t: '🏙️ ' + n, fn: () => { D.bg = { color: '#ffffff', img: null, src: `${IMG}bg/${f}`, paper: D.bg.paper }; paintBg(); } })))
    .concat([{ t: '🔥 Lava Ball', fn: () => { D.bg = { color: '#ffffff', img: null, src: `${IMG}games/lava-ball.jpg`, paper: D.bg.paper }; paintBg(); } }]));
  const ci = q('#psColIn'); ci.value = D.bg.color || '#ffffff';
  q('#psCol').onclick = () => ci.click();
  ci.oninput = () => { D.bg = { color: ci.value, img: null, src: null, paper: D.bg.paper }; paintBg(); };
  const pic = capture => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (capture) i.setAttribute('capture', 'environment');
    i.onchange = async () => { const f = i.files[0]; if (!f) return;
      try { const im = await loadImg(f), k = Math.min(1, 2400 / Math.max(im.width, im.height)), c = newCv(Math.round(im.width * k), Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); D.bg = { color: '#ffffff', img: await toBlob(c, 'image/jpeg', .9), src: null, paper: D.bg.paper }; paintBg(); }
      catch { toast("Couldn't open that picture."); } };
    i.click(); };
  q('#psPic').onclick = () => pic(false); q('#psCam').onclick = () => pic(true);
  q('#psPaper').onclick = () => { D.bg = { ...D.bg, paper: !D.bg.paper }; paintBg(); };
  q('#psSize').onclick = e => isNew ? popMenu(e.currentTarget, Object.keys(SIZES).map(k => ({ t: sizeLbl(k), on: k === D.size, fn: () => { D.size = k; q('#psSizeV').textContent = sizeLbl(k); paintBg(); } }))) : toast('The canvas shape is picked when you make a new animation. Use ⤢ Drawing area for more room around it.', 4500);
  q('#psFps').onclick = e => popMenu(e.currentTarget, [4, 6, 8, 10, 12, 15, 20, 24, 30, 60].map(n => ({ t: `${n} FPS`, on: n === D.fps, fn: () => { D.fps = n; q('#psFpsV').textContent = n + ' FPS'; changed(); } })));
  if (!isNew) { q('#psStage').onclick = () => { b.close(); stageSheet(); };
    q('#psMore').onclick = () => { b.close(); $('#setBtn').click(); }; }
  if (isNew) { save.onclick = () => { b.close(); st.newFps = D.fps; st.newSize = D.size; st.newPaper = !!D.bg.paper; saveSt();
    const pr = blankProject(D.name.trim() || 'My NWAOS Episode', D.size); pr.fps = D.fps; pr.bg = { ...D.bg }; run(() => openProject(pr).then(saveNow)); }; return; }
  save.onclick = () => run(async () => {
    const bgChanged = !sameBg(D.bg, P.bg);
    P.name = (D.name.trim() || 'My NWAOS Episode').slice(0, 200); $('#projName').textContent = P.name;
    P.fps = D.fps; $('#fpsNum').textContent = P.fps;
    if (bgChanged) { P.bg = D.bg; await loadBg(); staleAll(true); }
    b.close(); renderTimeline(); draw(); await saveNow(); toast('✓ Saved');
  });
}

// the green ＋ (new animation) uses the same clean card as project settings
{ const _newSheet = newSheet; newSheet = function () { return fcOn() ? fcProjectSheet(true) : _newSheet(); }; }
addEventListener('resize', () => requestAnimationFrame(() => { if (P && fcOn() && !playing) fcCenter(cur.i, false); }));

// the switch button at the top of the home screen (only shows for PuppetMaster8 / DefinitelyNotAdmin273)
function fcSwitchBtn() {
  const b = document.getElementById('hSwitch'); if (!b) return;
  b.hidden = !canSwitch(); if (b.hidden) return;
  b.textContent = STUDIO_ALT ? '⭐ PuppetMaster8' : '🎭 DefinitelyNotAdmin273';
  b.title = STUDIO_ALT ? 'Switch back to PuppetMaster8' : 'Switch to DefinitelyNotAdmin273 (one tap)';
}

/* ---------- ⚙️ Studio settings: switches for lots of things, show/hide any button, button size, saved studios ---------- */
const FC_SWITCHES = [
  ['Drawing', [
    ['lassoFill', true, 'Lasso fills in while you circle'],
    ['holdPick', true, 'Hold your finger still on the drawing to pick a color'],
    ['pressure', false, 'Press harder = thicker (Apple Pencil / pen)'],
    ['rotate', true, 'Two fingers can turn the page'],
    ['twoTapUndo', true, 'Tap with two fingers to undo'],
    ['textLayers', false, 'Each text gets its own layer (so you can retype it later)'],
    ['carrySel', false, 'Something you picked up comes along when you go to another frame'],
  ]],
  ['Frames and playing', [
    ['dblFrame', true, 'Tap a frame twice for its menu'],
    ['playFull', true, 'Hide all the buttons while it plays'],
    ['showNums', true, 'Numbers on the frames'],
    ['showTime', true, 'Show the time next to play'],
  ]],
  ['Sound', [
    ['recCount', true, '3-2-1 countdown before recording'],
    ['recPlay', true, 'Play the animation while recording'],
    ['recHear', false, 'Also play my other sounds while recording (headphones)'],
  ]],
  ['Screen', [
    ['toolNames', false, 'Names under the tools'],
    ['fcBotHid', false, 'Bottom bar hidden (swipe its handle to bring it back)'],
  ]],
];
const FC_BUTTONS = [['Tool bar', [['[data-fct="brush"]', '🖌️ Pen'], ['[data-fct="eraser"]', '🧽 Eraser'], ['[data-fct="fill"]', '🪣 Fill'], ['[data-fct="text"]', '🔤 Text'], ['[data-fct="lasso"]', '➰ Lasso'], ['#fcMoreT', '⋯ More tools']]],
  ['Bottom bar', [['#fcUndo', '↶ Undo'], ['#fcRedo', '↷ Redo'], ['#fcLayer', '📚 Layers'], ['#fcFirst', '⏮ First frame'], ['#fcLast', '⏭ Last frame'], ['#fcMedia', '🖼️ Image/video'], ['#fcAudio', '🎵 Audio'], ['#fcClear', '🗑 Clear'], ['#fcCopy', '📄 Copy'], ['#fcPaste', '📋 Paste']]],
  ['Top bar', [['#fcShare', '📤 Share / make movie']]]];
const fcOnOff = (k, d) => st[k] === undefined ? d : st[k] !== false;
function fcPrefs() {
  const hid = new Set(st.fcHidden || []);
  FC_BUTTONS.forEach(([, list]) => list.forEach(([sel]) => document.querySelectorAll(sel).forEach(el => el.classList.toggle('uhid', hid.has(sel)))));
  const B = document.body.classList;
  B.toggle('fcNoNums', !fcOnOff('showNums', true)); B.toggle('fcNoTime', !fcOnOff('showTime', true)); B.toggle('fcNames', fcOnOff('toolNames', false));
  B.toggle('fcBotHid', fcOnOff('fcBotHid', false));
  document.body.style.setProperty('--fcZ', { small: .85, normal: 1, big: 1.2, huge: 1.4 }[st.fcSize || 'normal']);
}
const FC_STUDIO_KEYS = ['theme', 'fcPos', 'fcHidden', 'fcSize', 'fcMode', ...FC_SWITCHES.flatMap(([, l]) => l.map(x => x[0]))];
const fcStudioNow = () => { const o = {}; FC_STUDIO_KEYS.forEach(k => { if (st[k] !== undefined) o[k] = JSON.parse(JSON.stringify(st[k])); }); return o; };
function fcStudioUse(data) {
  FC_STUDIO_KEYS.forEach(k => { if (data[k] !== undefined) st[k] = JSON.parse(JSON.stringify(data[k])); else if (k === 'fcPos') st.fcPos = {}; });
  saveSt(); fcTheme(); document.querySelectorAll('.fcg.moved').forEach(e => { e.classList.remove('moved'); e.style.left = e.style.top = ''; });
  fcPrefs(); fcMode(st.fcMode || 'studio', true); requestAnimationFrame(() => { fit(); fcPlaceAll(); });
}
function fcStudioSettings() {
  const b = fcSheet(`${X}<h2>⚙️ Studio settings</h2><p class="note">Make the studio yours. Everything is saved to your account, and you can save whole setups as studios to switch between.</p><div id="ssIn"></div>`, () => { saveSt(); updateUI(); fcPrefs(); });
  const box = b.querySelector('#ssIn');
  const paint = () => {
    const hid = new Set(st.fcHidden || []), studios = st.studios || [];
    box.innerHTML = `
      <h3>💾 My studios</h3>
      <div class="fcList">${studios.map((S, i) => `<div class="fcLi"><span class="i">🎨</span><span class="t">${esc(S.name)}</span><button class="tb sm green" data-su="${i}">USE</button><button class="tb sm" data-ss="${i}" title="Save what I have now into it">💾</button><button class="tb sm" data-sx="${i}">🗑</button></div>`).join('') || '<p class="note">No saved studios yet.</p>'}</div>
      <div class="row"><button class="tb sm green" id="ssNew">＋ SAVE THIS SETUP AS A STUDIO</button><button class="tb sm" id="ssCode">📤 SHARE CODE</button><button class="tb sm" id="ssPaste">📥 USE A CODE</button><button class="tb sm" id="ssReset">↺ BACK TO NORMAL</button></div>
      <h3>🎨 Look</h3>
      <div class="fcList"><button class="fcLi" id="ssCz"><span class="i">🎨</span><span class="t">Colors and moving buttons around</span><span class="ar">›</span></button></div>
      <div class="fcSl"><label>Button size</label><div class="fcSeg">${[['small', 'Small'], ['normal', 'Normal'], ['big', 'Big'], ['huge', 'Huge']].map(([k, n]) => `<button data-sz="${k}" class="${(st.fcSize || 'normal') === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      ${FC_SWITCHES.map(([sec, list]) => `<h3>${esc(sec)}</h3><div class="fcList">${list.map(([k, d, n]) => `<div class="fcLi" data-sw="${k}"><span class="t">${esc(n)}</span><span class="fcSw${fcOnOff(k, d) ? ' on' : ''}"></span></div>`).join('')}</div>`).join('')}
      <h3>👀 Which buttons show</h3><p class="note">Turn off buttons you never use. (The keyboard shortcuts still work.)</p>
      ${FC_BUTTONS.map(([sec, list]) => `<b class="ssb">${esc(sec)}</b><div class="fcList">${list.map(([sel, n]) => `<div class="fcLi" data-bt='${sel}'><span class="t">${esc(n)}</span><span class="fcSw${hid.has(sel) ? '' : ' on'}"></span></div>`).join('')}</div>`).join('')}`;
    const q = x => box.querySelector(x), qa = x => box.querySelectorAll(x);
    qa('[data-sw]').forEach(r => r.onclick = () => { const k = r.dataset.sw, d = FC_SWITCHES.flatMap(([, l]) => l).find(x => x[0] === k)[1]; st[k] = !fcOnOff(k, d); saveSt(); fcPrefs(); updateUI(); draw(); paint(); if (k === 'fcBotHid') requestAnimationFrame(() => { fit(); fcPlaceAll(); }); });
    qa('[data-bt]').forEach(r => r.onclick = () => { const h = new Set(st.fcHidden || []), k = r.dataset.bt; if (h.has(k)) h.delete(k); else h.add(k); st.fcHidden = [...h]; saveSt(); fcPrefs(); paint(); });
    qa('[data-sz]').forEach(x => x.onclick = () => { st.fcSize = x.dataset.sz; saveSt(); fcPrefs(); requestAnimationFrame(() => { fit(); fcPlaceAll(); }); paint(); });
    q('#ssCz').onclick = () => { b.close(); fcCustomize(); };
    q('#ssNew').onclick = () => askName('NAME THIS STUDIO', 'My studio ' + ((st.studios || []).length + 1), name => { st.studios = [...(st.studios || []), { name: name.slice(0, 30), data: fcStudioNow() }]; saveSt(); toast('💾 Saved!'); paint(); });
    qa('[data-su]').forEach(x => x.onclick = () => { const S = st.studios[+x.dataset.su]; fcStudioUse(S.data); toast(`🎨 Using "${S.name}"`); paint(); });
    qa('[data-ss]').forEach(x => x.onclick = () => { const S = st.studios[+x.dataset.ss]; S.data = fcStudioNow(); saveSt(); toast(`💾 Saved into "${S.name}"`); });
    qa('[data-sx]').forEach(x => x.onclick = () => { const S = st.studios[+x.dataset.sx]; if (!confirm(`Delete the studio "${S.name}"?`)) return; st.studios.splice(+x.dataset.sx, 1); saveSt(); paint(); });
    q('#ssCode').onclick = () => { const code = 'NWAOS-STUDIO:' + btoa(unescape(encodeURIComponent(JSON.stringify(fcStudioNow())))); try { navigator.clipboard.writeText(code); toast('📤 Copied! Send it to a friend, and they tap 📥 USE A CODE.', 4500); } catch { prompt('Copy this code:', code); } };
    q('#ssPaste').onclick = () => { const c = prompt('Paste a studio code:'); if (!c) return;
      try { const data = JSON.parse(decodeURIComponent(escape(atob(c.trim().replace(/^NWAOS-STUDIO:/, ''))))); fcStudioUse(data); toast('🎨 Using that studio! (Save it with ＋ to keep it.)', 4000); paint(); } catch { toast("😕 That code didn't work."); } };
    q('#ssReset').onclick = () => { if (!confirm('Put everything back to normal? (Your saved studios stay.)')) return; const keep = st.studios; FC_STUDIO_KEYS.forEach(k => { delete st[k]; }); st.studios = keep; st.theme = { bg: '#f2f2f2' }; st.fcPos = {}; fcStudioUse({}); paint(); };
  };
  paint();
}
fcPrefs();
