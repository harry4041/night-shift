// Gives every game file a new ?v= in its address so browsers and proxies cannot serve old copies.
// Run before every push that changes the game: node tools/bump.mjs [version]
import fs from 'fs';
const v = process.argv[2] || String(Date.now()).slice(-8);
const swap = s => s.replace(/(\.(?:js|css))(\?v=[\w.-]+)?(['"])/g, `$1?v=${v}$3`);
fs.writeFileSync('index.html', swap(fs.readFileSync('index.html', 'utf8')).replace(/(src="js\/main\.js)(\?v=[\w.-]+)?"/, `$1?v=${v}"`).replace(/(href="css\/style\.css)(\?v=[\w.-]+)?"/, `$1?v=${v}"`));
for (const f of fs.readdirSync('js')) {
  const p = 'js/' + f, s = fs.readFileSync(p, 'utf8');
  fs.writeFileSync(p, s.replace(/(from '\.\/[\w-]+\.js)(\?v=[\w.-]+)?'/g, `$1?v=${v}'`));
}
console.log('version', v);
