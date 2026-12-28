const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');
const parsePdf = typeof pdf === 'function' ? pdf : pdf.default || pdf;

const sheetsDir = path.join(__dirname, '..', '.sheets');
const outDir = path.join(__dirname, '..', 'tmp', 'sheets-text');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

async function extract(file) {
  const filePath = path.join(sheetsDir, file);
  const data = fs.readFileSync(filePath);
  try {
    const res = await parsePdf(data);
    fs.writeFileSync(path.join(outDir, file + '.txt'), res.text, 'utf8');
    console.log('OK', file);
  } catch (e) {
    console.error('ERR', file, e.message);
  }
}

(async () => {
  const files = fs.readdirSync(sheetsDir).filter(f => f.toLowerCase().endsWith('.pdf'));
  for (const f of files) {
    await extract(f);
  }
  console.log('Done. Extracted', files.length, 'files to', outDir);
})();
