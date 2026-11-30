// Kokoaa Kalasopan yhdeksi HTML-tiedostoksi: node build.js
// Tuottaa ../index.html (tavallinen) ja ../testi/index.html (testiversio, jossa valikossa on testityökalut).
const fs = require('fs'), path = require('path');
const js = ['base', 'art', 'sounds', 'audio', 'data', 'soppa'].map(f => fs.readFileSync(path.join(__dirname, 'src', f + '.js'), 'utf8')).join('\n');
if (js.includes('</script')) throw new Error('script close in js');
const tpl = fs.readFileSync(path.join(__dirname, 'src', 'index.tpl.html'), 'utf8');
function make(out, { test, title, head }) {
  const html = tpl.replace('/*__JS__*/', () => js.replace('/*__TEST__*/false', test ? 'true' : 'false')).split('/*__TITLE__*/').join(title).replace('/*__HEAD__*/', head || '');
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); console.log(out, (fs.statSync(out).size / 1024).toFixed(1) + ' kB');
}
const root = process.argv[2] || path.join(__dirname, '..');
make(path.join(root, 'index.html'), { test: false, title: 'Kalasoppa' });
make(path.join(root, 'testi', 'index.html'), { test: true, title: 'Kalasoppa testi' });
