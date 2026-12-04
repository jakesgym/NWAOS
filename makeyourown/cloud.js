/* ============================================================
   ☁️ Saving to your NWAOS account, so your animations and settings
   follow you to any device where you log in.
   cloud/{uid}                         settings (onion, colors, brushes, screen)
   cloud/{uid}/projects/{pid}          the animation (without the pictures) + a cover
   cloud/{uid}/projects/{pid}/b/{key}  each picture/sound (split into parts if big)
   Pictures never change once saved (a changed drawing gets a new key),
   so only new ones are uploaded.
   ============================================================ */
'use strict';

const CLOUD = { t: 0, busy: false, again: false, settingsT: 0, lastSettings: '', ready: false };
const cloudOk = () => !!(ME && fdb && ME.status !== 'banned');
const cloudRef = () => fdb.collection('cloud').doc(ME.uid);
const cloudDoneKey = pid => `nwaos_cloud_${ME.uid}_${pid}`;
const cloudDone = pid => { try { return JSON.parse(localStorage.getItem(cloudDoneKey(pid)) || '{"k":[],"u":0}'); } catch { return { k: [], u: 0 }; } };
const cloudSaveDone = (pid, d) => { try { localStorage.setItem(cloudDoneKey(pid), JSON.stringify(d)); } catch {} };
const PART = 900000;   // characters per document (Firestore's limit is about 1 MB)
function abToB64(ab) { const u = new Uint8Array(ab); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function b64ToAb(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }

// a little after each save (and when you leave the page), copy the animation up
function cloudSoon(now) {
  if (!cloudOk() || !P) return;
  clearTimeout(CLOUD.t);
  CLOUD.t = setTimeout(() => cloudPush(P.id), now ? 0 : 12000);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && P) { clearTimeout(CLOUD.t); cloudPush(P.id); cloudSettingsPush(true); } });

async function cloudPush(pid) {
  if (!cloudOk()) return;
  if (CLOUD.busy) { CLOUD.again = true; return; }
  CLOUD.busy = true;
  try {
    const rec = await DB.get(pid); if (!rec) return;
    const done = cloudDone(pid); if (done.u === rec.updated) return;
    const keys = new Set(); walk(rec, o => { if (isRef(o)) { keys.add(o.__k); return o; } return undefined; });
    const pref = cloudRef().collection('projects').doc(pid), have = new Set(done.k);
    for (const k of keys) {
      if (have.has(k)) continue;
      const it = await DB.getBlob(k); if (!it) continue;
      const b64 = abToB64(it.ab), n = Math.ceil(b64.length / PART) || 1;
      for (let i = 1; i < n; i++) await pref.collection('b').doc(k + '~' + i).set({ d: b64.slice(i * PART, (i + 1) * PART) });
      await pref.collection('b').doc(k).set({ t: it.t || '', n, d: b64.slice(0, PART) });
      have.add(k); done.k = [...have]; cloudSaveDone(pid, done);
    }
    // a small cover picture for the home screen on other devices
    let cover = '';
    try { if (isRef(rec.cover)) { const it = await DB.getBlob(rec.cover.__k); if (it) cover = await cloudCover(new Blob([it.ab], { type: it.t })); } } catch {}
    const text = JSON.stringify(rec);
    if (text.length > PART) { const n = Math.ceil(text.length / PART); for (let i = 1; i < n; i++) await pref.collection('b').doc('~rec~' + i).set({ d: text.slice(i * PART, (i + 1) * PART) }); await pref.set({ rec: text.slice(0, PART), recParts: n, name: rec.name, updated: rec.updated, fps: rec.fps, cw: rec.cw, ch: rec.ch, frames: (rec.frames || []).length, holds: (rec.frames || []).reduce((a, f) => a + (f.hold || 1), 0), cover }); }
    else await pref.set({ rec: text, recParts: 1, name: rec.name, updated: rec.updated, fps: rec.fps, cw: rec.cw, ch: rec.ch, frames: (rec.frames || []).length, holds: (rec.frames || []).reduce((a, f) => a + (f.hold || 1), 0), cover });
    // pictures that aren't used anymore
    for (const k of [...have]) if (!keys.has(k)) { try { const d = await pref.collection('b').doc(k).get(); const n = d.exists ? d.data().n || 1 : 1; for (let i = 1; i < n; i++) await pref.collection('b').doc(k + '~' + i).delete(); await pref.collection('b').doc(k).delete(); } catch {} have.delete(k); }
    done.k = [...have]; done.u = rec.updated; cloudSaveDone(pid, done);
  } catch (e) { console.warn('cloud save', e); }
  finally { CLOUD.busy = false; if (CLOUD.again) { CLOUD.again = false; setTimeout(() => cloudPush(pid), 2000); } }
}
function cloudCover(blob) {
  return new Promise(res => { const u = URL.createObjectURL(blob), im = new Image();
    im.onload = () => { const k = Math.min(1, 320 / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .7)); };
    im.onerror = () => { URL.revokeObjectURL(u); res(''); }; im.src = u; });
}

// the list of animations saved in your account (for the home screen)
async function cloudList() {
  if (!cloudOk()) return [];
  try { const q = await cloudRef().collection('projects').get(); return q.docs.map(d => ({ id: d.id, ...d.data(), rec: undefined })); } catch (e) { console.warn('cloud list', e); return []; }
}
// bring one down onto this device
async function cloudPull(pid, prog) {
  const pref = cloudRef().collection('projects').doc(pid), meta = await pref.get(); if (!meta.exists) throw new Error('not in the cloud');
  const m = meta.data(); let text = m.rec;
  const q = await pref.collection('b').get(), docs = new Map(q.docs.map(d => [d.id, d.data()]));
  for (let i = 1; i < (m.recParts || 1); i++) text += (docs.get('~rec~' + i) || {}).d || '';
  const rec = JSON.parse(text), items = [], keys = [];
  for (const [id, d] of docs) {
    if (id.includes('~')) continue;
    let b64 = d.d || ''; for (let i = 1; i < (d.n || 1); i++) b64 += (docs.get(id + '~' + i) || {}).d || '';
    items.push({ id, ab: b64ToAb(b64), t: d.t || '' }); keys.push(id);
    if (prog) prog(items.length);
  }
  if (items.length) await DB.putBlobs(items);
  await DB.put(rec);
  cloudSaveDone(pid, { k: keys, u: rec.updated });
  return rec;
}
async function cloudDelete(pid) {
  if (!cloudOk()) return;
  try { const pref = cloudRef().collection('projects').doc(pid), q = await pref.collection('b').get(); for (const d of q.docs) await d.ref.delete(); await pref.delete(); } catch (e) { console.warn('cloud delete', e); }
  try { localStorage.removeItem(cloudDoneKey(pid)); } catch {}
}

/* ---------- settings: onion, colors, brushes, screen look ---------- */
const CLOUD_SKIP = new Set(['fcPos', 'fcRowsH', 'tool', 'fcBotHid']);   // (the tour goes to your account too, so you only see it once)   // things that belong to this screen only
function cloudSettingsText() {
  const o = {}; for (const k in st) if (!CLOUD_SKIP.has(k)) o[k] = st[k];
  return JSON.stringify({ st: o, sw: typeof fcSwg !== 'undefined' ? fcSwg : null });
}
async function cloudSettingsPush(now) {
  if (!cloudOk() || !CLOUD.ready) return;
  const t = cloudSettingsText(); if (t === CLOUD.lastSettings) return;
  CLOUD.lastSettings = t;
  try { await cloudRef().set({ settings: t, updated: Date.now() }); localStorage.setItem('nwaos_cloud_set_' + ME.uid, String(Date.now())); } catch (e) { console.warn('cloud settings', e); }
}
async function cloudSettingsPull() {
  try {
    const d = await cloudRef().get(), mine = +(localStorage.getItem('nwaos_cloud_set_' + ME.uid) || 0);
    if (d.exists && d.data().settings && (d.data().updated || 0) > mine) {
      const S = JSON.parse(d.data().settings);
      if (S.st) { Object.assign(st, S.st); saveSt(); }
      if (S.sw && S.sw.groups && typeof fcSwg !== 'undefined') { fcSwg = S.sw; fcSwSave(); }
      try { localStorage.setItem('nwaos_cloud_set_' + ME.uid, String(d.data().updated)); } catch {}
      if (typeof fcTheme === 'function') fcTheme();
      updateUI(); toast('☁️ Your settings came from your account.');
    }
  } catch (e) { console.warn('cloud settings', e); }
  CLOUD.ready = true; cloudSettingsPush();
}
setInterval(() => { if (CLOUD.ready) cloudSettingsPush(); }, 15000);

// when you log in: get your settings, and copy up anything this device has that your account doesn't
let cloudWho = null;
setInterval(async () => {
  if (!cloudOk() || cloudWho === ME.uid) return;
  cloudWho = ME.uid; CLOUD.ready = false;
  await cloudSettingsPull();
  try {
    const remote = new Map((await cloudList()).map(m => [m.id, m]));
    for (const p of await DB.all()) { const r = remote.get(p.id); if (!r || (r.updated || 0) < p.updated) await cloudPush(p.id); }
    if (typeof fcHomeOpen === 'function' && document.body.classList.contains('fcHomeOn')) fcHomeOpen();
  } catch (e) { console.warn('cloud first sync', e); }
}, 2500);
