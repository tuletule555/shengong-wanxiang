import { IMPERIAL_PLACES } from './imperialVisits';
import { COURT_ACTIONS, COURT_EVENTS, MACRO_TEMPLATES } from '@/data/court';
import { ORIGINS, PC_PERSONALITIES, TRAITS } from '@/data/creation';
import { MASKS } from '@/data/items';
import type { ApiProfile, GameState } from '@/types/game';
import { generationDigest } from './courtPlan';
import { banquetThemes, petitions } from '@/data/palaceLife';
import { temperaments } from './worldIdentity';

export function normalizeBaseUrl(raw: string): string {
  return raw
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(chat\/completions|messages|models)$/i, '');
}

export function resolveProtocol(profile: ApiProfile): 'openai' | 'anthropic' | 'gemini' {
  if (profile.protocol && profile.protocol !== 'auto') return profile.protocol;
  if (profile.provider === 'anthropic') return 'anthropic';
  if (profile.provider === 'gemini') return 'gemini';
  const url = (profile.baseUrl || '').toLowerCase();
  if (url.includes('anthropic.com')) return 'anthropic';
  if (url.includes('generativelanguage.googleapis.com')) return 'gemini';
  return 'openai';
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
}

function formatFetchError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'name' in err && (err as { name?: string }).name === 'AbortError') {
    return '请求超时，请检查接口地址或网络连通性。';
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  if (/failed to fetch|networkerror|load failed/i.test(msg)) {
    return '网络请求失败（可能是地址不可达或目标接口未开启浏览器 CORS 跨域）。';
  }
  return msg || fallback;
}

async function parseErrorDetail(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return `HTTP ${res.status}`;
    try {
      const json = JSON.parse(text);
      const msg = json?.error?.message || json?.message || json?.error || '';
      if (typeof msg === 'string' && msg.trim()) return `HTTP ${res.status}：${msg.trim().slice(0, 120)}`;
    } catch {
      // plain text fallback
    }
    return `HTTP ${res.status}：${text.trim().slice(0, 100)}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

export interface FetchModelsResult {
  ok: boolean;
  models: string[];
  latencyMs: number;
  message: string;
}

export async function fetchApiModels(profile: ApiProfile, timeoutMs = 12000): Promise<FetchModelsResult> {
  const base = normalizeBaseUrl(profile.baseUrl || '');
  if (!/^https?:\/\/.+/i.test(base)) {
    return { ok: false, models: [], latencyMs: 0, message: '请先填写正确的 Base URL（以 http:// 或 https:// 开头）。' };
  }
  const apiKey = (profile.apiKey || '').trim();
  if (!apiKey && profile.provider !== 'ollama') {
    return { ok: false, models: [], latencyMs: 0, message: '请先填写 API Key。' };
  }

  const proto = resolveProtocol(profile);
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const started = nowMs();

  try {
    let res: Response;
    if (proto === 'gemini') {
      res = await fetch(`${base}/models?key=${encodeURIComponent(apiKey)}`, {
        method: 'GET',
        signal: controller?.signal
      });
    } else if (proto === 'anthropic') {
      res = await fetch(`${base}/models`, {
        method: 'GET',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        signal: controller?.signal
      });
    } else {
      const headers: Record<string, string> = {};
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      res = await fetch(`${base}/models`, {
        method: 'GET',
        headers,
        signal: controller?.signal
      });
    }

    const latencyMs = Math.max(1, Math.round(nowMs() - started));
    if (!res.ok) {
      const detail = await parseErrorDetail(res);
      const hint = res.status === 401 || res.status === 403
        ? '（密钥无效或无权限）'
        : res.status === 404
          ? '（该接口未提供 /models 列表，可手动输入模型名）'
          : '';
      return { ok: false, models: [], latencyMs, message: `拉取模型失败：${detail}${hint}` };
    }

    const data = await res.json();
    let list: string[] = [];
    if (proto === 'gemini' && Array.isArray(data?.models)) {
      list = data.models
        .filter((m: { supportedGenerationMethods?: string[] }) =>
          !Array.isArray(m?.supportedGenerationMethods) || m.supportedGenerationMethods.includes('generateContent')
        )
        .map((m: { name?: string; id?: string }) => String(m?.name || m?.id || '').replace(/^models\//, ''))
        .filter(Boolean);
    } else if (Array.isArray(data?.data)) {
      list = data.data
        .map((m: { id?: string; name?: string }) => String(m?.id || m?.name || '').trim())
        .filter(Boolean);
    } else if (Array.isArray(data?.models)) {
      list = data.models
        .map((m: { id?: string; name?: string } | string) =>
          typeof m === 'string' ? m.trim() : String(m?.id || m?.name || '').replace(/^models\//, '').trim()
        )
        .filter(Boolean);
    } else if (Array.isArray(data)) {
      list = data
        .map((m: { id?: string; name?: string } | string) =>
          typeof m === 'string' ? m.trim() : String(m?.id || m?.name || '').trim()
        )
        .filter(Boolean);
    }

    const unique = Array.from(new Set(list)).sort((a, b) => a.localeCompare(b));
    if (!unique.length) {
      return { ok: false, models: [], latencyMs, message: '接口已连通，但未返回可用模型列表，请手动填写模型名。' };
    }
    return {
      ok: true,
      models: unique,
      latencyMs,
      message: `已拉取 ${unique.length} 个模型（${latencyMs}ms）`
    };
  } catch (err) {
    return {
      ok: false,
      models: [],
      latencyMs: Math.max(1, Math.round(nowMs() - started)),
      message: `拉取模型失败：${formatFetchError(err, '未知网络错误')}`
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface TestConnectionResult {
  ok: boolean;
  latencyMs: number;
  reply?: string;
  message: string;
}

export async function testApiConnection(profile: ApiProfile, timeoutMs = 15000): Promise<TestConnectionResult> {
  const base = normalizeBaseUrl(profile.baseUrl || '');
  if (!/^https?:\/\/.+/i.test(base)) {
    return { ok: false, latencyMs: 0, message: '请先填写正确的 Base URL（以 http:// 或 https:// 开头）。' };
  }
  const apiKey = (profile.apiKey || '').trim();
  if (!apiKey && profile.provider !== 'ollama') {
    return { ok: false, latencyMs: 0, message: '请先填写 API Key。' };
  }
  const proto = resolveProtocol(profile);
  const model = (profile.model || '').trim() || (
    proto === 'anthropic' ? 'claude-3-5-sonnet-latest' : proto === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'
  );

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const started = nowMs();

  try {
    let res: Response;
    let reply = '';

    if (proto === 'anthropic') {
      res = await fetch(`${base}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model,
          max_tokens: 16,
          messages: [{ role: 'user', content: 'Reply OK' }]
        }),
        signal: controller?.signal
      });
      const latencyMs = Math.max(1, Math.round(nowMs() - started));
      if (!res.ok) return { ok: false, latencyMs, message: `连通失败：${await parseErrorDetail(res)}` };
      const data = await res.json();
      reply = String(data?.content?.[0]?.text || '').trim();
      return { ok: true, latencyMs, reply, message: `连通成功 · 模型 ${model} 响应正常（${latencyMs}ms）` };
    }

    if (proto === 'gemini') {
      const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          generationConfig: { maxOutputTokens: 16 },
          contents: [{ role: 'user', parts: [{ text: 'Reply OK' }] }]
        }),
        signal: controller?.signal
      });
      const latencyMs = Math.max(1, Math.round(nowMs() - started));
      if (!res.ok) return { ok: false, latencyMs, message: `连通失败：${await parseErrorDetail(res)}` };
      const data = await res.json();
      reply = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      return { ok: true, latencyMs, reply, message: `连通成功 · 模型 ${model} 响应正常（${latencyMs}ms）` };
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        max_tokens: 16,
        temperature: 0,
        messages: [{ role: 'user', content: 'Reply OK' }]
      }),
      signal: controller?.signal
    });
    const latencyMs = Math.max(1, Math.round(nowMs() - started));
    if (!res.ok) return { ok: false, latencyMs, message: `连通失败：${await parseErrorDetail(res)}` };
    const data = await res.json();
    reply = String(data?.choices?.[0]?.message?.content || '').trim();
    return { ok: true, latencyMs, reply, message: `连通成功 · 模型 ${model} 响应正常（${latencyMs}ms）` };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(nowMs() - started));
    return { ok: false, latencyMs, message: `连通失败：${formatFetchError(err, '未知网络错误')}` };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function requestCourtPlan(state: GameState, year: number, genesis: boolean, timeoutMs = 25000): Promise<unknown> {
  const active = state.settings.apiProfiles.find((profile) => profile.id === state.settings.activeApiId);
  if (!state.court.aiEnabled || !active?.baseUrl?.trim() || (!active.apiKey?.trim() && active.provider !== 'ollama')) return null;

  const valid = (items: { id: string; name: string }[]) => items.map(({ id, name }) => [id, name]);
  const userText = JSON.stringify({
    ...generationDigest(state, year, genesis),
    numericUnits: { scores: '0..1000: health, favor, suspicion, bond, hostility, abilities and character attributes', percentages: '0..100: tyranny, maskCrack, official power, servant loyalty/clever, risk and probability', silver: 'taels; no score cap', age: 'years' },
    imperialPlaces: IMPERIAL_PLACES,
    emperor: { personality: state.emp.persId, age: state.emp.age, health: state.emp.health, tyranny: state.emp.tyranny },
    actions: Object.entries(COURT_ACTIONS).map(([id, action]) => [id, action.label, action.target]),
    events: Object.entries(COURT_EVENTS).map(([id, event]) => [id, event.title]),
    macro: Object.entries(MACRO_TEMPLATES).map(([id, event]) => [id, event.label]),
    socialTemplates: {
      petitions: Object.entries(petitions).map(([id, p]) => [id, p.title, p.ask, p.boundary]),
      banquets: Object.entries(banquetThemes).map(([id, b]) => [id, b.title]),
      slots: (genesis ? state.court.current : state.court.next)?.affairs
    },
    ...(genesis ? {
      origins: valid(ORIGINS), personalities: valid(PC_PERSONALITIES), traits: valid(TRAITS),
      masks: valid(MASKS), officials: valid(state.courtOfficials)
      , characterTemperaments: temperaments
    } : {})
  });
  const sysPrompt = [
    '严格区分 numericUnits：健康、好感和能力是千分制；暴戾、破绽、官员权重和概率是百分制。不得把暴戾70误当成70/1000，也不得将其生成为700。',
    '你是《深宫万象》的年度战略策划。输出 JSON。用当局事实连接玩家与六宫利益，只用输入的 ID。',
    '格式 {"version":1,"year":目标年,"plots":[{"actor":"妃嫔","target":"妃嫔或pc","ally":"妃嫔","steps":["筹备动作","落地动作","收网动作"],"backup":"动作","causedBy":"事实ID"}],"weights":{"妃嫔":{"动作":1}},"events":[{"template":"事件ID","causedBy":"事实ID"}],"macro":[{"template":"大势ID","causedBy":"事实ID"}]}。',
    '全员每人恰好一条三阶段计划和一个备选。前两个事件对应最突出矛盾，随后六到八个小事件要多数承接当年事实。另交付两至三个大势模板。事件可用 narrative 描述已公开的因由与眼前抉择，限110字。',
    '另输出 affairs 数组，逐项对应 socialTemplates.slots，保持 kind、month 和槽位数。kind 为 petition（主动求助）或 banquet（宴会邀约）。每项含 template、actor、target、causedBy、narrative。根据 socialLife 的人物内在属性、欠情、旧怨和约定选择事件与发起人。只能选已给出的人物和模板，天子只用 emperor 求助模板。causedBy 必须来自事实ID，narrative 限160字且仅可提已公开的因由，不能泄露隐藏属性或私密底牌。提供具体场景与人物说话方式，避免每人同一句开场。每年最多三件求助、一场邀宴，不制造额外致死危机，实际时机由本地条件校验。不得指定奖励、判定结果或额外调用。',
    '可另填 imperialVisits，最多12项，每项 month为1至12整数、location来自imperialPlaces、weight为1至8。按帝王性格、季节与健康安排外出倾向，可留空；不强迫外出。',
    genesis ? '创世另填 births 数组，每项含 actor、origin、personality、traits（两个不同ID）、mask、official、tilt（-8至8）、secret（70字以内）。依玩家、帝王和太后格局设底牌。' : '年度事件应承接记忆与本年战报。'
    , genesis ? '创世另填 characters 数组，对输入 characters 的朝臣和可结交人物逐一重拟。每项含 id、name（2至6个汉字，不重复）、age（在输入 minAge/maxAge 内）、personality（16字内）、temperament（characterTemperaments之一）、approach（learning论学/service共事/candor坦诚/patience久处）、attributes（insight/tact/resolve/integrity/ambition/greed/loyalty/empathy/discretion，120至880）。用少量有强弱差异的属性，清正操守高逐利低，谨慎者谨慎高，性格与属性对应。保持职务、身份、性别、血缘、物品、派系和业务，禁止修改玩家与天子，不能把未成年人加入情缘。太后生死已在开局决定，不可更改，已故不得生成请安、召见或懿旨。姓名可重新起，但官员子女仍属其本族。可另附 bond（朝臣120至420，其余180至550）、朝臣 power（45至95），不得修改亲疏关系或派系，资质不可全部取上限。每人只需这些短字段，不写新履历。' : '人物姓名、性格与开局属性已固定，本次年度推演禁止重新生成人物身份。'
  ].join('\n');
  const proto = resolveProtocol(active);
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const base = normalizeBaseUrl(active.baseUrl);
    let content = '';

    if (proto === 'anthropic') {
      const res = await fetch(`${base}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': active.apiKey.trim(),
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: active.model || 'claude-3-5-sonnet-latest',
          max_tokens: genesis ? 10000 : 4700,
          system: sysPrompt,
          messages: [{ role: 'user', content: userText }]
        }),
        signal: controller?.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      content = data?.content?.[0]?.text || '';
    } else if (proto === 'gemini') {
      const model = active.model || 'gemini-2.5-flash';
      const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(active.apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sysPrompt }] },
          generationConfig: { maxOutputTokens: genesis ? 10000 : 4700, responseMimeType: 'application/json' },
          contents: [{ role: 'user', parts: [{ text: userText }] }]
        }),
        signal: controller?.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      content = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const res = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${active.apiKey.trim()}`
        },
        body: JSON.stringify({
          model: active.model || 'deepseek-chat',
          temperature: 0.5,
          max_tokens: genesis ? 10000 : 4700,
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: userText }
          ]
        }),
        signal: controller?.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      content = data?.choices?.[0]?.message?.content || '';
    }

    const json = content.match(/\{[\s\S]*\}/)?.[0];
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
