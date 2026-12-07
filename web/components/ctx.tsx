'use client';

import { createContext, useContext } from 'react';
import type { AppId } from '@/lib/brain';

// Mirrors the real app's agents (src/main/agents/registry.js).
export const AGENTS = [
  { id: 'claude', name: 'Claude Code', models: ['Haiku', 'Sonnet', 'Opus'], installed: true, via: 'stream-json' },
  { id: 'codex', name: 'Codex', models: ['gpt-6-luna', 'default'], installed: true, via: 'codex exec' },
  { id: 'antigravity', name: 'Antigravity', models: ['default'], installed: true, via: 'ACP' },
  { id: 'opencode', name: 'OpenCode', models: ['default'], installed: false, via: 'ACP' },
  { id: 'acp', name: 'ACP', models: ['default'], installed: false, via: 'ACP' },
] as const;
export type AgentId = (typeof AGENTS)[number]['id'];

// Mirrors the real app's settings (src/main/store.js), plus the demo's permission switches.
export type Prefs = {
  agent: AgentId;
  model: Record<string, string>;
  effort: number;
  cwd: string;
  allowTools: boolean;
  autoScreen: boolean;
  includeTranscript: boolean;
  pointing: boolean;
  tracking: boolean;
  sttLang: number;
  sysAudio: boolean;
  glossary: string;
  profile: number;
  promptMode: number;
  prompts: Record<number, string>;
  keys: { look: string; toggle: string };
  ptt: string;
  hideKey: string;
  tapMode: number;
  perms: { screen: boolean; mic: boolean; ax: boolean; input: boolean };
};

export const DEFAULT_PREFS: Prefs = {
  agent: 'claude',
  model: { claude: 'Haiku', codex: 'gpt-6-luna', antigravity: 'default', opencode: 'default', acp: 'default' },
  effort: 0,
  cwd: '~/',
  allowTools: false,
  autoScreen: true,
  includeTranscript: true,
  pointing: true,
  tracking: true,
  sttLang: 0,
  sysAudio: true,
  glossary: '',
  profile: 0,
  promptMode: 0,
  prompts: {},
  keys: { look: '⌘ ⏎', toggle: '⌥ Space' },
  ptt: 'right-option',
  hideKey: 'control',
  tapMode: 0,
  perms: { screen: true, mic: true, ax: true, input: false },
};

export type LogEntry = { k: number; time: string; text: string };

export type Demo = {
  prefs: Prefs;
  setPrefs: (patch: Partial<Prefs>) => void;
  log: LogEntry[];
  open: (a: AppId) => void;
  ask: (q: string) => void;
  openIsland: () => void;
  hidden: boolean;
  setHidden: (v: boolean) => void;
  settingsPage: string;
  setSettingsPage: (p: string) => void;
  playTour: () => void;
  reset: () => void;
};

export const DemoCtx = createContext<Demo | null>(null);
export const useDemo = () => {
  const d = useContext(DemoCtx);
  if (!d) throw new Error('DemoCtx missing');
  return d;
};

export const agentOf = (p: Prefs) => AGENTS.find((a) => a.id === p.agent) ?? AGENTS[0];

// While a shortcut recorder listens, global demo shortcuts stay quiet.
export const recording = { on: false };
