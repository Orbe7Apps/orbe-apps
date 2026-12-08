// Rehace las capturas y el video de «Nuestras apps» (img/) desde las demos de Orbe Negocios y Orbe Finanzas.
//   NEGOCIOS=http://localhost:8796/ (raíz de orbe-negocios)   FINANZAS=http://localhost:8797/ (raíz de Orbe-Finanzas)
//   FECHA=2026-12-17T15:00:00 (opcional): fecha que ve Finanzas, para que el mes tenga datos.
// Necesita ffmpeg para el video. Deja todo en img/ (teléfono 600×1298, computadora 1400×875).
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const IMG = path.join(__dirname, '..', '..', 'img');
const NEG = process.env.NEGOCIOS || 'http://localhost:8796/', FIN = process.env.FINANZAS || 'http://localhost:8797/';
const FECHA = process.env.FECHA || '';
const tel = { viewport: { width: 375, height: 812 }, deviceScaleFactor: 1.6, isMobile: true, hasTouch: true };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'orbe-cap-'));
const webp = (png, nombre, tam = '600:1298') => execSync(`ffmpeg -v error -y -i "${png}" -vf scale=${tam} -quality 82 "${path.join(IMG, nombre)}"`);
(async () => {
  const b = await chromium.launch();
  // Orbe Negocios
  const n = await (await b.newContext(tel)).newPage();
  await n.goto(NEG + '?demo', { waitUntil: 'networkidle' }); await n.waitForTimeout(4000);
  for (const s of ['hoy', 'vender', 'inventario', 'reportes']) {
    await n.evaluate(s => location.hash = '#' + s, s); await n.waitForTimeout(2500);
    await n.screenshot({ path: path.join(tmp, s + '.png') }); webp(path.join(tmp, s + '.png'), 'negocios-' + s + '.webp');
  }
  const pc = await (await b.newContext({ viewport: { width: 1400, height: 875 } })).newPage();
  await pc.goto(NEG + '?demo', { waitUntil: 'networkidle' }); await pc.waitForTimeout(4000);
  await pc.screenshot({ path: path.join(tmp, 'pc.png') }); webp(path.join(tmp, 'pc.png'), 'negocios-pc.webp', '1400:875');
  // Orbe Finanzas (sin el aviso de cuadrar cuentas)
  const ctx = await b.newContext(tel);
  if (FECHA) await ctx.addInitScript(`(()=>{const off=new Date('${FECHA}').getTime()-Date.now();const R=Date;class D extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=D;})()`);
  const f = await ctx.newPage();
  await f.goto(FIN + '?demo', { waitUntil: 'networkidle' }); await f.waitForTimeout(4000);
  await f.evaluate(() => { const k = 'gastos-demo', s = JSON.parse(localStorage.getItem(k)); s.cqOff = true; localStorage.setItem(k, JSON.stringify(s)); });
  await f.reload({ waitUntil: 'networkidle' }); await f.waitForTimeout(4000);
  await f.screenshot({ path: path.join(tmp, 'cuentas.png') }); webp(path.join(tmp, 'cuentas.png'), 'finanzas-cuentas.webp');
  // Video: baja a Cuentas, a Tus gastos y vuelve (11,2 s a 30 cuadros)
  const pos = await f.evaluate(() => { const y = t => { const e = [...document.querySelectorAll('*')].find(e => !e.childElementCount && e.textContent.trim() === t); return e ? e.getBoundingClientRect().top + scrollY - 60 : 0; }; return { c: y('Cuentas'), g: y('Tus gastos'), max: document.scrollingElement.scrollHeight - innerHeight }; });
  const c = Math.min(pos.max, pos.c), g = Math.min(pos.max, pos.g);
  const K = [[0, 0], [1.4, 0], [2.6, c], [4.2, c], [5.4, g], [7.4, g], [8.8, c], [9.4, c], [10.4, 0], [11.2, 0]];
  const suave = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const yEn = t => { for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, ya] = K[i - 1], [z, yz] = K[i]; return ya + (yz - ya) * suave((t - a) / (z - a)); } return 0; };
  fs.mkdirSync(path.join(tmp, 'v'));
  for (let i = 0; i < 336; i++) { await f.evaluate(y => scrollTo(0, y), Math.round(yEn(i / 30))); await f.waitForTimeout(20); await f.screenshot({ path: path.join(tmp, 'v', String(i).padStart(4, '0') + '.png') }); }
  const fr = path.join(tmp, 'v', '%04d.png');
  execSync(`ffmpeg -v error -y -framerate 30 -i "${fr}" -vf "scale=600:1298,format=yuv420p" -c:v libx264 -crf 26 -preset slow -movflags +faststart -an "${path.join(IMG, 'finanzas-cuentas.mp4')}"`);
  execSync(`ffmpeg -v error -y -framerate 30 -i "${fr}" -vf "scale=600:1298,format=yuv420p" -c:v libvpx-vp9 -b:v 0 -crf 40 -row-mt 1 -an "${path.join(IMG, 'finanzas-cuentas.webm')}"`);
  await f.evaluate(() => scrollTo(0, 0));
  for (const [t, nombre] of [[3, 'historial'], [2, 'pagos']]) {
    await f.click(`[data-tab="${t}"]`); await f.waitForTimeout(2500);
    await f.screenshot({ path: path.join(tmp, nombre + '.png') }); webp(path.join(tmp, nombre + '.png'), 'finanzas-' + nombre + '.webp');
  }
  await b.close(); console.log('Listo: capturas y video en img/');
})();
