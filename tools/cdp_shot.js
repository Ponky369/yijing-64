// Minimal CDP driver (no deps): full-page screenshots + runtime error capture
// usage: node cdp_shot.js <config.json>
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const cfgPath = process.argv[2];
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const PORT = 9300 + Math.floor(Math.random() * 400);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=' + PORT, '--user-data-dir=' + userDir, 'about:blank'], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch('http://127.0.0.1:' + PORT + '/json/list'); const j = await r.json(); const p = j.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch (e) { }
    await sleep(200);
  }
  throw new Error('no ws');
}

(async () => {
  const wsUrl = await getWs();
  const ws = new WebSocket(wsUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pending = new Map(); const logs = [];
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 600));
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push('CONSOLE.' + m.params.type + ': ' + m.params.args.map(a => a.value || a.description).join(' ').slice(0, 400));
    else if (m.method === 'Log.entryAdded' && ['error'].includes(m.params.entry.level)) logs.push('LOG.' + m.params.entry.level + ': ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

  const out = [];
  for (const step of cfg.steps) {
    if (step.width) {
      await send('Emulation.setDeviceMetricsOverride', { width: step.width, height: step.height || 800, deviceScaleFactor: 1, mobile: !!step.mobile });
    }
    if (step.url) { await send('Page.navigate', { url: step.url }); await sleep(step.wait || 1200); }
    if (step.eval) {
      const r = await send('Runtime.evaluate', { expression: step.eval, awaitPromise: true, returnByValue: true });
      const v = r.result && r.result.result ? r.result.result.value : undefined;
      out.push('EVAL[' + (step.name || '') + ']: ' + (typeof v === 'string' ? v : JSON.stringify(r.result && (r.result.result || r.result.exceptionDetails))));
      await sleep(step.wait || 500);
    }
    if (step.shot) {
      const metrics = await send('Page.getLayoutMetrics');
      const cs = metrics.result.cssContentSize || metrics.result.contentSize;
      const w = step.width || Math.ceil(cs.width); const h = Math.min(step.maxH || 6000, Math.ceil(cs.height));
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      fs.writeFileSync(step.shot, Buffer.from(r.result.data, 'base64'));
      out.push('SHOT ' + path.basename(step.shot) + ' ' + w + 'x' + h);
    }
  }
  out.push('LOGS(' + logs.length + '):\n' + logs.slice(0, 30).join('\n'));
  console.log(out.join('\n'));
  ws.close(); proc.kill();
  setTimeout(() => { try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) { } process.exit(0); }, 300);
})().catch(e => { console.error('ERR', e); try { proc.kill(); } catch (_) { } process.exit(1); });
