import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchApiModels, normalizeBaseUrl, resolveProtocol, testApiConnection } from '@/engine/ai';
import type { ApiProfile } from '@/types/game';

function makeProfile(overrides: Partial<ApiProfile> = {}): ApiProfile {
  return {
    id: 'api_test',
    name: '第三方中转',
    provider: 'custom',
    protocol: 'auto',
    baseUrl: 'https://relay.example.com/v1',
    apiKey: 'sk-test-1234567890',
    model: 'gpt-4o',
    ...overrides
  };
}

describe('API 连通测试与模型列表拉取', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizeBaseUrl 会清理尾部斜杠和常见接口后缀', () => {
    expect(normalizeBaseUrl('https://relay.example.com/v1/')).toBe('https://relay.example.com/v1');
    expect(normalizeBaseUrl('https://relay.example.com/v1/chat/completions')).toBe('https://relay.example.com/v1');
    expect(normalizeBaseUrl('https://api.anthropic.com/v1/messages')).toBe('https://api.anthropic.com/v1');
    expect(normalizeBaseUrl('https://relay.example.com/v1/models')).toBe('https://relay.example.com/v1');
  });

  it('resolveProtocol 在 auto 模式下可识别官方地址', () => {
    expect(resolveProtocol(makeProfile({ baseUrl: 'https://api.anthropic.com/v1' }))).toBe('anthropic');
    expect(resolveProtocol(makeProfile({ baseUrl: 'https://generativelanguage.googleapis.com/v1beta' }))).toBe('gemini');
    expect(resolveProtocol(makeProfile({ baseUrl: 'https://relay.example.com/v1' }))).toBe('openai');
  });

  it('fetchApiModels 支持 OpenAI 兼容中转接口并去重排序', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({
        data: [{ id: 'gpt-4o' }, { id: 'claude-3-7-sonnet' }, { id: 'gpt-4o' }]
      }), { status: 200 })
    );

    const res = await fetchApiModels(makeProfile());
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://relay.example.com/v1/models',
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer sk-test-1234567890' }
      })
    );
    expect(res.ok).toBe(true);
    expect(res.models).toEqual(['claude-3-7-sonnet', 'gpt-4o']);
  });

  it('fetchApiModels 支持 Gemini 协议并过滤 generateContent 模型', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({
        models: [
          { name: 'models/gemini-2.5-pro', supportedGenerationMethods: ['generateContent'] },
          { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] }
        ]
      }), { status: 200 })
    );

    const res = await fetchApiModels(makeProfile({
      provider: 'gemini',
      protocol: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta'
    }));
    expect(res.ok).toBe(true);
    expect(res.models).toEqual(['gemini-2.5-pro']);
  });

  it('testApiConnection 对 OpenAI 兼容接口返回耗时与成功状态', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({
        choices: [{ message: { content: 'OK' } }]
      }), { status: 200 })
    );

    const res = await testApiConnection(makeProfile());
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://relay.example.com/v1/chat/completions',
      expect.objectContaining({ method: 'POST' })
    );
    expect(res.ok).toBe(true);
    expect(res.reply).toBe('OK');
    expect(res.latencyMs).toBeGreaterThanOrEqual(1);
  });

  it('testApiConnection 遇到 401 时返回清晰错误原因', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'Invalid API key' } }), { status: 401 })
    );

    const res = await testApiConnection(makeProfile());
    expect(res.ok).toBe(false);
    expect(res.message).toContain('HTTP 401');
    expect(res.message).toContain('Invalid API key');
  });

  it('缺少地址或密钥时直接拦截不发请求', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const badUrl = await fetchApiModels(makeProfile({ baseUrl: '' }));
    const badKey = await testApiConnection(makeProfile({ apiKey: '' }));
    expect(badUrl.ok).toBe(false);
    expect(badKey.ok).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
