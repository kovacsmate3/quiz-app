const fs = require('fs');
const path = require('path');

const qPath = path.join(__dirname, '..', 'app', 'data', 'questions.ts');
const sheetsTextDir = path.join(__dirname, '..', 'tmp', 'sheets-text');

const qRaw = fs.readFileSync(qPath, 'utf8');

// Robust parser: for each `id:` occurrence, search a forward window for week/topic/question fields
const idRegex = /id:\s*"([^"]+)"/g;
const matches = [];
let mm;
const WINDOW = 1200; // chars to look ahead from id position
while ((mm = idRegex.exec(qRaw)) !== null) {
  const id = mm[1];
  const idx = mm.index;
  const slice = qRaw.slice(idx, idx + WINDOW);
  const weekMatch = /week:\s*"([^"]+)"/.exec(slice);
  const topicMatch = /topic:\s*\{[\s\S]*?en:\s*"([^"]+)"/.exec(slice);
  const questionMatch = /question:\s*\{[\s\S]*?en:\s*"([^"]+)"/.exec(slice);
  if (weekMatch && topicMatch && questionMatch) {
    matches.push({ id, week: weekMatch[1], topic_en: topicMatch[1], question_en: questionMatch[1] });
  }
}

const sheetFiles = fs.readdirSync(sheetsTextDir).filter(f => f.endsWith('.txt'));
const sheetsText = sheetFiles.map(f => ({ name: f, text: fs.readFileSync(path.join(sheetsTextDir, f), 'utf8') }));

function findHits(text, keywords) {
  const lower = text.toLowerCase();
  return keywords.filter(k => lower.includes(k.toLowerCase()));
}

const report = [];

for (const q of matches) {
  // derive keywords: topic words and main nouns from question
  const kw = [];
  kw.push(...q.topic_en.split(/[^A-Za-z0-9]+/).filter(s => s.length>3));
  kw.push(...q.question_en.split(/[^A-Za-z0-9]+/).filter(s => s.length>4));
  // unique
  const uniq = [...new Set(kw)].slice(0, 12);

  const hits = sheetsText.map(s => {
    const found = findHits(s.text, uniq);
    return { sheet: s.name, hitsCount: found.length, hits: found.slice(0,6) };
  }).filter(r => r.hitsCount>0);

  report.push({ id: q.id, week: q.week, topic: q.topic_en, question: q.question_en, keywords: uniq, matchedSheets: hits });
}

// Output summary: questions with no matches
const noMatches = report.filter(r => r.matchedSheets.length===0);
console.log(`Total questions parsed: ${report.length}`);
console.log(`Questions with no matching keywords in any slide text: ${noMatches.length}`);
if (noMatches.length>0) console.log(noMatches.map(n=>n.id).join(', '));

// Write detailed JSON
fs.writeFileSync(path.join(__dirname, '..', 'tmp', 'questions-verify-report.json'), JSON.stringify(report, null, 2));
console.log('Detailed report written to tmp/questions-verify-report.json');
