// Smoke test for the Claude Code bridge: text turn, image turn, follow-up, interrupt.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ClaudeSession } = require('../src/main/claude');

const img = path.join(os.tmpdir(), 'stajyer-test.png');
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=red:s=200x120', '-frames:v', '1', img]);
const b64 = fs.readFileSync(img).toString('base64');

const s = new ClaudeSession({ systemPrompt: 'You are terse. Answer in at most one short sentence.', promptMode: 'replace', model: 'haiku', persist: false });
s.on('session', (id) => console.log('[session]', id));
s.on('status', (st) => console.log('[status]', JSON.stringify(st)));
s.on('error', (e) => { console.error('[error]', e); process.exit(1); });

const turns = [
  () => s.send([{ type: 'text', text: 'What is 2+2?' }]),
  () => s.send([{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: b64 } },
                { type: 'text', text: 'What color is this image?' }]),
  () => s.send([{ type: 'text', text: 'Which color did the image have? One word.' }]),
  () => { s.send([{ type: 'text', text: 'Count slowly from 1 to 200, one number per line.' }]); setTimeout(() => s.interrupt(), 2500); },
];
let i = 0;
let out = '';
s.on('delta', (t) => { out += t; });
s.on('done', (r) => {
  console.log(`[done ${i}]`, JSON.stringify({ text: r.text.slice(0, 120), interrupted: !!r.interrupted, isError: r.isError, cost: r.costUsd }));
  out = '';
  if (i < turns.length) turns[i++]();
  else { s.kill(); console.log('OK'); setTimeout(() => process.exit(0), 300); }
});
turns[i++]();
