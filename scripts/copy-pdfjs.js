const fs = require('fs');
const path = require('path');

const build = path.join(__dirname, '..', 'node_modules', 'pdfjs-dist', 'build');
const esc = (t) => t.replace(/<\/script/gi, '<\\/script');

const lib = esc(fs.readFileSync(path.join(build, 'pdf.min.js'), 'utf8'));
const worker = esc(fs.readFileSync(path.join(build, 'pdf.worker.min.js'), 'utf8'));

fs.writeFileSync(
  path.join(__dirname, '..', 'src', 'pdfjsSource.js'),
  'module.exports = ' + JSON.stringify({ lib, worker }) + ';\n'
);
console.log('pdf.js bundled into src/pdfjsSource.js');