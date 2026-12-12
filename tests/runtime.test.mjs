import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve('dist');
const chromeBin = process.env.CHROME_BIN || 'google-chrome';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml'
};

function visibleReveals(dom) {
  return (dom.match(/<[^>]*\bdata-reveal\b[^>]*>/g) || [])
    .filter(tag => /\bclass="[^"]*\bis-visible\b/.test(tag));
}

async function serveDist(t) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    try {
      const file = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, '.' + pathname);
      if (file !== root && !file.startsWith(root + path.sep)) {
        res.writeHead(403);
        res.end();
        return;
      }
      let body = await readFile(file);
      if (pathname === '/' && url.searchParams.has('no-module')) {
        const html = body.toString('utf8').replace(/<script type="module"[^>]*>\s*<\/script>/g, '');
        assert.doesNotMatch(html, /<script type="module"/, 'test fixture still loads the module');
        body = Buffer.from(html);
      }
      res.writeHead(200, { 'Content-Type': mimeTypes[path.extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}/`;
}

async function chromeProfile(t) {
  const profile = await mkdtemp(path.join(tmpdir(), 'astro-runtime-chrome-'));
  t.after(() => rm(profile, { recursive: true, force: true }));
  return profile;
}

async function dumpDomCli(t, url) {
  const profile = await chromeProfile(t);
  const child = spawn(chromeBin, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--dump-dom', '--virtual-time-budget=4000', `--user-data-dir=${profile}`, url
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  const code = await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', resolve);
  });
  assert.equal(code, 0, `google-chrome exited with ${code}: ${stderr.slice(-1000)}`);
  return stdout;
}

async function dumpDomCdp(t, url) {
  const profile = await chromeProfile(t);
  const chrome = spawn(chromeBin, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  t.after(() => chrome.kill('SIGKILL'));
  let stderr = '';
  chrome.stderr.setEncoding('utf8');
  chrome.stderr.on('data', chunk => { stderr += chunk; });

  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile) && chrome.exitCode === null; i++) await sleep(50);
  assert.ok(existsSync(portFile), `Chrome did not start: ${stderr.slice(-1000)}`);
  const port = (await readFile(portFile, 'utf8')).split('\n')[0];
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const target = targets.find(entry => entry.type === 'page');
  assert.ok(target, 'Chrome exposed no page target');

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  t.after(() => socket.close());
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  let sequence = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };

  await send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) {
    if (await evaluate('document.readyState') === 'complete') break;
    await sleep(50);
  }
  await evaluate('document.fonts.ready.then(() => true)');
  await evaluate("document.documentElement.style.scrollBehavior = 'auto'");
  const height = await evaluate('document.documentElement.scrollHeight');
  for (let y = 0; y < height; y += 450) {
    await evaluate(`window.scrollTo({ top: ${y}, behavior: 'instant' })`);
    await sleep(60);
  }
  await sleep(250);
  return evaluate('document.documentElement.outerHTML');
}

test('built DOM is interactive after JS: body.is-ready and visible reveals', async t => {
  const url = await serveDist(t);
  const cliDom = await dumpDomCli(t, url);
  assert.match(cliDom, /<body\b[^>]*\bclass="[^"]*\bis-ready\b[^"]*"/, 'body.is-ready missing from --dump-dom output');

  const dom = await dumpDomCdp(t, url);
  assert.match(dom, /<body\b[^>]*\bclass="[^"]*\bis-ready\b[^"]*"/, 'body.is-ready missing after JS');
  const visible = visibleReveals(dom);
  assert.ok(visible.length > 0, `expected visible [data-reveal] elements after JS, got ${visible.length}`);
});

test('inline fallback reveals content when the bundled module cannot run', async t => {
  const url = await serveDist(t);
  const dom = await dumpDomCdp(t, url + '?no-module=1');
  const visible = visibleReveals(dom);
  assert.ok(visible.length > 0, `expected fallback to reveal [data-reveal] elements, got ${visible.length}`);
});
