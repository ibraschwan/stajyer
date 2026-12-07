// Finds a speech-to-text setup that's already on this Mac, so nothing has to be
// downloaded. Two backends:
//   - mlx:        a Python env with `mlx_whisper` + an MLX Whisper model (fastest on Apple Silicon)
//   - whispercpp: `whisper-cli` + a ggml/gguf Whisper model

const { execFile } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { resolveBinary, childEnv } = require('./claude');

const HOME = os.homedir();

function run(cmd, args, timeout = 8000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { env: childEnv(), timeout, maxBuffer: 4 << 20 }, (err, stdout) => resolve(err ? '' : stdout));
  });
}

const spotlight = async (query) =>
  (await run('/usr/bin/mdfind', [query])).split('\n').map((l) => l.trim()).filter(Boolean);

const exists = (p) => {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
};

const realSize = (p) => {
  try {
    return fs.statSync(p).size;
  } catch {
    return 0;
  }
};

function hfCaches() {
  const dirs = [process.env.HF_HUB_CACHE, process.env.HF_HOME && path.join(process.env.HF_HOME, 'hub'), path.join(HOME, '.cache/huggingface/hub')];
  return [...new Set(dirs.filter(Boolean))].filter(exists);
}

// Latest snapshot dir of an HF cache repo dir ("models--org--name").
function latestSnapshot(repoDir) {
  const snaps = path.join(repoDir, 'snapshots');
  if (!exists(snaps)) return null;
  const list = fs
    .readdirSync(snaps)
    .map((d) => path.join(snaps, d))
    .filter((d) => fs.statSync(d).isDirectory())
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return list[0] || null;
}

// Rank Whisper variants: turbo is the sweet spot for live use.
function rankModel(name) {
  const n = name.toLowerCase();
  if (/large-v3-turbo|turbo/.test(n)) return 100;
  if (/distil.*large/.test(n)) return 90;
  if (/large-v3/.test(n)) return 80;
  if (/large/.test(n)) return 70;
  if (/medium/.test(n)) return 60;
  if (/small/.test(n)) return 50;
  if (/base/.test(n)) return 40;
  if (/tiny/.test(n)) return 30;
  return 10;
}

function labelFor(p) {
  const m = p.match(/models--([^/]+)--([^/]+)/);
  if (m) return `${m[1]}/${m[2]}`;
  return path.basename(p);
}

// ------------------------------------------------------------------ MLX

function isMlxModelDir(dir) {
  return exists(path.join(dir, 'config.json')) && (exists(path.join(dir, 'weights.npz')) || exists(path.join(dir, 'weights.safetensors')));
}

async function findMlxModels() {
  const found = new Map();
  const add = (dir) => {
    if (dir && isMlxModelDir(dir) && /whisper/i.test(dir)) found.set(fs.realpathSync(dir), dir);
  };
  const repoDirs = [];
  for (const cache of hfCaches()) {
    for (const d of fs.readdirSync(cache)) if (/^models--.*whisper/i.test(d)) repoDirs.push(path.join(cache, d));
  }
  // HF caches in other places (project-local caches etc.)
  for (const p of await spotlight('kMDItemFSName == "models--*whisper*"c && kMDItemContentType == "public.folder"')) repoDirs.push(p);
  for (const r of repoDirs) add(latestSnapshot(r));
  // Plain converted model folders (e.g. ".../whisper-small/{config.json,weights.npz}")
  for (const f of [...(await spotlight('kMDItemFSName == "weights.npz"')), ...(await spotlight('kMDItemFSName == "weights.safetensors"'))]) {
    if (/whisper/i.test(f) && !/\/snapshots\//.test(f)) add(path.dirname(f));
  }
  return [...found.values()]
    .map((dir) => ({ path: dir, label: labelFor(dir), rank: rankModel(dir) }))
    .sort((a, b) => b.rank - a.rank);
}

async function findMlxPythons(extra = []) {
  const candidates = new Set(extra.filter(Boolean));
  for (const p of await spotlight('kMDItemFSName == "mlx_whisper" && kMDItemContentType == "public.folder"')) {
    const m = p.match(/^(.*)\/lib\/python[\d.]+\/site-packages\/mlx_whisper$/);
    if (m) candidates.add(path.join(m[1], 'bin', 'python'));
  }
  for (const p of [
    path.join(HOME, '.local/share/uv/tools/mlx-whisper/bin/python'),
    path.join(HOME, '.local/pipx/venvs/mlx-whisper/bin/python'),
    resolveBinary('python3'),
  ]) {
    if (p) candidates.add(p);
  }
  const ok = [];
  for (const py of candidates) {
    if (!exists(py)) continue;
    const out = await run(py, ['-c', 'import mlx_whisper, numpy; print("ok")'], 20000);
    if (out.trim() === 'ok') ok.push(py);
  }
  return ok;
}

// ------------------------------------------------------------------ whisper.cpp

async function findGgmlModels() {
  const found = new Map();
  const add = (f) => {
    if (!f || !exists(f) || realSize(f) < 20e6) return;
    found.set(fs.realpathSync(f), f);
  };
  for (const cache of hfCaches()) {
    for (const d of fs.readdirSync(cache)) {
      if (!/whisper/i.test(d)) continue;
      const snap = latestSnapshot(path.join(cache, d));
      if (!snap) continue;
      for (const f of fs.readdirSync(snap)) if (/\.(bin|gguf)$/i.test(f) && /whisper|ggml/i.test(f + d)) add(path.join(snap, f));
    }
  }
  for (const dir of [path.join(HOME, '.stajyer/models'), path.join(HOME, 'Library/Application Support/com.pais.handy/models')]) {
    if (exists(dir)) for (const f of fs.readdirSync(dir)) if (/\.(bin|gguf)$/i.test(f)) add(path.join(dir, f));
  }
  for (const f of await spotlight('kMDItemFSName == "ggml-*.bin"c')) add(f);
  for (const f of await spotlight('kMDItemFSName == "*whisper*.gguf"c')) add(f);
  return [...found.values()]
    .map((f) => ({ path: f, label: path.basename(f), rank: rankModel(f) }))
    .sort((a, b) => b.rank - a.rank);
}

// ------------------------------------------------------------------ entry

/**
 * @returns {Promise<{ backend: 'mlx'|'whispercpp'|null, python?: string, binary?: string, model?: string,
 *   label?: string, candidates: { mlxModels, ggmlModels, pythons, whisperCli } }>}
 */
async function discover(settings = {}) {
  const cache = settings.sttCache || {};
  const [mlxModels, pythons, ggmlModels] = await Promise.all([
    findMlxModels(),
    findMlxPythons([settings.sttPython, cache.python]),
    findGgmlModels(),
  ]);
  // Remembered model first in its list if it still exists and wasn't rediscovered.
  if (cache.model && exists(cache.model)) {
    const list = cache.backend === 'whispercpp' ? ggmlModels : mlxModels;
    if (!list.some((m) => m.path === cache.model)) list.push({ path: cache.model, label: labelFor(cache.model), rank: rankModel(cache.model) });
    list.sort((a, b) => b.rank - a.rank);
  }
  const whisperCli = resolveBinary('whisper-cli', settings.whisperPath) || resolveBinary('whisper-cpp');
  const candidates = { mlxModels, ggmlModels, pythons, whisperCli };

  const want = settings.sttBackend || 'auto';
  const pick = (list, override) => (override && exists(override) ? { path: override, label: labelFor(override) } : list[0]);

  if ((want === 'auto' || want === 'mlx') && process.arch === 'arm64') {
    const py = settings.sttPython && exists(settings.sttPython) ? settings.sttPython : pythons[0];
    const model = pick(mlxModels, settings.sttBackend === 'mlx' ? settings.sttModel : null);
    if (py && model) return { backend: 'mlx', python: py, model: model.path, label: `MLX · ${model.label}`, candidates };
  }
  if (want === 'auto' || want === 'whispercpp') {
    const model = pick(ggmlModels, settings.sttBackend === 'whispercpp' ? settings.sttModel : null);
    if (whisperCli && model) return { backend: 'whispercpp', binary: whisperCli, model: model.path, label: `whisper.cpp · ${model.label}`, candidates };
  }
  return { backend: null, candidates };
}

module.exports = { discover };
