import type { GameState, HeirState } from '@/types/game';
import { isLiving, setVitalHealth, vitalHealth } from './vitals';

export function educateHeir(s: GameState, child: HeirState, action: 'study' | 'virtue' | 'nurse') {
  if (!isLiving(s, child.id)) return '皇嗣已逝，不能再安排教养。';
  if (action === 'nurse') {
    const before = vitalHealth(s, child.id), safety = child.nurseSafe ?? 80;
    setVitalHealth(s, child.id, before + 80);
    child.nurseSafe = Math.min(100, safety + 10);
    return `查验膳食起居，${child.name}健康${signed(vitalHealth(s, child.id) - before)}，乳母安全${signed(child.nurseSafe - safety)}（${child.nurseSafe}/100）。`;
  }
  const key = action === 'study' ? 'talent' : 'virtue';
  const before = child[key] ?? (action === 'study' ? 400 : 500), reckless = child.recklessness ?? 10;
  child[key] = Math.min(1000, before + (action === 'study' ? 21 : 24));
  child.recklessness = Math.max(0, reckless - (action === 'study' ? 4 : 8));
  return `${child.name}${action === 'study' ? '入上书房勤学，才学' : '修习规矩礼仪，德行'}${signed(child[key] - before)}，骄纵${signed(child.recklessness - reckless)}。`;
}

function signed(value: number) { return `${value >= 0 ? '+' : ''}${value}`; }
