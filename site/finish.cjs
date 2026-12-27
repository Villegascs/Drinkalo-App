const fs = require('node:fs');
const path = require('node:path');
const dir = process.argv[2] || 'dist';
const file = name => path.join(dir,name);
const js = fs.readdirSync(file('_expo/static/js/web'));
if (js.some(name => /^(onboarding|driver|cart|profile)-/.test(name))) throw Error('Unexpected mobile build');
const html = fs.readFileSync(file('index.html'),'utf8')
  .replace(/<link rel="manifest"[\s\S]*?<\/script>/, '<meta name="robots" content="noindex">');
fs.writeFileSync(file('portal.html'),html);
fs.copyFileSync(path.join(__dirname,'index.html'),file('index.html'));
fs.rmSync(file('manifest.json'),{force:true});
