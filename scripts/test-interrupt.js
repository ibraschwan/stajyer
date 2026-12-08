// Stop button path: a long answer is interrupted mid-stream, then the same session still answers
// (including a next answer that outlives the interrupt's fallback timer).
const { ClaudeSession } = require('../src/main/claude');

const s = new ClaudeSession({ systemPrompt: 'You are a helpful assistant.', promptMode: 'replace', model: 'haiku', persist: false });
let chars = 0;
let phase = 'long';
const fail = (m) => { console.error('FAIL', m); s.kill(); process.exit(1); };
s.on('error', (e) => fail(e));
s.on('delta', (t) => {
  chars += t.length;
  if (phase === 'long' && chars > 200 && !s.interrupting) {
    console.log(`[interrupting after ${chars} chars]`);
    s.interrupt();
  }
});
s.on('done', (r) => {
  if (phase === 'long') {
    console.log('[long]', JSON.stringify({ interrupted: !!r.interrupted, isError: r.isError, len: r.text.length }));
    if (!r.interrupted) fail('long answer was not interrupted');
    phase = 'after';
    chars = 0;
    // Long enough to still be running when the interrupt's 2.5 s fallback timer fires:
    // that timer once killed the *next* turn and lost its answer.
    s.send([{ type: 'text', text: 'Write a 150-word paragraph about the sea, then end with the single word: ready' }]);
  } else {
    console.log('[after]', JSON.stringify({ isError: r.isError, text: r.text.slice(0, 60) }));
    if (r.isError || !/ready/i.test(r.text)) fail('session did not answer after the interrupt');
    console.log('OK');
    s.kill();
    setTimeout(() => process.exit(0), 300);
  }
});
setTimeout(() => fail('timeout'), 90000);
s.send([{ type: 'text', text: 'Write a 600-word story about a lighthouse keeper. No preamble.' }]);
