import {readFileSync,writeFileSync} from 'node:fs';

const load=name=>JSON.parse(readFileSync(new URL('../docs/'+name,import.meta.url),'utf8'));
const normal=load('balance-campaign-results.json'),extended=load('balance-60-year-results.json');
const names={
 'poor-kind':'寒门／宽厚帝','general-suspicious':'将门／多疑帝','merchant-miser':'商户／守财帝','scholar-literary':'书香／风雅帝',
 'poor-fierce':'寒门／暴君','official-weak':'官宦／病弱帝','prime-ascetic':'名门／寡欲帝','neglect-playboy':'放任对照／风流帝',
 'male-consort':'男妃','orientation-mismatch':'性向不匹配','elder-emperor':'年长皇帝','no-dowager':'无太后'
};
const ranks=['答应','常在','贵人','嫔','妃','贵妃','皇贵妃','皇后','先朝尊长'];
const rank=n=>n===null?'—':ranks[n]??n;
let text='## 最终批量数据\n\n常规组采用每月最多九点的固定策略，不主动追结局，初始主角20岁、皇帝30岁；年长帝组另为65岁皇帝。各列位分与财产是仍在游玩者的中位数。\n\n';
text+='| 开局／策略 | 样本 | 3年位分 | 10年位分 | 30年位分 | 30年仍可继续 | 死亡／冷宫 | 30年现金 |\n| --- | ---: | --- | --- | --- | ---: | --- | ---: |\n';
for(const r of normal.summary){const p=r.checkpoints;text+=`| ${names[r.scenario]} | ${r.runs} | ${rank(p[3].medianRank)} | ${rank(p[10].medianRank)} | ${rank(p[30].medianRank)} | ${p[30].reached} | ${r.deaths}／${r.stopped.end_cold_palace??0} | ${p[30].medianSilver??'—'} |\n`;}
text+='\n| 特殊组 | 样本 | 30年仍可继续 | 60年仍可继续 | 60年年龄中位数 | 经历继位的局数 | 60年现金中位数 |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |\n';
for(const r of extended.summary){const rows=extended.runs.filter(run=>run.scenario===r.scenario);text+=`| ${names[r.scenario]} | ${r.runs} | ${r.checkpoints[30].reached} | ${r.checkpoints[60].reached} | ${r.medianFinalAge} | ${rows.filter(run=>run.final.successions>0).length} | ${r.checkpoints[60].medianSilver??'—'} |\n`;}
const living=normal.summary.reduce((n,r)=>n+r.checkpoints[30].reached,0);
text+=`\n常规192局中，${living}局达到三十年检查点；特殊32局均达到六十年。这个结果支持长期存续，也暴露保守策略下压力偏低、资产累积和晚期修习趋同的问题，不能据此声称数值已经完美。所有专注修习组在二十年检查点的才艺中位数达到1000；放任对照保持较低能力。\n\n`;
text+='普通策略没有主动做完整恋爱任务、书院、旧渡、列传或宫变，故这些表格不提供相关结局的自然达成率。前述路线的精确步骤、年龄和证据约束，另由构造条件与分支回归验证。\n\n';
const file=new URL('../docs/balance-audit-2026-12-17.md',import.meta.url);
const original=readFileSync(file,'utf8');
writeFileSync(file,original.replace(/<!-- SIMULATION_TABLES -->[\s\S]*?(?=## 已修复的问题)/,'<!-- SIMULATION_TABLES -->\n\n'+text),'utf8');
console.log(JSON.stringify({normal:normal.runs.length,extended:extended.runs.length,reached30:living,scenarios:normal.summary.length+extended.summary.length}));
