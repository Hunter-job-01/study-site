// Reads the TS data files, strips types, and writes site/data.json
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'src', 'data');
const ids = ['internet', 'costing', 'creative', 'marketing', 'english'];
const out = [];
for (const id of ids) {
    let code = fs.readFileSync(path.join(dir, id + '.ts'), 'utf8');
    code = code.replace(/^import .*$/gm, '');
    code = code.replace(/export const (\w+): Subject =/, 'module.exports =');
    const module_ = { exports: null };
    const fn = new Function('module', 'exports', code + '\n');
    fn(module_, {});
    out.push(module_.exports);
}
fs.writeFileSync(path.join(__dirname, '..', 'data.json'), JSON.stringify(out));
console.log('subjects:', out.map((s) => `${s.id}:${s.sections.length}sec/${s.mcq.length}mcq/${s.essays.length}essay/${s.terms.length}terms`).join(' '));
