import type { GameState } from '@/types/game';
import { CONTEST_QUESTIONS } from '@/data/poetryContest';
import { actionOnCooldown, currentTurn, lockAction } from './actionLimits';
import { applyFx } from './formulas';

export interface PoetryContest {
  difficulty: 'salon' | 'imperial' | 'rare';
  questions: { id: string; options: string[]; answerIdx: number }[];
  index: number; score: number; streak: number; best: number;
  feedback: string; finished: boolean; rewarded: boolean; hinted: boolean; omitted?: number; turn: number;
}
function shuffle<T>(items: readonly T[], rng: () => number) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.max(0, Math.floor(rng() * (i + 1))));
    [result[i],result[j]] = [result[j],result[i]];
  }
  return result;
}
export function startContest(s: GameState, difficulty: PoetryContest['difficulty'], rng = Math.random) {
  if (s.terminal || s.crisis.active || s.ap < 1 || s.poetryContest && !s.poetryContest.finished) return false;
  if (actionOnCooldown(s, 'poetry')) return false;
  s.ap--; lockAction(s, 'poetry', 6);
  const used = s.dialogueHistory['poetry:questions'] ?? [];
  const levels = difficulty === 'rare' ? [4,4,4,4,4] : difficulty === 'imperial' ? [2,2,3,3,3] : [1,1,2,2,3];
  const chosen: string[] = [];
  const questions = levels.map(level => {
    const pool = CONTEST_QUESTIONS.filter(q => q.level === level && !chosen.includes(q.id));
    const fresh = pool.filter(q => !used.includes(q.id));
    const q = shuffle(fresh.length ? fresh : pool,rng)[0];
    chosen.push(q.id);
    const answer = q.options[q.answerIdx], options = shuffle(q.options,rng);
    return { id:q.id, options, answerIdx:options.indexOf(answer) };
  });
  s.dialogueHistory['poetry:questions'] = [...used.filter(id => !chosen.includes(id)),...chosen].slice(-30);
  s.poetryContest = { difficulty, questions, index:0, score:0, streak:0, best:0, feedback:'',finished:false,rewarded:false,
    hinted:false, turn:currentTurn(s) };
  return true;
}
export function currentQuestion(s: GameState) {
  const c = s.poetryContest;
  if (!c) return;
  const selected = c.questions[c.index], q = CONTEST_QUESTIONS.find(q => q.id === selected?.id);
  return q && selected ? { ...q,...selected } : undefined;
}
export function contestHint(s: GameState) {
  const c = s.poetryContest, q = currentQuestion(s);
  if (!c || !q || c.finished || c.hinted || c.difficulty === 'rare' || s.terminal || s.crisis.active || s.pc.talent < 550) return false;
  c.omitted = q.options.findIndex((_,i) => i !== q.answerIdx);
  c.hinted = true;
  return true;
}
export function answerContest(s: GameState, answer: number | string) {
  const c = s.poetryContest, q = currentQuestion(s);
  if (!c || !q || c.finished || s.terminal || s.crisis.active) return;
  if (q.input ? typeof answer !== 'string' || !answer.trim() : typeof answer !== 'number' ||
    !Number.isInteger(answer) || !q.options[answer] || c.omitted === answer) return;
  const clean = (value: string) => value.normalize('NFKC').replace(/[\s，。！？、；：,.!?;:“”‘’「」《》—…]/gu,'');
  const correct = q.input ? [q.options[q.answerIdx], ...(q.variants ?? [])].some(value => clean(value) === clean(String(answer))) :
    answer === q.answerIdx;
  c.streak = correct ? c.streak + 1 : 0;
  c.best = Math.max(c.best,c.streak);
  if (correct) c.score++;
  c.feedback = (correct ? '接得好。' : '这一轮失令。') + '正解「' + q.options[q.answerIdx] + '」——' + q.source;
  c.omitted = undefined;
  if (c.index < c.questions.length - 1) { c.index++; return; }
  c.finished = true;
  if (c.rewarded) return;
  c.rewarded = true;
  const champion = c.difficulty !== 'salon' && c.score === 5 && !c.hinted;
  const win = c.score >= 4;
  const extra = Number(s.emp.persId === 'emp_literary') + Number(s.month === 8) + Number(s.pc.traitIds.includes('trait_sharp'));
  applyFx(s,{ talent:2+c.score+(win?extra:0), mood:1+c.score, prestige:win?3:0, favor:champion?3+Number(s.emp.persId === 'emp_literary'):0,
    silver:champion?(c.difficulty === 'rare' ? 120 : 75):win?25:0 });
  c.feedback += '\n五轮答对' + c.score + '/5，最长连对' + c.best + '轮。' +
    (champion ? (c.difficulty === 'rare' ? '冷僻典章五轮直填全中，赐彩头一百二十两。' : '无提示通关御前争魁，赐彩头七十五两。') : win ? '满堂称善，获彩头二十五两。' : '落席温卷，下回再来。');
  if(champion)s.storyHistory['poetry-champion-'+s.year]={result:'won',turn:currentTurn(s)};
  if(champion) s.chronicles.unshift({ date:s.era+s.year+'年·'+s.month+'月',title:'飞花令夺魁',
    detail:'御前五轮行令，不借提示全中。诗文、辨字与典故俱过关。' });
}
