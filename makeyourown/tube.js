/* ============================================================
   🌍 The NWAOS gallery, YouTube style: a full page of animations,
   a watch page (big player, heart balloons, vote, comments, up next),
   and channel pages (someone's animations, Theories posts and badges).
   Uses the studio's helpers from index.html. Names start with tube…
   ============================================================ */
'use strict';

const TUBE_HB = '<img class="hbi" src="/images/heart-balloon.png" alt="heart balloons">';
const TUBE = { stack: [], prof: {}, stop: null, all: null };
const tubePfp = p => `/images/pfp/${(p && p.pfp) || 'giant-snail'}.jpg`;
const tubeBadgeName = id => id.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ').replace('Creators', "Creator's").replace('Bobs', "Bob's");
async function tubeProfile(uid) {
  if (TUBE.prof[uid] !== undefined) return TUBE.prof[uid];
  try { const d = await fdb.collection('profiles').doc(uid).get(); TUBE.prof[uid] = d.exists ? d.data() : null; } catch { TUBE.prof[uid] = null; }
  return TUBE.prof[uid];
}
const tubeLen = a => { const s = Math.round(a.secs || (a.frames || 1) / (a.fps || 12)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// same kind of word filter as the other NWAOS games: no rude words, links or phone numbers
const TUBE_BAD_ROOT = ['fuck', 'fuk', 'fck', 'shit', 'sh1t', 'bitch', 'biatch', 'cunt', 'nigg', 'niga', 'fagg', 'whore', 'slut', 'pussy', 'bastard', 'asshole', 'dickhead', 'retard', 'porn', 'penis', 'vagina', 'boob', 'rape', 'motherf', 'wtf', 'stfu', 'dumbass', 'jackass', 'damnit', 'goddam', 'kill yourself', 'hate you'];
const TUBE_BAD_WORD = new Set(['ass', 'arse', 'dick', 'cock', 'piss', 'tit', 'tits', 'sex', 'sexy', 'kys', 'fag', 'hell', 'damn', 'crap', 'nude', 'nudes', 'hoe', 'thot', 'stupid', 'idiot', 'dumb']);
function tubeClean(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (!t) return '';
  if (/\b\d{3}[\s.-]?\d{3}[\s.-]?\d{4}\b|@[a-z0-9-]+\.[a-z]{2,}|https?:|www\.|\.(com|net|org|gg|io)\b/i.test(t)) return null;
  const n = t.toLowerCase().replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/(.)\1{2,}/g, '$1$1');
  if (TUBE_BAD_ROOT.some(r => n.includes(r))) return null;
  const toks = n.split(/[^a-z]+/).filter(Boolean), bad = w => TUBE_BAD_WORD.has(w) || TUBE_BAD_WORD.has(w.replace(/(.)\1+/g, '$1')) || TUBE_BAD_ROOT.some(r => w.includes(r));
  if (toks.some(bad)) return null;
  let run = ''; for (const w of toks.concat([''])) { if (w.length === 1) run += w; else { if (run.length > 2 && bad(run)) return null; run = ''; } }
  return t;
}

/* ---------- the page ---------- */
function tubeEl() {
  let T = document.getElementById('tube'); if (T) return T;
  T = document.createElement('div'); T.id = 'tube';
  T.innerHTML = `<header class="th"><button class="tbk" id="tubeBack" title="Back">←</button>
      <div class="hlogo" id="tubeLogo"><span class="mark">NWAOS</span><small>gallery</small></div>
      <input class="tq" id="tubeQ" placeholder="🔍 Search animations">
      <button class="tpub" id="tubePub" title="Publish your animation">📤 <span>Publish</span></button></header>
    <main class="tbody" id="tubeBody"></main>`;
  document.body.appendChild(T);
  T.querySelector('#tubeBack').onclick = tubeBack;
  T.querySelector('#tubeLogo').onclick = () => tubeGo({ v: 'list', tab: 'all' }, true);
  T.querySelector('#tubePub').onclick = () => publishSheet();
  T.querySelector('#tubeQ').oninput = e => { TUBE.q = e.target.value; const cur = TUBE.stack[TUBE.stack.length - 1]; if (cur && cur.v === 'list') tubeList(cur); else tubeGo({ v: 'list', tab: 'all' }); };
  return T;
}
function tubeClose() { if (TUBE.stop) TUBE.stop(); TUBE.stack = []; const T = document.getElementById('tube'); if (T) T.classList.remove('on'); document.body.classList.remove('tubeOn'); }
function tubeBack() { if (TUBE.stop) TUBE.stop(); TUBE.stack.pop(); const prev = TUBE.stack.pop(); if (!prev) return tubeClose(); tubeGo(prev); }
function tubeGo(view, reset) {
  if (playing) stopPlay();
  if (TUBE.stop) { TUBE.stop(); TUBE.stop = null; }
  const T = tubeEl(); T.classList.add('on'); document.body.classList.add('tubeOn');
  if (reset) TUBE.stack = [];
  TUBE.stack.push(view);
  T.querySelector('#tubeBody').scrollTop = 0;
  if (view.v === 'list') return tubeList(view);
  if (view.v === 'watch') return tubeWatch(view);
  if (view.v === 'channel') return tubeChannel(view);
}
// the studio still calls these two names
function gallerySheet(tab) { tubeGo({ v: 'list', tab: tab || 'all' }, true); }
function watchSheet(a) { tubeGo({ v: 'watch', a }); }

async function tubeLoad(force) {
  if (TUBE.all && !force && Date.now() - TUBE.allT < 30000) return TUBE.all;
  const q = await fdb.collection('anims').where('status', '==', 'approved').get();
  TUBE.all = q.docs.map(d => ({ id: d.id, ...d.data() })).filter(a => a.ready).sort((x, y) => timeOf(y) - timeOf(x)); TUBE.allT = Date.now();
  return TUBE.all;
}
function tubeCard(a, opt = {}) {
  const p = TUBE.prof[a.uid];
  return `<div class="vc" data-w="${a.id}"><div class="vt"><img src="${esc(a.thumb || '')}" alt="" loading="lazy"><span class="dur">${tubeLen(a)}</span>
      ${a.status === 'waiting' ? '<span class="st">⏳ WAITING</span>' : a.status === 'rejected' ? '<span class="st red">NOT APPROVED</span>' : ''}${!a.ready ? '<span class="st red">UPLOAD DIDN\'T FINISH</span>' : ''}${a.vote ? '<span class="vb">🗳️</span>' : ''}</div>
    <div class="vm">${opt.noAv ? '' : `<img class="av" src="${tubePfp(p)}" data-ch="${a.uid}" alt="">`}<div class="vi"><b>${esc(a.title)}</b>
      <small>${opt.noAv ? '' : `<span class="nm" data-ch="${a.uid}">${esc(a.name)}</span><br>`}${TUBE_HB} ${heartsOf(a)} · ${ago(timeOf(a))}</small></div></div>
    ${opt.mod && a.status !== 'approved' ? `<div class="row"><button class="tb sm blue" data-appr="${a.id}">✓ APPROVE</button>${a.status === 'waiting' ? `<button class="tb sm" data-rej="${a.id}">✕ SAY NO</button>` : ''}</div>` : ''}</div>`;
}
function tubeWire(box, list) {
  box.querySelectorAll('[data-w]').forEach(c => c.onclick = e => {
    if (e.target.closest('[data-ch],[data-appr],[data-rej]')) return;
    const a = list.find(x => x.id === c.dataset.w); tubeGo({ v: 'watch', a });
  });
  box.querySelectorAll('[data-ch]').forEach(x => x.onclick = e => { e.stopPropagation(); tubeGo({ v: 'channel', uid: x.dataset.ch }); });
  box.querySelectorAll('[data-appr]').forEach(x => x.onclick = () => creditSheet(list.find(a => a.id === x.dataset.appr), true, () => { TUBE.all = null; tubeGo(TUBE.stack.pop()); }));
  box.querySelectorAll('[data-rej]').forEach(x => x.onclick = async () => { x.disabled = true; try { await fdb.collection('anims').doc(x.dataset.rej).update({ status: 'rejected' }); toast('It stays hidden.'); galBadge(); tubeGo(TUBE.stack.pop()); } catch { toast("Couldn't do that."); x.disabled = false; } });
}
async function tubeAvatars(list) {
  const uids = [...new Set(list.map(a => a.uid))].filter(u => TUBE.prof[u] === undefined);
  await Promise.all(uids.map(tubeProfile));
  document.querySelectorAll('#tubeBody img.av[data-ch]').forEach(im => { im.src = tubePfp(TUBE.prof[im.dataset.ch]); });
}

/* ---------- home: a grid of animations ---------- */
async function tubeList(view) {
  const body = $('#tubeBody'), tab = view.tab || 'all', mod = ME && ME.mod;
  body.innerHTML = `<nav class="chips">${[['all', '🌍 Everyone'], ME && ['mine', '⭐ Mine'], mod && ['wait', '⏳ Waiting for you']].filter(Boolean).map(([k, n]) => `<button class="chip${k === tab ? ' on' : ''}" data-tab="${k}">${n}</button>`).join('')}</nav>
    <div class="grid" id="tubeGrid"><p class="tnote">Loading…</p></div>`;
  body.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { TUBE.stack.pop(); tubeGo({ v: 'list', tab: b.dataset.tab }); });
  const grid = body.querySelector('#tubeGrid');
  if (!fdb) { grid.innerHTML = '<p class="tnote">The gallery needs the internet.</p>'; return; }
  try {
    let list;
    if (tab === 'all') list = await tubeLoad(true);
    else { const q = await (tab === 'mine' ? fdb.collection('anims').where('uid', '==', ME.uid) : fdb.collection('anims').where('status', '==', 'waiting')).get(); list = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => timeOf(y) - timeOf(x)); }
    const q = (TUBE.q || '').trim().toLowerCase();
    if (q) list = list.filter(a => (a.title + ' ' + a.name).toLowerCase().includes(q));
    if (!list.length) { grid.innerHTML = `<p class="tnote">${q ? 'Nothing found.' : tab === 'wait' ? 'Nothing waiting. 🎉' : tab === 'mine' ? "You haven't published anything yet. Tap 📤 Publish!" : 'Nothing here yet. Be the first: tap 📤 Publish!'}</p>`; return; }
    grid.innerHTML = list.map(a => tubeCard(a, { mod })).join('');
    tubeWire(grid, list); tubeAvatars(list);
    if (tab === 'mine') tubeVoteStats(list);
  } catch (e) { console.warn(e); grid.innerHTML = '<p class="tnote">The gallery couldn\'t load.</p>'; }
}

/* ---------- watch page ---------- */
async function tubeWatch(view) {
  const a = view.a, mine = ME && ME.uid === a.uid, mod = ME && ME.mod, body = $('#tubeBody');
  const p = await tubeProfile(a.uid);
  body.innerHTML = `<div class="watch"><div class="wmain">
      <div class="wplayer" id="wPl"><canvas id="wCv" width="${a.w}" height="${a.h}"></canvas><button class="wbig" id="wPlay" disabled>⏳</button><button class="wfs" id="wFs" title="Full screen">⛶</button></div>
      <h1 class="wt">${esc(a.title)}</h1>
      <div class="wrow"><img class="av" src="${tubePfp(p)}" data-ch="${a.uid}" alt=""><div class="wch" data-ch="${a.uid}"><b>${esc(a.name)}</b><small id="wSubs"></small></div>
        <span style="flex:1"></span>
        <button class="pill" id="wHeart" ${ME && a.status === 'approved' ? '' : 'disabled'}>${HB} <span id="wHn">${heartsOf(a)}</span></button>
        ${a.copyable || mine || mod ? '<button class="pill" id="wCopy" disabled>⧉ Copy into my studio</button>' : ''}
        <button class="pill" id="wMore" title="More">⋯</button></div>
      <div class="wdesc"><b>${ago(timeOf(a))} · ${a.frames} frames · ${a.fps} fps${a.audio ? ' · 🔊' : ''}</b>
        ${a.status !== 'approved' ? ` <span class="tagw">${a.status === 'waiting' ? '⏳ WAITING FOR APPROVAL' : 'NOT APPROVED'}</span>` : ''} <span id="wCredit">${creditLine(a)}</span>
        ${a.status === 'approved' && !ME ? '<br>Log in on nwaos.com to give heart balloons, vote and comment.' : ''}</div>
      <div id="wVote"></div>
      <section class="cm"><h3 id="cmN">Comments</h3><div id="cmNew"></div><div id="cmList"><p class="tnote">Loading…</p></div></section>
    </div><aside class="wnext"><h3>Up next</h3><div id="wNext"></div></aside></div>`;
  body.querySelectorAll('[data-ch]').forEach(x => x.onclick = () => tubeGo({ v: 'channel', uid: a.uid }));
  // player
  const cv = body.querySelector('#wCv'), g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
  let imgs = [], abuf = null, raf = 0, src = null;
  const pb = body.querySelector('#wPlay');
  const stopW = () => { if (fsEl()) try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {} cancelAnimationFrame(raf); raf = 0; if (src) { try { src.stop(); } catch {} src = null; } if (imgs.length) { pb.textContent = '▶'; pb.classList.remove('hide'); } };
  TUBE.stop = stopW;
  const holds = a.holds || null, ticks = holds ? holds.reduce((x, y) => x + y, 0) : a.frames;
  const frameAt = t => { if (!holds) return t; let s2 = 0; for (let i = 0; i < holds.length; i++) { s2 += holds[i]; if (t < s2) return i; } return holds.length - 1; };
  const play = () => {
    if (raf) return stopW();
    pb.classList.add('hide');
    const t0 = performance.now();
    if (abuf) { const c = AC(); src = c.createBufferSource(); src.buffer = abuf; src.loop = true; src.loopEnd = ticks / a.fps; src.connect(c.destination); src.start(); }
    const tick = () => { const t = Math.floor((performance.now() - t0) / (1000 / a.fps)) % ticks, im = imgs[frameAt(t)]; if (im) g.drawImage(im, 0, 0, cv.width, cv.height); raf = requestAnimationFrame(tick); };
    tick();
  };
  cv.onclick = () => { if (imgs.length) play(); };
  // full screen (the browser's own if it can, otherwise the player fills the window)
  const pl = body.querySelector('#wPl'), fsBtn = body.querySelector('#wFs');
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const setFs = on => { pl.classList.toggle('full', on); fsBtn.textContent = on ? '✕' : '⛶'; fsBtn.title = on ? 'Leave full screen' : 'Full screen'; };
  fsBtn.onclick = e => {
    e.stopPropagation();
    if (pl.classList.contains('full')) { setFs(false); if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    setFs(true); const req = pl.requestFullscreen || pl.webkitRequestFullscreen; if (req) try { const r = req.call(pl); if (r && r.catch) r.catch(() => {}); } catch {}
    if (imgs.length && !raf) play();
  };
  const fsChange = () => { if (!fsEl() && pl.classList.contains('full') && document.body.contains(pl)) setFs(false); };
  document.addEventListener('fullscreenchange', fsChange); document.addEventListener('webkitfullscreenchange', fsChange);
  // heart balloon
  const hb = body.querySelector('#wHeart');
  const paintH = () => { const on = ME && a.likes && a.likes[ME.uid]; hb.classList.toggle('on', !!on); body.querySelector('#wHn').textContent = heartsOf(a); }; paintH();
  hb.onclick = async () => { if (!ME) return; const on = a.likes && a.likes[ME.uid], key = 'likes.' + ME.uid;
    if (!on && ME.alt) { toast("🎭 Alt accounts can't give heart balloons."); return; }
    try { await fdb.collection('anims').doc(a.id).update({ [key]: on ? firebase.firestore.FieldValue.delete() : true }); a.likes = { ...(a.likes || {}) }; if (on) delete a.likes[ME.uid]; else a.likes[ME.uid] = true; paintH(); if (!on) toast('🎈 Heart balloon!'); }
    catch (e) { console.warn(e); toast("Couldn't do that."); } };
  const cp = body.querySelector('#wCopy'); if (cp) cp.onclick = () => { stopW(); tubeClose(); copyIntoStudio(a, imgs, abuf); };
  // ⋯ : the maker's and admins' buttons
  body.querySelector('#wMore').onclick = e => {
    const items = [];
    if (mod && a.status !== 'approved') items.push({ t: '✓ Approve', fn: () => { stopW(); creditSheet(a, true, () => { TUBE.all = null; tubeGo({ v: 'list', tab: 'wait' }, true); }); } });
    if (mod && a.status === 'approved') items.push({ t: '🙈 Hide it again', fn: async () => { try { await fdb.collection('anims').doc(a.id).update({ status: 'waiting' }); a.status = 'waiting'; TUBE.all = null; toast('Hidden again.'); galBadge(); } catch { toast("Couldn't do that."); } } });
    if (mod) items.push({ t: '🏷️ Who it came from', fn: () => { stopW(); creditSheet(a, false, () => { TUBE.stack.pop(); tubeGo({ v: 'watch', a }); }); } });
    if (mine) items.push({ t: a.copyable ? '🔒 Stop people copying it' : '⧉ Let people copy it', fn: async () => { try { await fdb.collection('anims').doc(a.id).update({ copyable: !a.copyable }); a.copyable = !a.copyable; toast(a.copyable ? 'People can copy it into their studio now.' : 'Nobody can copy it now.'); } catch { toast("Couldn't change that."); } } });
    if (mine || mod) items.push({ t: '🗑 Delete', fn: async () => {
      if (!confirm(`Delete "${a.title}" from the gallery?`)) return; stopW();
      try { const r = fdb.collection('anims').doc(a.id);
        for (const sub of ['chunks', 'votes', 'comments']) { try { const ch = await r.collection(sub).get(); for (const d of ch.docs) await d.ref.delete(); } catch {} }
        await r.delete(); toast('Deleted.'); TUBE.all = null; galBadge(); tubeGo({ v: 'list', tab: 'all' }, true); } catch (err) { console.warn(err); toast("Couldn't delete it."); } } });
    items.push({ t: '🔗 Copy the link', fn: () => { const u = location.origin + '/makeyourown/?watch=' + a.id; try { navigator.clipboard.writeText(u); toast('Link copied!'); } catch { prompt('The link:', u); } } });
    popMenu(e.currentTarget, items);
  };
  renderVote(body.querySelector('#wVote'), a, mine, mod);
  tubeComments(a, mod);
  // up next + channel numbers
  tubeLoad().then(all => {
    const next = all.filter(x => x.id !== a.id).sort((x, y) => (y.uid === a.uid) - (x.uid === a.uid) || timeOf(y) - timeOf(x)).slice(0, 12);
    const box = body.querySelector('#wNext'); if (!box) return;
    box.innerHTML = next.map(x => tubeCard(x)).join('') || '<p class="tnote">Nothing else yet.</p>'; tubeWire(box, next); tubeAvatars(next);
    const n = all.filter(x => x.uid === a.uid).length, s = body.querySelector('#wSubs'); if (s) s.textContent = `${n} animation${n === 1 ? '' : 's'}`;
  }).catch(() => {});
  // load the pictures and sound
  try {
    const q = await fdb.collection('anims').doc(a.id).collection('chunks').get();
    const docs = q.docs.sort((x, y) => x.id < y.id ? -1 : 1).map(d => d.data()); let au = '';
    const urls = []; docs.forEach(d => { if (d.f) urls.push(...d.f); if (d.a) au += d.a; });
    imgs = await Promise.all(urls.map(u => loadImg(u).catch(() => null)));
    if (imgs[0]) g.drawImage(imgs[0], 0, 0, cv.width, cv.height);
    if (au) { try { const bin = atob(au.split(',')[1]), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      abuf = await new Promise((res, rej) => { const pr = AC().decodeAudioData(arr.buffer, res, rej); if (pr && pr.then) pr.then(res, rej); }); } catch (err) { console.warn('sound', err); } }
    pb.disabled = false; pb.textContent = '▶'; pb.onclick = play;
    if (cp) cp.disabled = false;
  } catch (err) { console.warn(err); pb.textContent = '😕'; }
}

/* ---------- comments (show up straight away; you need an account) ---------- */
async function tubeComments(a, mod) {
  const ref = fdb.collection('anims').doc(a.id).collection('comments');
  const nb = $('#cmNew'), list = $('#cmList'); if (!nb) return;
  const canPost = ME && ME.status !== 'banned' && a.status === 'approved';
  nb.innerHTML = canPost ? `<div class="cmnew"><img class="av" src="${tubePfp(TUBE.prof[ME.uid])}" alt=""><textarea id="cmT" maxlength="300" rows="1" placeholder="Add a comment…"></textarea><button class="pill acc" id="cmGo">Comment</button></div>`
    : `<p class="tnote">${!ME ? 'Log in on nwaos.com to comment.' : a.status !== 'approved' ? 'People can comment once it\'s approved.' : "This account can't comment."}</p>`;
  if (ME && TUBE.prof[ME.uid] === undefined) tubeProfile(ME.uid).then(p => { const im = nb.querySelector('img.av'); if (im) im.src = tubePfp(p); });
  const load = async () => {
    try {
      const q = await ref.orderBy('time', 'desc').limit(200).get(), cs = q.docs.map(d => ({ id: d.id, ...d.data() }));
      $('#cmN').textContent = `${cs.length} comment${cs.length === 1 ? '' : 's'}`;
      await Promise.all([...new Set(cs.map(c => c.uid))].map(tubeProfile));
      list.innerHTML = cs.map(c => `<div class="cmi"><img class="av" src="${tubePfp(TUBE.prof[c.uid])}" data-ch="${c.uid}" alt=""><div class="cmb">
          <b data-ch="${c.uid}">${esc(c.name)}</b> <small>${ago(timeOf(c))}${c.uid === a.uid ? ' · 🎬 maker' : ''}</small><p>${esc(c.text)}</p></div>
          ${ME && (ME.uid === c.uid || mod) ? `<button class="cmx" data-del="${c.id}" title="Delete">🗑</button>` : ''}</div>`).join('') || '<p class="tnote">No comments yet. Say something nice!</p>';
      list.querySelectorAll('[data-ch]').forEach(x => x.onclick = () => tubeGo({ v: 'channel', uid: x.dataset.ch }));
      list.querySelectorAll('[data-del]').forEach(x => x.onclick = async () => { if (!confirm('Delete this comment?')) return; try { await ref.doc(x.dataset.del).delete(); load(); } catch { toast("Couldn't delete it."); } });
    } catch (e) { console.warn(e); list.innerHTML = '<p class="tnote">Comments couldn\'t load.</p>'; }
  };
  const go = nb.querySelector('#cmGo');
  if (go) {
    const ta = nb.querySelector('#cmT'); ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    go.onclick = async () => {
      const t = tubeClean(ta.value); if (t === null) return toast("Let's keep it friendly! (No bad words, phone numbers or links.)"); if (!t) return;
      go.disabled = true;
      try { await ref.add({ uid: ME.uid, name: ME.username, text: t, time: firebase.firestore.FieldValue.serverTimestamp() }); ta.value = ''; ta.style.height = ''; await load(); }
      catch (e) { console.warn(e); toast("Couldn't post that."); }
      go.disabled = false;
    };
  }
  load();
}

/* ---------- channel: someone's animations, Theories posts and badges ---------- */
async function tubeChannel(view) {
  const uid = view.uid, body = $('#tubeBody'), tab = view.tab || 'anims', mine = ME && ME.uid === uid;
  const p = await tubeProfile(uid);
  let all = []; try { all = (await tubeLoad()).filter(a => a.uid === uid); } catch {}
  const name = (p && p.username) || (all[0] && all[0].name) || 'Someone';
  const hearts = all.reduce((n, a) => n + heartsOf(a), 0);
  body.innerHTML = `<div class="chan"><div class="chead"><img class="cav" src="${tubePfp(p)}" alt=""><div><h1>${esc(name)}</h1>
      <small>${all.length} animation${all.length === 1 ? '' : 's'} · ${TUBE_HB} ${hearts} heart balloon${hearts === 1 ? '' : 's'}</small><br>
      <a class="pill" href="/?profile=${encodeURIComponent(uid)}">🏅 ${mine ? 'My' : 'Their'} page on nwaos.com</a></div></div>
    <nav class="chips">${[['anims', '🎬 Animations'], ['posts', '💬 Theories posts'], ['badges', '🏅 Badges']].map(([k, n]) => `<button class="chip${k === tab ? ' on' : ''}" data-ct="${k}">${n}</button>`).join('')}</nav>
    <div id="chBody"><p class="tnote">Loading…</p></div></div>`;
  body.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { TUBE.stack.pop(); tubeGo({ v: 'channel', uid, tab: b.dataset.ct }); });
  const box = body.querySelector('#chBody');
  if (tab === 'anims') {
    box.innerHTML = all.length ? `<div class="grid">${all.map(a => tubeCard(a, { noAv: true })).join('')}</div>` : `<p class="tnote">${mine ? "You haven't" : "They haven't"} published anything yet.</p>`;
    tubeWire(box, all);
  } else if (tab === 'posts') {
    try {
      const q = await fdb.collection('comments').where('uid', '==', uid).get();
      const posts = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => (y.time || 0) - (x.time || 0));
      box.innerHTML = posts.length ? posts.map(c => `<div class="post"><p>${esc(c.text || '')}</p><small>❤️ ${Object.keys(c.likes || {}).length} · 💬 ${(c.replies || []).length} · ${ago(+c.time || 0)}${c.starred ? " · ★ Creator's Pick" : ''}${c.fanart ? ' · 🎨 Fan art' : ''}</small></div>`).join('') + '<p class="tnote"><a href="/#theories">See all posts on the Theories board →</a></p>'
        : `<p class="tnote">No posts on the Theories board yet.</p>`;
    } catch (e) { console.warn(e); box.innerHTML = '<p class="tnote">Posts couldn\'t load.</p>'; }
  } else {
    const bs = (p && p.badges) || [];
    box.innerHTML = bs.length ? `<div class="bgrid">${bs.map(id => `<figure><img src="/images/badges/${esc(id)}.png" alt="" onerror="this.closest('figure').remove()"><figcaption>${esc(tubeBadgeName(id))}</figcaption></figure>`).join('')}</div>`
      : `<p class="tnote">No badges to show yet. (Badges show up here after ${mine ? 'you visit' : 'they visit'} nwaos.com.)</p>`;
  }
}

/* ---------- Vote Master + the votes leaderboard: the maker's studio counts their votes ---------- */
async function tubeVoteStats(list) {
  if (!ME || !fdb) return;
  let best = 0, total = 0;
  for (const a of list) {
    if (a.status !== 'approved' || !a.vote) continue;
    try { let n = 0; (await fdb.collection('anims').doc(a.id).collection('votes').get()).docs.forEach(d => (vPicks(d.data(), a.vote) || []).forEach(ps => { n += ps.length; })); best = Math.max(best, n); total += n; } catch {}
  }
  const p = await tubeProfile(ME.uid); if (!p) return;
  const s = p.stats || {};
  if ((s.voteBest || 0) === best && (s.voteTotal || 0) === total) return;
  try { await fdb.collection('profiles').doc(ME.uid).update({ 'stats.voteBest': best, 'stats.voteTotal': total }); p.stats = { ...s, voteBest: best, voteTotal: total }; if (best >= 10 && (s.voteBest || 0) < 10) toast('🗳️ 10 votes on one vote: you get the VOTE MASTER badge on nwaos.com!', 5000); }
  catch (e) { console.warn('vote stats', e); }
}
// count votes every time the studio knows who you are (once per visit)
let tubeStatsDone = false;
setInterval(() => { if (tubeStatsDone || !ME || !fdb) return; tubeStatsDone = true;
  fdb.collection('anims').where('uid', '==', ME.uid).get().then(q => tubeVoteStats(q.docs.map(d => ({ id: d.id, ...d.data() })))).catch(() => {}); }, 3000);

/* ---------- links: /makeyourown/?channel=<uid> and ?watch=<id> ---------- */
(function tubeLinks() {
  const qs = new URLSearchParams(location.search), ch = qs.get('channel'), w = qs.get('watch');
  if (!ch && !w) return;
  const go = async () => {
    if (!fdb || !P) return setTimeout(go, 300);
    if (typeof fcHomeClose === 'function') fcHomeClose();
    if (ch) tubeGo({ v: 'channel', uid: ch }, true);
    else { try { const d = await fdb.collection('anims').doc(w).get(); if (d.exists) tubeGo({ v: 'watch', a: { id: d.id, ...d.data() } }, true); else gallerySheet('all'); } catch { gallerySheet('all'); } }
  };
  go();
})();
