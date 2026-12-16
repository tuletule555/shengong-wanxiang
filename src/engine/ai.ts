import { MASKS, RANKS } from '@/data/items';
import { EMP_PERSONALITIES } from '@/data/creation';
import type { ApiProfile, FxRecord, GameState } from '@/types/game';

export interface AiReplyResult {
  narrative: string;
  fx: FxRecord;
  npcDelta?: { bond?: number; hostility?: number };
  usedRemote: boolean;
}

/** 数值护栏：强制将 AI 返回的单项属性变动钳制在 [-15, +15] 防止幻觉破坏数值平衡 */
export function clampAiFx(rawFx: Record<string, unknown> | undefined | null): FxRecord {
  const allowed = new Set([
    'beauty',
    'cunning',
    'talent',
    'health',
    'luck',
    'prestige',
    'ruthless',
    'mood',
    'silver',
    'family',
    'popularity',
    'military',
    'favor',
    'suspicion',
    'maskCrack'
  ]);
  const out: FxRecord = {};
  if (!rawFx || typeof rawFx !== 'object') return out;
  Object.entries(rawFx).forEach(([k, v]) => {
    if (!allowed.has(k)) return;
    const n = Number(v);
    if (!Number.isFinite(n) || n === 0) return;
    (out as Record<string, number>)[k] = Math.max(-15, Math.min(15, Math.round(n)));
  });
  return out;
}

export function buildAiSystemPrompt(state: GameState, location: string, npcId?: string): string {
  const mask = MASKS.find((m) => m.id === state.pc.maskId);
  const empPers = EMP_PERSONALITIES.find((p) => p.id === state.emp.persId);
  const npc = npcId ? state.npcs.find((n) => n.id === npcId) : undefined;

  const snapshot = {
    location,
    rankName: RANKS[state.pc.rankIdx]?.name || '常在',
    favor: state.pc.favor,
    prestige: state.pc.prestige,
    suspicion: state.pc.suspicion,
    maskName: mask?.name || '无',
    empPers: empPers?.name || state.emp.persId,
    empTyranny: state.emp.tyranny,
    queenStatus: state.queenState.status,
    ...(npc
      ? {
          npcName: npc.name,
          npcBond: npc.bond,
          npcHostility: npc.hostility,
          npcDirtHeld: npc.dirtHeld
        }
      : {})
  };

  return [
    '你是古风深宫权谋文字游戏《深宫万象》的叙事裁判。',
    '当前状态快照（JSON）：',
    JSON.stringify(snapshot),
    '请根据玩家输入的自定义应对台词，输出严格 JSON（不要包含 Markdown 代码块之外的多余文字）：',
    '{"narrative":"60字以内古风雅致反馈","fx":{"cunning":3,"prestige":3},"npcDelta":{"bond":0,"hostility":0}}',
    'fx 单项绝对值不得超过 15，仅可使用合法属性键。'
  ].join('\n');
}

export function parseAiJsonResponse(rawText: string): {
  narrative?: string;
  fx?: FxRecord;
  npcDelta?: { bond?: number; hostility?: number };
} | null {
  try {
    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    const fx = clampAiFx(parsed.fx);
    const npcDelta =
      parsed.npcDelta && typeof parsed.npcDelta === 'object'
        ? {
            bond:
              typeof parsed.npcDelta.bond === 'number'
                ? Math.max(-15, Math.min(15, Math.round(parsed.npcDelta.bond)))
                : undefined,
            hostility:
              typeof parsed.npcDelta.hostility === 'number'
                ? Math.max(-15, Math.min(15, Math.round(parsed.npcDelta.hostility)))
                : undefined
          }
        : undefined;
    return {
      narrative: typeof parsed.narrative === 'string' ? parsed.narrative.trim() : undefined,
      fx,
      npcDelta
    };
  } catch {
    return null;
  }
}

export function resolveProtocol(profile: ApiProfile): 'openai' | 'anthropic' | 'gemini' {
  if (profile.protocol && profile.protocol !== 'auto') return profile.protocol;
  if (profile.provider === 'anthropic') return 'anthropic';
  if (profile.provider === 'gemini') return 'gemini';
  return 'openai';
}

export function buildLocalFallbackReply(userText: string): AiReplyResult {
  return {
    narrative: `你从容言道：「${userText.slice(0, 28)}」，令在场众人神色微变。`,
    fx: { cunning: 3, prestige: 3 },
    usedRemote: false
  };
}

/** 调用已配置的第三方 LLM API；若未填 Key 或网络超时/跨域失败，无缝降级为本地规则引擎 */
export async function invokeFreeTalkAi(
  state: GameState,
  location: string,
  userText: string,
  npcId?: string,
  timeoutMs = 12000
): Promise<AiReplyResult> {
  const active = (state.settings.apiProfiles || []).find(
    (p) => p.id === state.settings.activeApiId
  );
  if (!active || !active.apiKey?.trim() || !active.baseUrl?.trim()) {
    return buildLocalFallbackReply(userText);
  }

  const proto = resolveProtocol(active);
  const sysPrompt = buildAiSystemPrompt(state, location, npcId);
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const base = active.baseUrl.replace(/\/+$/, '');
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
          max_tokens: 300,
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
          temperature: 0.7,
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

    const parsed = parseAiJsonResponse(content);
    if (parsed?.narrative) {
      const fx = Object.keys(parsed.fx || {}).length ? parsed.fx! : { cunning: 3, prestige: 3 };
      return {
        narrative: parsed.narrative,
        fx,
        npcDelta: parsed.npcDelta,
        usedRemote: true
      };
    }
    return buildLocalFallbackReply(userText);
  } catch {
    return buildLocalFallbackReply(userText);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
