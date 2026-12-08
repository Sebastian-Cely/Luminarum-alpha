// Genera la demo estática para GitHub Pages en dist/.
// - Copia public/ (CSS, JS, favicon).
// - Precompila las plantillas EJS de src/views a funciones de navegador.
// - Empaqueta los módulos compartidos (anonimización, validación de casos, datos de prueba).
// - Agrega demo/demo.js, que reproduce las rutas del servidor en el navegador con datos ficticios.
const fs = require('node:fs');
const path = require('node:path');
const ejs = require('ejs');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist');
const viewsDir = path.join(root, 'src', 'views');

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), out, { recursive: true });
fs.mkdirSync(path.join(out, 'demo'), { recursive: true });

// ---------- Plantillas ----------
function listViews(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return listViews(full);
    return e.name.endsWith('.ejs') ? [full] : [];
  });
}
const templates = listViews(viewsDir).map((file) => {
  const name = path.relative(viewsDir, file).replace(/\\/g, '/').replace(/\.ejs$/, '');
  // ejs 7 ya no tiene modo "client": se toma el código generado y se envuelve en una función.
  const tpl = new ejs.Template(fs.readFileSync(file, 'utf8'), { filename: file, compileDebug: false });
  tpl.compile();
  return `  ${JSON.stringify(name)}: function (locals, escapeFn, include) {\n${tpl.source}\n  }`;
});
fs.writeFileSync(
  path.join(out, 'demo', 'templates.js'),
  `// Generado por scripts/build-pages.js a partir de src/views. No editar.\nwindow.LUM_TEMPLATES = {\n${templates.join(',\n')}\n};\n`
);

// ---------- Módulos compartidos con el servidor ----------
const modules = {
  anonymize: 'src/anonymize.js',
  cases: 'src/cases.js',
  'demo-data': 'scripts/demo-data.js',
};
const defs = Object.entries(modules).map(
  ([name, file]) =>
    `LUM.define(${JSON.stringify(name)}, function (module, exports, require) {\n${fs.readFileSync(path.join(root, file), 'utf8')}\n});`
);
fs.writeFileSync(
  path.join(out, 'demo', 'shared.js'),
  `// Generado por scripts/build-pages.js. No editar.
window.LUM = {
  factories: {}, cache: {},
  define(name, factory) { this.factories[name] = factory; },
  require(name) {
    if (!this.cache[name]) {
      const module = { exports: {} };
      // require('./anonymize') dentro de un módulo compartido → LUM.require('anonymize')
      this.factories[name](module, module.exports, (p) => this.require(p.split('/').pop().replace('.js', '')));
      this.cache[name] = module.exports;
    }
    return this.cache[name];
  },
};
${defs.join('\n')}
`
);

fs.copyFileSync(path.join(root, 'demo', 'demo.js'), path.join(out, 'demo', 'demo.js'));

// ---------- Página contenedora ----------
const headTpl = fs.readFileSync(path.join(viewsDir, 'partials', 'head.ejs'), 'utf8');
const fontsHref = headTpl.match(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/)[1];

fs.writeFileSync(
  path.join(out, 'index.html'),
  `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Luminarum · Acompañamiento Energético · Demo</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="Prototipo de demostración de Luminarum · Acompañamiento Energético. Datos ficticios.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${fontsHref}" rel="stylesheet">
  <link rel="stylesheet" href="css/styles.css">
  <link rel="icon" href="img/favicon-48.png" type="image/png">
  <script src="js/app.js" defer></script>
  <script src="demo/shared.js" defer></script>
  <script src="demo/templates.js" defer></script>
  <script src="demo/demo.js" defer></script>
</head>
<body>
  <noscript>Esta demo necesita JavaScript activado.</noscript>
</body>
</html>
`
);
fs.writeFileSync(path.join(out, '.nojekyll'), '');

console.log(`Demo estática generada en dist/ (${templates.length} plantillas)`);
