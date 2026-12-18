// Steam arayuzunde calisir. Yalnizca EKRANDA gorunen sureyi degistirir; Steam'e hicbir sey gondermez.
(async () => {
  const V = '1.0.0';
  if (window.__steamSaat?.v === V) return 'zaten yuklu';
  window.__steamSaat?.kaldir?.();
  if (!window.appStore?.allApps?.length || !window.appDetailsStore || !window.g_PopupManager) return 'hazir degil';

  const KEY = 'steam-saat-ayarlari';
  let ayar = {};
  try { ayar = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const temizlik = [];
  const adm = o => o && o[Object.getOwnPropertySymbols(o).find(s => s.description === 'mobx administration')];
  const kutu = (o, k) => adm(o)?.values_?.get(k);

  // a.m: secilen dakika, a.r: secildigi andaki gercek dakika. Oynadikca ustune eklenir.
  const goster = (id, gercek) => {
    const a = ayar[id];
    return a ? a.m + Math.max(0, (gercek || 0) - a.r) : gercek;
  };

  // --- Kutuphane listesi ---
  const bagli = new Map();
  function listeyeBagla(id) {
    const o = appStore.GetAppOverviewByAppID(Number(id));
    const b = kutu(o, 'minutes_playtime_forever');
    if (!b || bagli.get(b)) return b;
    bagli.set(b, true);
    b.dehancer = v => goster(id, v);
    b.setNewValue_(b.value_);
    return b;
  }
  const gercekDakika = id => {
    const b = kutu(appStore.GetAppOverviewByAppID(Number(id)), 'minutes_playtime_forever');
    return b ? b.value_ || 0 : 0;
  };
  const hepsi = () => Object.keys(ayar).forEach(listeyeBagla);
  const zaman = setInterval(hepsi, 3000);
  temizlik.push(() => { clearInterval(zaman); for (const b of bagli.keys()) { b.dehancer = undefined; b.setNewValue_(b.value_); } });

  // --- Oyun sayfasi ---
  function duzelt(d) {
    if (!d || !d.unAppID) return d;
    if (d.__saatGercek === undefined) {
      if (!ayar[d.unAppID]) return d;
      d.__saatGercek = d.nPlaytimeForever;
    }
    d.nPlaytimeForever = goster(d.unAppID, d.__saatGercek);
    return d;
  }
  const islenen = new Set();
  function detayaBagla(veri) {
    const b = kutu(veri, 'details');
    if (!b || islenen.has(b)) return veri;
    islenen.add(b);
    const f = c => { duzelt(c.newValue); return c; };
    (b.interceptors_ ||= []).push(f);
    temizlik.push(() => { b.interceptors_ = b.interceptors_.filter(x => x !== f); });
    return veri;
  }
  function detayYenile(id) {
    const veri = appDetailsStore.m_mapAppData.get(Number(id));
    if (!veri?.details) return;
    const d = Object.assign({}, veri.details);
    veri.details = d;
    veri.listeners.forEach(l => l(d));
  }
  const eskiGet = appDetailsStore.GetAppData;
  appDetailsStore.GetAppData = function (id) { return detayaBagla(eskiGet.call(this, id)); };
  temizlik.push(() => { delete appDetailsStore.GetAppData; });
  for (const v of appDetailsStore.m_mapAppData.values()) detayaBagla(v);

  function kaydet(id, dakika) {
    if (dakika === null) delete ayar[id];
    else ayar[id] = { m: dakika, r: gercekDakika(id) };
    localStorage.setItem(KEY, JSON.stringify(ayar));
    const b = listeyeBagla(id);
    if (b) b.setNewValue_(b.value_);
    detayYenile(id);
  }

  // --- Pencere ---
  function pencere(app) {
    const p = [...g_PopupManager.GetPopups()].find(p => /^SP /.test(p.m_strName) && p.m_popup && !p.m_popup.closed);
    if (!p) return;
    const doc = p.m_popup.document;
    doc.getElementById('steam-saat')?.remove();
    const el = (tag, css, text) => { const e = doc.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
    const su = goster(app.appid, gercekDakika(app.appid)) || 0;
    const fon = el('div', 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;font-family:"Motiva Sans",Arial,sans-serif;-webkit-app-region:no-drag');
    fon.id = 'steam-saat';
    const kart = el('form', 'width:380px;padding:24px;background:#23262e;border-top:2px solid #1a9fff;color:#dcdedf;box-shadow:0 8px 40px #000');
    const alan = (ad, deger, max) => {
      const l = el('label', 'flex:1;font-size:13px;color:#a8acb3', ad);
      const i = el('input', 'display:block;box-sizing:border-box;width:100%;margin-top:6px;padding:10px;font-size:18px;color:#fff;background:#15171c;border:1px solid #3d4450;border-radius:3px');
      i.type = 'number'; i.min = 0; i.max = max; i.step = 1; i.value = deger;
      l.append(i); return [l, i];
    };
    const [ls, saat] = alan('Saat', Math.floor(su / 60), 1000000);
    const [ld, dk] = alan('Dakika', su % 60, 59);
    const satir = el('div', 'display:flex;gap:12px;margin:18px 0 12px'); satir.append(ls, ld);
    const g = gercekDakika(app.appid);
    const bilgi = el('div', 'font-size:12px;color:#8b929a;margin-bottom:18px', `Gerçek süre: ${Math.floor(g / 60)} saat ${g % 60} dakika. Değişiklik yalnızca bu bilgisayarda görünür.`);
    const dugme = (ad, renk) => { const b = el('button', `padding:9px 16px;border:0;border-radius:2px;color:#fff;cursor:pointer;font-size:14px;background:${renk}`, ad); b.type = 'button'; return b; };
    const tamam = dugme('Kaydet', '#1a9fff'); tamam.type = 'submit';
    const geri = dugme('Gerçek süreye dön', '#3d4450'); const iptal = dugme('İptal', '#3d4450');
    geri.style.marginRight = 'auto';
    const alt = el('div', 'display:flex;gap:8px'); alt.append(geri, iptal, tamam);
    kart.append(el('div', 'font-size:20px;font-weight:700;color:#fff', 'Saati değiştir'), el('div', 'margin-top:4px;font-size:14px', app.display_name), satir, bilgi, alt);
    const kapat = () => fon.remove();
    kart.onsubmit = e => { e.preventDefault(); kaydet(app.appid, (Math.floor(+saat.value) || 0) * 60 + (Math.floor(+dk.value) || 0)); kapat(); };
    geri.onclick = () => { kaydet(app.appid, null); kapat(); };
    iptal.onclick = kapat;
    fon.onmousedown = e => { if (e.target === fon) kapat(); };
    fon.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') kapat(); };
    fon.append(kart); doc.body.append(fon); saat.focus(); saat.select();
  }

  // --- Sag tik menusu ---
  let jsxrt;
  const urls = [...new Set(performance.getEntriesByType('resource').map(r => r.name).filter(n => /steamloopback\.host\/(chunk|library)[^/]*\.js/.test(n)))];
  ara: for (const u of urls) {
    let m; try { m = await import(u); } catch { continue; }
    for (const f of Object.values(m)) {
      if (typeof f !== 'function' || !/^\(\)=>\(\w+\|\|.{0,60}exports/.test(Function.prototype.toString.call(f))) continue;
      try { const r = f(); if (typeof r?.jsx === 'function' && typeof r?.jsxs === 'function') { jsxrt = r; break ara; } } catch {}
    }
  }
  if (!jsxrt) { temizlik.forEach(f => f()); return 'HATA: jsx bulunamadi'; }
  const { jsx, jsxs } = jsxrt;
  const ogeBul = e => {
    if (Array.isArray(e)) { for (const x of e) { const r = ogeBul(x); if (r) return r; } return null; }
    if (!e?.props) return null;
    return e.props.onSelected && typeof e.type !== 'string' ? e.type : ogeBul(e.props.children);
  };
  function yamala(proto) {
    const eski = proto.BuildManageSubmenu;
    proto.BuildManageSubmenu = function (apps, ...a) {
      const r = eski.call(this, apps, ...a);
      try {
        const Oge = ogeBul(r);
        if (!Oge || apps.length !== 1) return r;
        return jsxs(jsxrt.Fragment, { children: [jsx(Oge, { onSelected: () => pencere(apps[0]), children: 'Saati değiştir' }), r] });
      } catch (e) { console.error('[steam-saat]', e); return r; }
    };
    temizlik.push(() => { proto.BuildManageSubmenu = eski; });
  }
  // Menu sinifi disari acik degil: ilk cizildigi anda yakalanir, sonra kanca geri alinir.
  const birak = () => { jsxrt.jsx = jsx; jsxrt.jsxs = jsxs; };
  const kanca = f => function (tip, ...a) {
    if (typeof tip === 'function' && tip.prototype?.BuildManageSubmenu) { birak(); yamala(tip.prototype); window.__steamSaat.menu = true; }
    return f.call(this, tip, ...a);
  };
  jsxrt.jsx = kanca(jsx); jsxrt.jsxs = kanca(jsxs);
  temizlik.push(birak);

  window.__steamSaat = { v: V, menu: false, kaydet, pencere, kaldir() { temizlik.reverse().forEach(f => f()); delete window.__steamSaat; } };
  hepsi(); Object.keys(ayar).forEach(detayYenile);
  return 'yuklendi';
})()
