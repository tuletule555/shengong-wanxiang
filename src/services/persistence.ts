/**
 * 持久化层：IndexedDB 为主存，内存缓存供同步读取，localStorage 作为兜底镜像。
 * 启动时必须先 await initPersistence()，再创建 Pinia store。
 */
const DB_NAME = 'sgwx_db';
const STORE = 'kv';
/** 需要纳入持久化与备份的全部键。 */
export const PERSISTED_KEYS = [
  'sgwx_v2_settings',
  'sgwx_v2_saves',
  'sgwx_v2_presets',
  'sgwx_dynasty_history_v1',
  'sgwx_collection_v1'
] as const;

const cache = new Map<string, string>();
let db: IDBDatabase | null = null;
let ready = false;

function hasLocal(): boolean {
  try {
    return typeof localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readAll(d: IDBDatabase): Promise<Map<string, string>> {
  return new Promise((resolve) => {
    const out = new Map<string, string>();
    try {
      const tx = d.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cur = req.result;
        if (cur) {
          if (typeof cur.value === 'string') out.set(String(cur.key), cur.value);
          cur.continue();
        } else resolve(out);
      };
      req.onerror = () => resolve(out);
    } catch {
      resolve(out);
    }
  });
}

function idbPut(key: string, value: string | null): void {
  if (!db) return;
  try {
    const tx = db.transaction(STORE, 'readwrite');
    if (value === null) tx.objectStore(STORE).delete(key);
    else tx.objectStore(STORE).put(value, key);
  } catch {
    // IndexedDB 写入失败时仍有内存与 localStorage 镜像
  }
}

/** 启动：读取 IndexedDB，必要时从旧版 localStorage 迁移，并申请持久化存储。 */
export async function initPersistence(): Promise<void> {
  if (ready) return;
  db = await openDb();
  const fromDb = db ? await readAll(db) : new Map<string, string>();
  for (const key of PERSISTED_KEYS) {
    let value = fromDb.get(key) ?? null;
    let local: string | null = null;
    if (hasLocal()) {
      try {
        local = localStorage.getItem(key);
      } catch {
        local = null;
      }
    }
    if (value === null && local !== null) {
      value = local; // 旧版本数据迁入 IndexedDB
      idbPut(key, value);
    }
    if (value !== null) cache.set(key, value);
  }
  ready = true;
  try {
    void navigator.storage?.persist?.();
  } catch {
    // 浏览器不支持则忽略
  }
}

export function persistGet(key: string): string | null {
  if (cache.has(key)) return cache.get(key) ?? null;
  if (!ready && hasLocal()) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return null;
}

/** 写入：内存 + IndexedDB + localStorage 镜像（配额不足时忽略镜像）。返回是否至少写入一处持久介质。 */
export function persistSet(key: string, value: string): boolean {
  cache.set(key, value);
  let ok = false;
  if (db) {
    idbPut(key, value);
    ok = true;
  }
  if (hasLocal()) {
    try {
      localStorage.setItem(key, value);
      ok = true;
    } catch {
      // 大存档超过 localStorage 配额时，以 IndexedDB 为准
    }
  }
  return ok;
}

export function persistRemove(key: string): void {
  cache.delete(key);
  idbPut(key, null);
  if (hasLocal()) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
}

/** 等待已提交的 IndexedDB 事务落盘（导入后刷新页面前使用）。 */
export function flushPersistence(): Promise<void> {
  return new Promise((resolve) => {
    if (!db) return resolve();
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}
