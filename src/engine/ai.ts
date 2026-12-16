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

/**
 * 本地智能古风嘴炮裁判引擎：
 * 当未配置外部 LLM API Key 时，基于玩家话术意图 + 假面 + 巧舌如簧词条动态推演古风回应与差异化属性变化
 */
export function buildLocalFallbackReply(userText: string, state?: GameState): AiReplyResult {
  const txt = userText.trim();
  const short = txt.slice(0, 26);
  const silverBonus = state && (state.pc.traitIds || []).includes('trait_silver_tongue') ? 2 : 0;

  if (/臣妾愚钝|体弱|委屈|冤枉|不敢|求|哭|泪|怜|身子|病/.test(txt)) {
    const maskExtra = state?.pc.maskId === 'mask_innocent' ? 3 : 0;
    return {
      narrative: `你垂眸敛袖、声带轻颤道：「${short}」。那副我见犹怜之态令旁人一时语塞，御前亦微生怜惜。`,
      fx: { favor: 4 + maskExtra + silverBonus, suspicion: -4, maskCrack: -2 },
      npcDelta: { bond: 3, hostility: -3 },
      usedRemote: false
    };
  }
  if (/太后|祖制|宫规|圣上|陛下|礼法|凤印|大局/.test(txt)) {
    return {
      narrative: `你神色端凝、援引宫规大义言道：「${short}」。字字句句占尽名分法理，在场众人无不暗暗敛容。`,
      fx: { prestige: 5 + silverBonus, suspicion: -3, cunning: 2 },
      npcDelta: { bond: 2 },
      usedRemote: false
    };
  }
  if (/把柄|账册|证据|查|慎刑司|罪|敢|休怪|报应|走着瞧/.test(txt)) {
    return {
      narrative: `你唇角微扬、眼神骤冷，不紧不慢道出：「${short}」。绵里藏针的威慑令对方脸色微变、再不敢轻举妄动。`,
      fx: { cunning: 5 + silverBonus, ruthless: 4, prestige: 3 },
      npcDelta: { hostility: 4 },
      usedRemote: false
    };
  }
  if (/诗|词|茶|花|月|琴|画|书|风雅|明月|梅/.test(txt)) {
    return {
      narrative: `你借景托意、引经据典从容应答：「${short}」。满室清雅暗生，连挑剔的贵人也不禁颔首称妙。`,
      fx: { talent: 4 + silverBonus, beauty: 2, favor: 3, mood: 3 },
      npcDelta: { bond: 4 },
      usedRemote: false
    };
  }
  if (/银|钱|赏|礼|商|铺|利|分账|合作/.test(txt)) {
    return {
      narrative: `你眼波流转、不动声色抛出一笔双赢筹码：「${short}」。利益面前人心最易松动，席间气氛悄然转暖。`,
      fx: { cunning: 4 + silverBonus, family: 3, mood: 2 },
      npcDelta: { bond: 4, hostility: -4 },
      usedRemote: false
    };
  }
  if (/笑|荒谬|可笑|滑稽|装|演|少来|放肆|放屁|滚/.test(txt)) {
    return {
      narrative: `你毫不示弱地挑眉冷笑回击：「${short}」。一番犀利唇枪舌剑直刺要害，虽涨了气势却也微露锋芒。`,
      fx: { prestige: 6 + silverBonus, ruthless: 3, maskCrack: 3 },
      npcDelta: { hostility: 6 },
      usedRemote: false
    };
  }

  return {
    narrative: `你从容抬眸、不疾不徐言道：「${short}」。言辞进退得体、滴水不漏，令在场众人神色微变。`,
    fx: { cunning: 3 + silverBonus, prestige: 3, mood: 2 },
    npcDelta: { bond: 2 },
    usedRemote: false
  };
}

/** 调用已配置的第三方 LLM API；若未填 Key 或网络超时/跨域失败，无缝降级为本地智能规则引擎 */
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
    return buildLocalFallbackReply(userText, state);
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
    return buildLocalFallbackReply(userText, state);
  } catch {
    return buildLocalFallbackReply(userText, state);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
