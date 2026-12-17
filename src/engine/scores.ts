// 效果表用基础点。恢复、风险和伤害保持比例，长期能力按当前水平递减。
const scores = new Set('beauty|cunning|talent|health|luck|prestige|ruthless|mood|family|popularity|military|favor|suspicion|bond|hostility|support|virtue'.split('|'));

export function afterEffect(key: string, current: number, points: number, creation = false) {
  if (key === 'silver') return Math.max(0, current + points);
  if (!scores.has(key)) return Math.max(0, Math.min(100, current + points));
  const volatile = ['health', 'mood', 'suspicion', 'hostility'].includes(key);
  const factor = volatile ? 10 : creation ? 6 : points < 0 ? 3 :
    key === 'bond' ? (current >= 800 ? 3 : 5) :
    current >= 850 ? 0.55 : current >= 650 ? 1 : 1.8;
  const change = Math.sign(points) * Math.ceil(Math.abs(points) * factor);
  return Math.max(0, Math.min(1000, current + change));
}

export function migrateScores(record: object) {
  for (const [key, value] of Object.entries(record)) {
    if (scores.has(key) && typeof value === 'number') {
      Object.assign(record, { [key]: Math.max(0, Math.min(1000, Math.round(value * 10))) });
    }
  }
}
