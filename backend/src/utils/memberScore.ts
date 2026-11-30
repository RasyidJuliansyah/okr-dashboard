// Bobot per jenis card untuk capaian member.
// Sementara sama (1:1:1). Jika nanti perlu diatur admin, pindahkan nilai ini ke DB
// tanpa mengubah computeMemberScore.
export type CardType = "INITIATIVE" | "TASK" | "CROSS_DEPT";

export const CARD_TYPES: CardType[] = ["INITIATIVE", "TASK", "CROSS_DEPT"];

export const CARD_TYPE_WEIGHTS: Record<CardType, number> = {
  INITIATIVE: 1,
  TASK: 1,
  CROSS_DEPT: 1,
};

// Task lintas dept selalu masuk CROSS_DEPT, walaupun punya parent inisiatif.
export function classifyTask(task: { isCrossDept?: boolean | null }): CardType {
  return task.isCrossDept ? "CROSS_DEPT" : "TASK";
}

export type TypeBreakdown = {
  count: number;
  avgPct: number | null;
  weight: number;
};

export type MemberScore = {
  achievementPct: number;
  breakdown: Record<CardType, TypeBreakdown>;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeMemberScore(
  items: { cardType: CardType; progressPct: number }[],
): MemberScore {
  const breakdown = {} as Record<CardType, TypeBreakdown>;
  let weightedSum = 0;
  let totalWeight = 0;

  for (const type of CARD_TYPES) {
    const pcts = items
      .filter((i) => i.cardType === type)
      .map((i) => i.progressPct);
    const weight = CARD_TYPE_WEIGHTS[type];
    const avgPct = pcts.length
      ? round1(pcts.reduce((a, b) => a + b, 0) / pcts.length)
      : null;
    breakdown[type] = { count: pcts.length, avgPct, weight };

    // Jenis tanpa card dilewati, sehingga bobotnya otomatis dinormalisasi ulang.
    if (avgPct !== null && weight > 0) {
      weightedSum += avgPct * weight;
      totalWeight += weight;
    }
  }

  return {
    achievementPct: totalWeight > 0 ? round1(weightedSum / totalWeight) : 0,
    breakdown,
  };
}
