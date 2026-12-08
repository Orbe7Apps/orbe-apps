// Capturas de la portada (formal, sin teléfono desde el 8 dic 2026) y del sello «Demo gratis», en teléfono y computadora.
const { BASE, chromium, ruta } = require('./comun');
(async () => {
  const b = await chromium.launch();
  for (const [w, h, n] of [[1280, 800, 'computadora'], [390, 844, 'telefono']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5 });
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.querySelectorAll('.rev').forEach(e => e.classList.add('visto', 'in', 'ver')));
    await p.waitForTimeout(1000); await p.screenshot({ path: ruta(`portada-${n}.png`) });
    await p.addStyleTag({ content: '.precio-sello > svg{animation:none!important}' });
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('.precio-sello').scrollIntoView({ block: 'center' }); });
    await p.waitForTimeout(1000); await p.locator('.precio-sello').screenshot({ path: ruta(`sello-${n}.png`) });
    await p.close();
  }
  console.log('Capturas listas'); await b.close();
})();
