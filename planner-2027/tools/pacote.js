// Monta a pasta que vai para o site: node tools/pacote.js <destino>. Gera arquivos.js (lista + sha-256) e o V do sw.js.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto'), from = path.join(__dirname, '..'), to = process.argv[2]; if (!to) throw Error('falta a pasta de destino');
const only = ['index.html', 'app.css', 'fflate.js', 'store.js', 'conta.js', 'stickers-arte.js', 'stickers.js', 'app.js', 'guia.js', 'privacidade.html', 'caneta.html', 'termos.html', 'entrar.html', 'planner.json', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
const all = [...only, ...['fonts', 'stickers', 'pages'].flatMap(d => fs.readdirSync(path.join(from, d), { recursive: true }).map(f => d + '/' + f).filter(f => fs.statSync(path.join(from, f)).isFile()))];
const sha = b => createHash('sha256').update(b).digest('hex'), list = [];
for (const f of all) { const b = fs.readFileSync(path.join(from, f)), t = path.join(to, f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.writeFileSync(t, b); list.push([f === 'index.html' ? './' : f, sha(b)]); }
const js = `const ARQUIVOS = ${JSON.stringify(list)};\n`, sw = fs.readFileSync(path.join(from, 'sw.js'), 'utf8'); fs.writeFileSync(path.join(to, 'arquivos.js'), js); fs.writeFileSync(path.join(to, 'sw.js'), sw.replace("'planner-2027-0'", `'planner-2027-${sha(js + sw).slice(0, 12)}'`));
console.log(list.length, 'arquivos');
