// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { exportApiBackup, exportFullBackup, importFullBackup, inspectBackup, readApiBackup } from '@/services/backup';
import { persistGet, persistSet } from '@/services/persistence';

const profile = { id: 'a1', name: 'x', provider: 'openai', protocol: 'openai' as const, baseUrl: 'https://u', apiKey: 'sk-SECRET', model: 'm' };

describe('backup', () => {
  beforeEach(() => {
    persistSet('sgwx_v2_settings', JSON.stringify({ theme: 'x', activeApiId: 'a1', apiProfiles: [profile] }));
    persistSet('sgwx_v2_saves', JSON.stringify({ auto: null, slot1: { label: 'L' }, slot2: null, slot3: null }));
  });
  it('encrypted full backup hides key and round-trips', async () => {
    const t = await exportFullBackup('secret123');
    expect(t).not.toContain('sk-SECRET');
    expect(inspectBackup(t)).toEqual({ kind: 'full', encrypted: true });
    persistSet('sgwx_v2_saves', '{}');
    await expect(importFullBackup(t, 'wrong-pass')).rejects.toThrow();
    await importFullBackup(t, 'secret123');
    expect(JSON.parse(persistGet('sgwx_v2_saves')!).slot1.label).toBe('L');
  });
  it('plain full backup strips api keys and import keeps local ones', async () => {
    const t = await exportFullBackup();
    expect(t).not.toContain('sk-SECRET');
    await importFullBackup(t);
    expect(JSON.parse(persistGet('sgwx_v2_settings')!).apiProfiles[0].apiKey).toBe('sk-SECRET');
  });
  it('api backup requires pass, encrypted, round-trips', async () => {
    await expect(exportApiBackup({ activeApiId: 'a1', apiProfiles: [profile] }, '123')).rejects.toThrow();
    const t = await exportApiBackup({ activeApiId: 'a1', apiProfiles: [profile] }, 'secret123');
    expect(t).not.toContain('sk-SECRET');
    const d = await readApiBackup(t, 'secret123');
    expect(d.apiProfiles[0].apiKey).toBe('sk-SECRET');
    await expect(readApiBackup(t, 'nope-nope')).rejects.toThrow();
  });
});
