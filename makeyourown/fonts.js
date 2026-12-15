/* ============================================================
   🖋️ Drawn fonts: fonts you make by drawing every letter.
   - Each letter is saved as pen lines (not a picture), so it stays sharp at any size.
   - Your fonts live in st.myFonts (saved to your account with your settings).
   - Text that uses a drawn font carries its own copy of the letters it needs (o.cf),
     so it still looks right if the font changes or someone else opens the animation.
   - Built-in drawn fonts (like PuppetMaster8's) come from files in fonts/.
   ============================================================ */
const FONT_CHARS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?\'"-:;()&+=/#@$%*'];
const FONT_FILES = [['pm8', "PuppetMaster8's font", 'fonts/pm8.json']];
const FONT_BUILT = [];          // built-in drawn fonts that loaded
const FONT_PENS = [['Thin', 40], ['Medium', 70], ['Thick', 110]];
// a letter box is 1000 × 1000: top of capitals 150, middle line 420, bottom line 750, tails go down to 950
const FBOX = { cap: 150, mid: 420, base: 750, tail: 950 };

FONT_FILES.forEach(([id, name, url]) => fetch(url + '?v=' + (typeof BUILD !== 'undefined' ? BUILD : 1)).then(r => r.ok ? r.json() : null).then(j => {
  if (j && j.g) FONT_BUILT.push({ id, name: j.name || name, g: j.g, v: j.v || 1, built: true });
}).catch(() => {}));

const myFonts = () => (st.myFonts = Array.isArray(st.myFonts) ? st.myFonts : []);
const fontById = id => FONT_BUILT.find(f => f.id === id) || myFonts().find(f => f.id === id);
const fontKey = f => 'cf:' + f.id + '@' + (f.v || 1);
function fontSave() { saveSt(); txtCache.clear(); try { typeof cloudSettingsPush === 'function' && cloudSettingsPush(); } catch {} }

function fontGlyph(g, ch) {
  if (g[ch] && g[ch].length) return g[ch];
  const o = ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
  return g[o] && g[o].length ? g[o] : null;
}
function fontSubset(f, text) {          // just the letters this text needs
  const g = {}; for (const ch of new Set(text)) { const s = fontGlyph(f.g, ch); if (s) g[ch] = s; }
  return { n: f.name, g };
}
function glyphBox(strokes) {
  let a = 1e9, b = -1e9;
  strokes.forEach(s => { const r = s[0] / 2; for (let i = 1; i < s.length; i += 2) { a = Math.min(a, s[i] - r); b = Math.max(b, s[i] + r); } });
  return a > b ? [0, 300] : [a, b];
}
function strokePath(g, s, sc, ox, oy) {
  g.beginPath(); g.moveTo(ox + s[1] * sc, oy + s[2] * sc);
  if (s.length <= 3) g.lineTo(ox + s[1] * sc + .01, oy + s[2] * sc);
  for (let i = 3; i < s.length; i += 2) g.lineTo(ox + s[i] * sc, oy + s[i + 1] * sc);
}

// draws text in a drawn font. size = how tall the letter box is (80 → same size as the other fonts)
function drawnTextCanvas(o, size = 80) {
  const G = (o.cf && o.cf.g) || {}, sc = size / 800, lineH = 1050 * sc, gap = 90 * sc, space = 320 * sc, pad = 16 + (o.outline ? 6 : 0);
  const fbFont = `bold ${Math.round(size * .78)}px Arial`, m = newCv(1, 1).getContext('2d'); m.font = fbFont;
  const lines = String(o.text).split('\n').map(l => [...l].map(ch => {
    const s = fontGlyph(G, ch);
    if (s) { const [a, b] = glyphBox(s); return { s, a, w: (b - a) * sc + gap }; }
    if (ch === ' ') return { w: space };
    return { t: ch, w: m.measureText(ch).width + gap };
  }));
  const W = Math.ceil(Math.max(1, ...lines.map(l => l.reduce((n, c) => n + c.w, 0)))) + pad * 2, H = Math.ceil(lineH * lines.length) + pad * 2;
  const c = newCv(Math.max(4, W), Math.max(4, H)), g = c.getContext('2d');
  g.lineCap = 'round'; g.lineJoin = 'round'; g.font = fbFont; g.textBaseline = 'alphabetic';
  const pass = (col, extra) => {
    g.strokeStyle = col; g.fillStyle = col;
    lines.forEach((l, i) => {
      let x = pad; const top = pad + i * lineH;
      l.forEach(ch => {
        if (ch.s) ch.s.forEach(s => { g.lineWidth = s[0] * sc + extra; strokePath(g, s, sc, x - ch.a * sc, top); g.stroke(); });
        else if (ch.t) { if (extra) { g.lineWidth = extra; g.strokeText(ch.t, x, top + FBOX.base * sc); } g.fillText(ch.t, x, top + FBOX.base * sc); }
        x += ch.w;
      });
    });
  };
  if (o.outline) pass('#111', 10);
  pass(o.color || '#111', 0);
  return c;
}
function fontPreview(f, text, h = 26, color = '#111') {
  const c = drawnTextCanvas({ text: text || f.name, cf: fontSubset(f, text || f.name), color }, h * 2.2);
  return c.toDataURL();
}
const fontAll = () => [...FONT_BUILT, ...myFonts()];

/* ---------- 🖋️ Font Maker: your fonts ---------- */
function fontMaker(after) {
  const S = typeof fcSheet === 'function' ? fcSheet : sheet;
  const mine = myFonts();
  const b = S(`${X}<h2>🖋️ Font Maker</h2><p class="note">Make your own font by drawing every letter, one at a time. Then pick it in 🔤 Text.</p>
    <div id="fmList"></div>
    <div class="row" style="margin-top:10px"><button class="tb red" id="fmNew">＋ NEW FONT</button><button class="tb" id="fmCode">📥 USE A FONT CODE</button></div>`, () => after && after());
  const list = b.querySelector('#fmList');
  const drawList = () => {
    list.innerHTML = (mine.length ? '' : '<p class="note">No fonts yet. Tap ＋ NEW FONT to start drawing!</p>') + mine.map(f => {
      const n = FONT_CHARS.filter(ch => f.g[ch] && f.g[ch].length).length;
      return `<div class="row" style="align-items:center;border:2px solid #ccc;border-radius:12px;padding:8px;margin:6px 0">
        <img src="${fontPreview(f, f.name, 30)}" style="height:30px;max-width:45%;object-fit:contain;object-position:left">
        <span class="note" style="margin:0;flex:1">${n} of ${FONT_CHARS.length} drawn</span>
        <button class="tb sm green" data-ed="${f.id}">✏️ DRAW</button><button class="tb sm" data-sh="${f.id}">📤</button><button class="tb sm" data-rn="${f.id}">🏷️</button><button class="tb sm" data-dl="${f.id}">🗑</button></div>`;
    }).join('');
    list.querySelectorAll('[data-ed]').forEach(x => x.onclick = () => { b.close(); fontDraw(fontById(x.dataset.ed), 0, after); });
    list.querySelectorAll('[data-sh]').forEach(x => x.onclick = () => fontShare(fontById(x.dataset.sh)));
    list.querySelectorAll('[data-rn]').forEach(x => x.onclick = () => { const f = fontById(x.dataset.rn); askName('🏷️ FONT NAME', f.name, v => { f.name = v; f.v = (f.v || 1) + 1; fontSave(); drawList(); }); });
    list.querySelectorAll('[data-dl]').forEach(x => x.onclick = () => {
      const f = fontById(x.dataset.dl); if (!confirm(`Throw away the font "${f.name}"? Text you already made with it stays the same.`)) return;
      mine.splice(mine.indexOf(f), 1); fontSave(); drawList();
    });
  };
  drawList();
  b.querySelector('#fmNew').onclick = () => askName('🖋️ NAME YOUR FONT', `${(typeof ME !== 'undefined' && ME && ME.name) || 'My'} font`, v => {
    if (mine.length >= 12) { toast('You can keep 12 fonts. Throw one away first.'); return; }
    const f = { id: uid(), name: v, g: {}, v: 1, made: Date.now() }; mine.push(f); fontSave(); b.close(); fontDraw(f, 0, after);
  });
  b.querySelector('#fmCode').onclick = () => {
    const c = prompt('Paste a font code (it starts with NWAOS-FONT:)'); if (!c) return;
    try {
      const j = JSON.parse(decodeURIComponent(escape(atob(c.trim().replace(/^NWAOS-FONT:/, '')))));
      if (!j.g) throw 0; if (mine.length >= 12) { toast('You can keep 12 fonts. Throw one away first.'); return; }
      mine.push({ id: uid(), name: String(j.name || 'Font').slice(0, 40), g: j.g, v: 1, made: Date.now() }); fontSave(); drawList(); toast('🖋️ Got the font! Pick it in 🔤 Text.');
    } catch { toast("That code didn't work. Copy the whole thing and try again."); }
  };
}
function fontFileText(f) { return JSON.stringify({ name: f.name, by: (typeof ME !== 'undefined' && ME && ME.name) || '', v: f.v || 1, g: f.g }); }
function fontShare(f) {
  const S = typeof fcSheet === 'function' ? fcSheet : sheet;
  const b = S(`${X}<h2>📤 Share "${esc(f.name)}"</h2>
    <p class="note"><b>💾 Save font file</b> saves it on your device. Send that file to Flipper (Claude) in the chat, and it can be built into the Animation Maker for everybody.</p>
    <div class="row"><button class="tb red" id="fsFile">💾 SAVE FONT FILE</button><button class="tb" id="fsCode">📋 COPY FONT CODE</button></div>
    <p class="note">A font code is for friends: they paste it in 🖋️ Font Maker → 📥 USE A FONT CODE.</p>`);
  b.querySelector('#fsFile').onclick = () => {
    const blob = new Blob([fontFileText(f)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = f.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() + ' font.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  b.querySelector('#fsCode').onclick = async () => {
    const code = 'NWAOS-FONT:' + btoa(unescape(encodeURIComponent(fontFileText(f))));
    try { await navigator.clipboard.writeText(code); toast('📋 Font code copied!'); } catch { prompt('Copy this font code:', code); }
  };
}

/* ---------- drawing the letters, one at a time ---------- */
function fontDraw(f, start, after) {
  if (!f) return;
  const S = typeof fcSheet === 'function' ? fcSheet : sheet;
  let i = Math.max(0, start || FONT_CHARS.findIndex(ch => !(f.g[ch] && f.g[ch].length))), pen = st.fontPen || 70, ghost = st.fontGhost !== false;
  if (i < 0) i = 0;
  let strokes = [], cur = null;
  const b = S(`${X}<h2 style="margin-bottom:4px">🖋️ ${esc(f.name)}</h2>
    <div class="row" style="align-items:center;justify-content:space-between;margin:0"><div style="font:900 28px Orbitron,sans-serif" id="fdWho"></div><span class="note" style="margin:0" id="fdCount"></span></div>
    <div style="display:flex;justify-content:center"><canvas id="fdCv" style="width:min(78vw,340px);height:min(78vw,340px);border:3px solid var(--ink);border-radius:14px;background:#fff;touch-action:none;cursor:crosshair"></canvas></div>
    <div class="row" style="justify-content:center;margin-top:8px"><button class="tb" id="fdBack">◀ BACK</button><button class="tb" id="fdUndo">↩ UNDO</button><button class="tb" id="fdClear">🗑 CLEAR</button><button class="tb red" id="fdNext">NEXT ▶</button></div>
    <div class="row" style="justify-content:center">${FONT_PENS.map(([n, w]) => `<button class="tb sm" data-pen="${w}">${n}</button>`).join('')}<button class="tb sm" id="fdGhost"></button></div>
    <p class="note" style="margin:4px 0">Draw between the lines: capitals from the top line to the bottom line, small letters from the dotted line down. Tails (like g and y) go below.</p>
    <div id="fdAll" style="display:flex;flex-wrap:wrap;gap:4px"></div>
    <div class="row" style="margin-top:10px"><button class="tb green" id="fdDone">✓ DONE</button><button class="tb" id="fdTry">🔤 TRY IT</button></div>`, () => { keep(); fontSave(); removeEventListener('keydown', kd); removeEventListener('resize', fit); after && after(); });
  const cv = b.querySelector('#fdCv'), g = cv.getContext('2d');
  function fit() { const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); paint(); }
  const sc = () => cv.width / 1000;
  function paint() {
    const k = sc(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    const line = (y, dash, col) => { g.save(); g.strokeStyle = col; g.lineWidth = Math.max(1, 2 * k * 1.5); g.setLineDash(dash ? [12 * k * 1.5, 10 * k * 1.5] : []); g.beginPath(); g.moveTo(0, y * k); g.lineTo(cv.width, y * k); g.stroke(); g.restore(); };
    line(FBOX.cap, false, '#9ad'); line(FBOX.mid, true, '#bbb'); line(FBOX.base, false, '#e77'); line(FBOX.tail, true, '#ddd');
    if (ghost) { g.save(); g.fillStyle = 'rgba(0,0,0,.08)'; g.font = `${Math.round(820 * k)}px 'Patrick Hand', Arial`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(FONT_CHARS[i], 500 * k, FBOX.base * k); g.restore(); }
    g.strokeStyle = '#111'; g.lineCap = 'round'; g.lineJoin = 'round';
    [...strokes, ...(cur ? [cur] : [])].forEach(s => { g.lineWidth = s[0] * k; strokePath(g, s, k, 0, 0); g.stroke(); });
  }
  const keep = () => { const ch = FONT_CHARS[i]; if (strokes.length) f.g[ch] = strokes.map(s => s.map(Math.round)); else delete f.g[ch]; f.v = (f.v || 1) + 1; };
  const go = n => { keep(); fontSave(); i = (n + FONT_CHARS.length) % FONT_CHARS.length; load(); };
  function load() {
    strokes = (f.g[FONT_CHARS[i]] || []).map(s => s.slice()); cur = null;
    b.querySelector('#fdWho').textContent = 'Draw:  ' + FONT_CHARS[i];
    b.querySelector('#fdCount').textContent = `${FONT_CHARS.filter(ch => f.g[ch] && f.g[ch].length).length} of ${FONT_CHARS.length} drawn`;
    b.querySelector('#fdAll').innerHTML = FONT_CHARS.map((ch, k) => `<button data-j="${k}" style="min-width:30px;height:30px;border-radius:8px;border:2px solid ${k === i ? 'var(--ink)' : '#ccc'};background:${f.g[ch] && f.g[ch].length ? 'var(--fcAcc,#6fd6c2)' : '#fff'};font:700 15px system-ui;padding:0 4px;color:#111">${esc(ch)}</button>`).join('');
    b.querySelectorAll('[data-j]').forEach(x => x.onclick = () => go(+x.dataset.j));
    b.querySelectorAll('[data-pen]').forEach(x => x.classList.toggle('green', +x.dataset.pen === pen));
    b.querySelector('#fdGhost').textContent = ghost ? '👻 Trace letter: on' : '👻 Trace letter: off';
    paint();
  }
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 1000]; };
  let pid = null;
  cv.addEventListener('pointerdown', e => { if (pid !== null) return; pid = e.pointerId; cv.setPointerCapture(pid); const [x, y] = pt(e); cur = [pen, x, y]; paint(); e.preventDefault(); });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== pid || !cur) return;
    (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => { const [x, y] = pt(ev), lx = cur[cur.length - 2], ly = cur[cur.length - 1]; if (Math.hypot(x - lx, y - ly) > 7) cur.push(x, y); });
    paint();
  });
  const up = e => { if (e.pointerId !== pid) return; pid = null; if (cur) { strokes.push(cur); cur = null; keep(); } paint(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  b.querySelector('#fdBack').onclick = () => go(i - 1);
  b.querySelector('#fdNext').onclick = () => go(i + 1);
  b.querySelector('#fdUndo').onclick = () => { strokes.pop(); keep(); paint(); };
  b.querySelector('#fdClear').onclick = () => { strokes = []; keep(); paint(); };
  b.querySelectorAll('[data-pen]').forEach(x => x.onclick = () => { pen = st.fontPen = +x.dataset.pen; saveSt(); load(); });
  b.querySelector('#fdGhost').onclick = () => { ghost = st.fontGhost = !ghost; saveSt(); load(); };
  b.querySelector('#fdDone').onclick = () => b.close();
  b.querySelector('#fdTry').onclick = () => {
    keep(); fontSave();
    const S2 = typeof fcSheet === 'function' ? fcSheet : sheet;
    const t = sheet(`${X}<h2>🔤 Try "${esc(f.name)}"</h2><textarea class="field" id="ftT" rows="2">The quick brown fox jumps over the lazy dog!</textarea><div style="background:#fff;border:2px solid #ccc;border-radius:12px;padding:8px;margin-top:8px;overflow:auto"><img id="ftI" style="max-width:100%"></div>`);
    const show = () => { const v = t.querySelector('#ftT').value || ' '; t.querySelector('#ftI').src = drawnTextCanvas({ text: v, cf: fontSubset(f, v), color: '#111' }, 60).toDataURL(); };
    t.querySelector('#ftT').oninput = show; show(); void S2;
  };
  function kd(e) { if (!b.isConnected) return; if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight' || e.key === 'Enter') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1); else if ((e.ctrlKey || e.metaKey) && e.key === 'z') b.querySelector('#fdUndo').click(); }
  addEventListener('keydown', kd);
  load(); requestAnimationFrame(fit); addEventListener('resize', fit);
}

/* ---------- FlipaClip-style text: tap T, tap the page, type, Insert. Tap T twice for Font / Size / Color ---------- */
function textFontNow() {
  let f = st.lastFont || FONTS[0][0];
  if (f.startsWith('cf:')) { const d = fontById(f.slice(3).split('@')[0]); f = d ? fontKey(d) : FONTS[0][0]; }
  return f;
}
function textObjFor(t, font) {
  const o = { text: t, font, color: st.textColor || '#111111', outline: st.textOutline !== false };
  if (font.startsWith('cf:')) { const d = fontById(font.slice(3).split('@')[0]); if (d) o.cf = fontSubset(d, t); }
  return o;
}
function textFontName(font) {
  if (font.startsWith('cf:')) { const d = fontById(font.slice(3).split('@')[0]); return d ? d.name : 'Font'; }
  const k = FONTS.findIndex(x => x[0] === font); return k >= 0 ? FONTS[k][1] : 'Font';
}
function textHitAt(p) {        // a text on this frame under your finger?
  const f = P.frames[cur.i]; if (!f) return null;
  const L = P.layers.slice().reverse().find(l => l.type === 'text' && l.vis !== false && f.data[l.id] && textHit(f.data[l.id], p));
  return L ? L.id : null;
}
function fcTextDialog(p, editId) {
  const f = P.frames[cur.i], L = editId ? layerById(editId) : null, old = L ? f.data[L.id] : null;
  const b = sheet(`<div class="txd"><h3>${old ? 'Edit text' : 'Insert text'}</h3>
    <textarea id="txdIn" rows="1" placeholder="">${old ? esc(old.text) : ''}</textarea>
    <div class="txdB"><button id="txdNo">Cancel</button><button id="txdGo" ${old ? '' : 'disabled'}>${old ? 'Done' : 'Insert'}</button></div></div>`);
  b.querySelector('.sheet').classList.add('txdS');
  const inp = b.querySelector('#txdIn'), go = b.querySelector('#txdGo');
  const grow = () => { inp.style.height = 'auto'; inp.style.height = Math.min(160, inp.scrollHeight) + 'px'; go.disabled = !inp.value.trim(); };
  inp.oninput = grow; setTimeout(() => { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); grow(); }, 30);
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go.click(); } };
  b.querySelector('#txdNo').onclick = () => b.close();
  go.onclick = async () => {
    const t = inp.value.trim(); if (!t) return; b.close();
    const font = old ? old.font : textFontNow(), o = old ? { ...old, text: t } : textObjFor(t, font);
    if (old && font.startsWith('cf:')) { const d = fontById(font.slice(3).split('@')[0]); o.cf = d ? fontSubset(d, t) : old.cf; }
    for (const k of ['x', 'y', 'scale', 'sx', 'sy', 'rot', 'flip']) if (!old) delete o[k];
    try { if (!font.startsWith('cf:')) await document.fonts.load(font, t); } catch {}
    txtCache.clear(); const c = textCanvas(o);
    if (old) startPlace({ kind: 'text', o: { text: o.text, font: o.font, color: o.color, outline: o.outline, ...(o.cf ? { cf: o.cf } : {}) }, img: c, w: c.width, h: c.height, x: old.x, y: old.y, scale: old.scale, sx: old.sx || 1, sy: old.sy || 1, rot: old.rot || 0, flip: !!old.flip, edit: L.id, old });
    else {
      if (!st.textLayers && !drawTarget()) return;
      const q = { kind: 'text', o, img: c, w: c.width, h: c.height };
      if (p) { q.x = p.x; q.y = p.y; }
      if (st.textSize) q.scale = st.textSize / 80;
      startPlace(q);
    }
  };
}
function fcTextTap(p) { const id = textHitAt(p); if (id) textSelect(id); else fcTextDialog(p); }
// tap words with T: pick them up (move, size, turn). Double-tap them to change the words.
function textSelect(id) {
  const L = layerById(id), old = P.frames[cur.i].data[id]; if (!old) return;
  txtCache.clear(); const o = { text: old.text, font: old.font, color: old.color, outline: old.outline, ...(old.cf ? { cf: old.cf } : {}) }, c = textCanvas(o);
  startPlace({ kind: 'text', o, img: c, w: c.width, h: c.height, x: old.x, y: old.y, scale: old.scale, sx: old.sx || 1, sy: old.sy || 1, rot: old.rot || 0, flip: !!old.flip, edit: L.id, old });
  toast('Double-tap the words to change them.');
}
function fcTextEditPlace() {
  const p = place; if (!p || p.kind !== 'text') return;
  const b = sheet(`<div class="txd"><h3>Edit text</h3><textarea id="txdIn" rows="1">${esc(p.o.text)}</textarea>
    <div class="txdB"><button id="txdNo">Cancel</button><button id="txdGo">Done</button></div></div>`);
  b.querySelector('.sheet').classList.add('txdS');
  const inp = b.querySelector('#txdIn'), go = b.querySelector('#txdGo');
  const grow = () => { inp.style.height = 'auto'; inp.style.height = Math.min(160, inp.scrollHeight) + 'px'; go.disabled = !inp.value.trim(); };
  inp.oninput = grow; setTimeout(() => { inp.focus(); inp.select(); grow(); }, 30);
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go.click(); } };
  b.querySelector('#txdNo').onclick = () => b.close();
  go.onclick = async () => {
    const t = inp.value.trim(); if (!t || !place) return; b.close();
    const o = { ...place.o, text: t };
    if (String(o.font).startsWith('cf:')) { const d = fontById(o.font.slice(3).split('@')[0]); if (d) o.cf = fontSubset(d, t); }
    try { if (!String(o.font).startsWith('cf:')) await document.fonts.load(o.font, t); } catch {}
    txtCache.clear(); const c = textCanvas(o);
    Object.assign(place, { o, img: c, w: c.width, h: c.height }); draw(); typeof renderPlaceBar === 'function' && renderPlaceBar();
  };
}
// the Font list (like FlipaClip's)
function fcFontList() {
  const S = typeof fcSheet === 'function' ? fcSheet : sheet, now = textFontNow();
  const row = (attr, inner, on) => `<button class="fntRow${on ? ' on' : ''}" ${attr}>${inner}<span class="ck">${on ? '✓' : ''}</span></button>`;
  const b = S(`${X}<h2>Font</h2><div class="fntList">
    ${FONTS.map(([f, n, css], k) => row(`data-font="${k}"`, `<span style="${css};font-size:22px">${n}</span>`, now === f)).join('')}
    ${fontAll().length ? '<h3>Drawn fonts</h3>' : ''}
    ${fontAll().map(f => row(`data-cf="${f.id}"`, `<img src="${fontPreview(f, f.name, 28)}" style="height:28px;max-width:70%;object-fit:contain;object-position:left">`, now.startsWith('cf:' + f.id + '@'))).join('')}
    <button class="fntRow" id="fntMake"><span>🖋️ Make your own font…</span></button></div>`, () => { typeof fcOptRender === 'function' && $('#fcOpt').classList.contains('open') && fcOptRender(); });
  const pick = v => { st.lastFont = v; saveSt(); b.close(); toast('Font: ' + textFontName(v)); };
  b.querySelectorAll('[data-font]').forEach(x => x.onclick = () => pick(FONTS[+x.dataset.font][0]));
  b.querySelectorAll('[data-cf]').forEach(x => x.onclick = () => pick(fontKey(fontById(x.dataset.cf))));
  b.querySelector('#fntMake').onclick = () => { b.close(); fontMaker(() => fcFontList()); };
}
