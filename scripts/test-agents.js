// Smoke test for non-Claude agents: detection, models, a turn + follow-up, past sessions.
const R = require('../src/main/agents/registry');
const only = process.argv[2];
const settings = { agentModels: {} };
const turn = (s, text) => new Promise((resolve) => {
  const t0 = Date.now();
  s.removeAllListeners('done'); s.removeAllListeners('error');
  s.once('done', (r) => resolve(`${((Date.now() - t0) / 1000).toFixed(1)}s ${r.isError ? 'ERR ' + r.errorText : JSON.stringify(r.text.slice(0, 80))}`));
  s.once('error', (e) => resolve('ERROR ' + e));
  s.send([{ type: 'text', text }]);
});
(async () => {
  const agents = R.listAgents(settings);
  console.log(agents.map((a) => `${a.id}:${a.available ? 'ok' : '-'}`).join(' '));
  for (const a of agents.filter((x) => x.available && x.kind !== 'claude' && (!only || x.id === only))) {
    const models = await R.listModels(a, settings);
    const sess = await R.listAgentSessions(a, '', []).catch((e) => ({ error: e.message }));
    console.log(`\n== ${a.name}  models: ${models.map((m) => m.id).join(', ') || '(learned on first session)'}  past sessions: ${sess.error || sess.sessions.length}`);
    const s = R.createSession(a, { cwd: '/tmp', model: a.id === 'codex' ? 'gpt-6-luna' : null, systemPrompt: 'Answer in Turkish, one short sentence.' });
    s.on('session', (id) => console.log('  session', id));
    s.on('models', (m) => console.log('  models from session:', m.list.slice(0, 4).map((x) => x.id).join(', ')));
    console.log('  turn 1:', await turn(s, 'My favourite colour is green. Say hi.'));
    console.log('  turn 2:', await turn(s, 'What is my favourite colour?'));
    s.kill();
  }
  process.exit(0);
})();
