import type { ApiProfile } from '@/types/game';
import { PERSISTED_KEYS, flushPersistence, persistGet, persistSet } from '@/services/persistence';

const APP_ID = 'shengong-wanxiang';
const SETTINGS_KEY = 'sgwx_v2_settings';
const PBKDF2_ITERATIONS = 250_000;
export const MIN_PASSPHRASE = 6;

export type BackupKind = 'full' | 'api';

interface PlainEnvelope {
  app: string;
  kind: BackupKind;
  v: 1;
  enc: false;
  exportedAt: string;
  data: unknown;
}
interface CipherEnvelope {
  app: string;
  kind: BackupKind;
  v: 1;
  enc: true;
  exportedAt: string;
  kdf: 'PBKDF2-SHA256';
  iter: number;
  salt: string;
  iv: string;
  ct: string;
}
type Envelope = PlainEnvelope | CipherEnvelope;

interface FullData {
  keys: Record<string, string>;
}
interface ApiData {
  activeApiId: string;
  apiProfiles: ApiProfile[];
}

function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function deriveKey(pass: string, salt: Uint8Array, iter: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encrypt(kind: BackupKind, data: unknown, pass: string): Promise<CipherEnvelope> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(pass, salt, PBKDF2_ITERATIONS);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)));
  return {
    app: APP_ID, kind, v: 1, enc: true, exportedAt: new Date().toISOString(),
    kdf: 'PBKDF2-SHA256', iter: PBKDF2_ITERATIONS, salt: toB64(salt), iv: toB64(iv), ct: toB64(ct)
  };
}

function checkPass(pass: string | undefined): asserts pass is string {
  if (!pass || pass.length < MIN_PASSPHRASE) throw new Error(`密码至少 ${MIN_PASSPHRASE} 位`);
}

function readSettings(): Record<string, unknown> | null {
  const raw = persistGet(SETTINGS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** 导出全部数据。给了密码则整体加密（含 API Key）；未给密码则抹去 API Key 后明文导出。 */
export async function exportFullBackup(pass?: string): Promise<string> {
  const keys: Record<string, string> = {};
  for (const k of PERSISTED_KEYS) {
    const v = persistGet(k);
    if (v !== null) keys[k] = v;
  }
  if (!pass) {
    const st = readSettings();
    if (st && Array.isArray(st.apiProfiles)) {
      st.apiProfiles = (st.apiProfiles as ApiProfile[]).map((p) => ({ ...p, apiKey: '' }));
      keys[SETTINGS_KEY] = JSON.stringify(st);
    }
    const env: PlainEnvelope = { app: APP_ID, kind: 'full', v: 1, enc: false, exportedAt: new Date().toISOString(), data: { keys } satisfies FullData };
    return JSON.stringify(env, null, 2);
  }
  checkPass(pass);
  return JSON.stringify(await encrypt('full', { keys } satisfies FullData, pass));
}

/** 仅导出 API 配置，必须设置密码加密。 */
export async function exportApiBackup(settings: { activeApiId: string; apiProfiles: ApiProfile[] }, pass: string): Promise<string> {
  checkPass(pass);
  const data: ApiData = { activeApiId: settings.activeApiId, apiProfiles: settings.apiProfiles };
  return JSON.stringify(await encrypt('api', data, pass));
}

function parseEnvelope(text: string): Envelope {
  let env: Envelope;
  try {
    env = JSON.parse(text) as Envelope;
  } catch {
    throw new Error('文件不是有效的备份');
  }
  if (!env || env.app !== APP_ID || (env.kind !== 'full' && env.kind !== 'api') || env.v !== 1) {
    throw new Error('不是《深宫万象》的备份文件');
  }
  return env;
}

export function inspectBackup(text: string): { kind: BackupKind; encrypted: boolean } {
  const env = parseEnvelope(text);
  return { kind: env.kind, encrypted: env.enc };
}

async function open(env: Envelope, pass?: string): Promise<unknown> {
  if (!env.enc) return env.data;
  if (!pass) throw new Error('该备份已加密，请输入密码');
  try {
    const key = await deriveKey(pass, fromB64(env.salt), env.iter);
    const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(env.iv) as BufferSource }, key, fromB64(env.ct) as BufferSource);
    return JSON.parse(new TextDecoder().decode(buf));
  } catch {
    throw new Error('密码错误或文件已损坏');
  }
}

/** 解析 API 备份，返回其中的配置（不落盘，由调用方合并）。 */
export async function readApiBackup(text: string, pass?: string): Promise<ApiData> {
  const env = parseEnvelope(text);
  if (env.kind !== 'api') throw new Error('这不是 API 配置备份');
  const data = (await open(env, pass)) as ApiData;
  if (!data || !Array.isArray(data.apiProfiles)) throw new Error('API 备份内容无效');
  const profiles = data.apiProfiles.filter((p) => p && typeof p.id === 'string' && typeof p.baseUrl === 'string');
  return { activeApiId: String(data.activeApiId || profiles[0]?.id || ''), apiProfiles: profiles };
}

/** 导入全部数据：写入 IndexedDB 后需由调用方刷新页面。明文备份里被抹去的 API Key 会沿用本机已有的。 */
export async function importFullBackup(text: string, pass?: string): Promise<number> {
  const env = parseEnvelope(text);
  if (env.kind !== 'full') throw new Error('这不是完整数据备份');
  const data = (await open(env, pass)) as FullData;
  if (!data || typeof data.keys !== 'object' || !data.keys) throw new Error('备份内容无效');
  const allowed = new Set<string>(PERSISTED_KEYS);
  const entries = Object.entries(data.keys).filter(([k, v]) => allowed.has(k) && typeof v === 'string');
  for (const [, v] of entries) JSON.parse(v as string); // 任一键损坏则整体放弃，避免半成品覆盖
  const current = readSettings();
  for (const [k, v] of entries) {
    let value = v as string;
    if (k === SETTINGS_KEY && current && Array.isArray(current.apiProfiles)) {
      const st = JSON.parse(value) as { apiProfiles?: ApiProfile[] };
      if (Array.isArray(st.apiProfiles)) {
        const old = new Map((current.apiProfiles as ApiProfile[]).map((p) => [p.id, p.apiKey]));
        st.apiProfiles = st.apiProfiles.map((p) => (p.apiKey ? p : { ...p, apiKey: old.get(p.id) ?? '' }));
        value = JSON.stringify(st);
      }
    }
    persistSet(k, value);
  }
  await flushPersistence();
  return entries.length;
}
