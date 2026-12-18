// Steam acikken mod.js'yi arayuze yukler; Steam yeniden baslarsa tekrar yukler.
import fs from 'node:fs'; import net from 'node:net';
const dir = import.meta.dirname, kod = fs.readFileSync(dir + '/mod.js', 'utf8');
const log = m => fs.appendFileSync(dir + '/log.txt', `${new Date().toLocaleString('tr-TR')} ${m}\n`);
const bekle = ms => new Promise(r => setTimeout(r, ms));
const kilit = net.createServer();
await new Promise(r => { kilit.once('error', () => process.exit(0)); kilit.listen('\\\\.\\pipe\\steam-saat', r); });
fs.writeFileSync(dir + '/log.txt', '');
let son = '';
async function tur() {
  const liste = await (await fetch('http://127.0.0.1:8080/json', { signal: AbortSignal.timeout(4000) })).json();
  const t = liste.find(t => t.title === 'SharedJSContext' && t.url.startsWith('https://steamloopback.host/'));
  if (!t) return;
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('baglanamadi')); });
  let no = 0; const b = new Map(); let acik = true;
  ws.onclose = () => { acik = false; b.forEach(f => f(null)); };
  ws.onmessage = m => { const r = JSON.parse(m.data); b.get(r.id)?.(r.result); b.delete(r.id); };
  const calistir = expression => new Promise(ok => {
    if (!acik) return ok(null);
    const id = ++no; b.set(id, ok); setTimeout(() => { if (b.delete(id)) ok(null); }, 20000);
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
  });
  while (acik) {
    if ((await calistir('!!window.__steamSaat'))?.result?.value === false) {
      const r = await calistir(kod), s = r?.exceptionDetails ? 'HATA ' + r.exceptionDetails.exception?.description : r?.result?.value;
      if (s !== son) log(son = s);
      if (String(s).startsWith('HATA')) await bekle(60000);
    }
    await bekle(5000);
  }
  son = '';
}
for (;;) { try { await tur(); } catch {} await bekle(5000); }
