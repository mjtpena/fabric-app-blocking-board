import type { BlockingRecord, BlockingStage, Swatch, SweaterPlan } from '../model';
import { EASE_BANDS, MIN_SWATCH_CM, RED_CM, WARN_CM, type EaseBand } from './config';

export type DeviationSeverity = 'ok' | 'warn' | 'bad';

export interface ChangeSchedule {
  resolvable: boolean;
  changes: number;
  rows: number;
  gaps: number[];
  shortGap: number;
  shortCount: number;
  longGap: number;
  longCount: number;
  even: boolean;
  text: string;
}

export interface TechCheckGate {
  eligible: boolean;
  reasons: string[];
}

export interface PlanMaths {
  castOnSts: number;
  bodyRows: number;
  sleeveRows: number;
  upperArmSts: number;
  wristSts: number;
  sleeveChangesPerSide: number;
  sleeveSchedule: ChangeSchedule;
  easeCm: number;
  easeBand: EaseBand;
  predictedChestCm: number;
  predictedLengthCm: number;
  predictedSleeveCm: number;
  effectiveChestCm: number;
  effectiveLengthCm: number;
  effectiveSleeveCm: number;
  latestStage: BlockingStage | null;
  deviationCm: number;
  severity: DeviationSeverity;
  gaugeShiftPct: number;
}

/** Rule 1: Round stitch count to nearest multiple of repeatSts (minimum 1 repeat). */
export function roundToMultiple(value: number, multiple: number): number {
  const step = Math.max(1, Math.round(multiple));
  const rounded = Math.round(value / step) * step;
  return Math.max(step, rounded);
}

/** Rule 1: Cast-on stitches using blocked gauge rounded to repeatSts. */
export function computeCastOn(targetChestCm: number, blockedStsPer10: number, repeatSts: number): number {
  const raw = (targetChestCm * blockedStsPer10) / 10;
  return roundToMultiple(raw, repeatSts);
}

/** Rule 1: Row count for a target length using blocked row gauge. */
export function computeRows(lengthCm: number, blockedRowsPer10: number): number {
  return Math.max(1, Math.round((lengthCm * blockedRowsPer10) / 10));
}

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/**
 * Rule 2: Spread k increases or decreases evenly over r rows.
 * Gaps are floor(r/k) or floor(r/k)+1, summing to exactly r, with longer gaps distributed evenly.
 */
export function spreadChanges(k: number, r: number): ChangeSchedule {
  const changes = Math.round(k);
  const rows = Math.round(r);

  if (changes <= 0) {
    return {
      resolvable: true,
      changes: 0,
      rows,
      gaps: [],
      shortGap: 0,
      shortCount: 0,
      longGap: 0,
      longCount: 0,
      even: true,
      text: 'Work straight (no shaping)',
    };
  }

  if (rows < changes || rows <= 0) {
    return {
      resolvable: false,
      changes,
      rows,
      gaps: [],
      shortGap: 0,
      shortCount: 0,
      longGap: 0,
      longCount: 0,
      even: false,
      text: `Cannot fit ${changes} changes in ${rows} rows`,
    };
  }

  const shortGap = Math.floor(rows / changes);
  const longCount = rows % changes;
  const shortCount = changes - longCount;
  const longGap = longCount > 0 ? shortGap + 1 : shortGap;

  // Distribute longer gaps evenly using Bresenham-style accumulator
  const gaps: number[] = [];
  let acc = 0;
  for (let i = 0; i < changes; i++) {
    acc += longCount;
    if (acc >= changes) {
      gaps.push(longGap);
      acc -= changes;
    } else {
      gaps.push(shortGap);
    }
  }

  const parts: string[] = [];
  if (shortCount > 0) parts.push(`every ${ordinal(shortGap)} row × ${shortCount}`);
  if (longCount > 0) parts.push(`every ${ordinal(longGap)} row × ${longCount}`);

  return {
    resolvable: true,
    changes,
    rows,
    gaps,
    shortGap,
    shortCount,
    longGap,
    longCount,
    even: longCount === 0,
    text: parts.join(', '),
  };
}

/** Rule 3: Ease classification. */
export function classifyEase(easeCm: number): EaseBand {
  if (easeCm < EASE_BANDS.close.min) return 'negative';
  if (easeCm < EASE_BANDS.classic.min) return 'close';
  if (easeCm < EASE_BANDS.loose.min) return 'classic';
  if (easeCm < EASE_BANDS.oversized.min) return 'loose';
  return 'oversized';
}

/** Rule 4: Severity of deviation from target chest. */
export function classifyDeviation(deviationCm: number): DeviationSeverity {
  const abs = Math.abs(deviationCm);
  if (abs > RED_CM) return 'bad';
  if (abs > WARN_CM) return 'warn';
  return 'ok';
}

const STAGE_ORDER: Record<BlockingStage, number> = {
  cast_on: 1,
  post_wash: 2,
  blocked_final: 3,
};

export function latestBlockingRecord(records: BlockingRecord[]): BlockingRecord | null {
  if (records.length === 0) return null;
  return [...records].sort((a, b) => {
    const stageDiff = STAGE_ORDER[b.stage] - STAGE_ORDER[a.stage];
    if (stageDiff !== 0) return stageDiff;
    return b.recordedAt.localeCompare(a.recordedAt);
  })[0];
}

/** Compute full fit maths for a plan given its swatch and blocking records. */
export function computePlanMaths(
  plan: SweaterPlan,
  swatch: Swatch,
  records: BlockingRecord[] = [],
): PlanMaths {
  const castOnSts = computeCastOn(plan.targetChestCm, swatch.blockedStsPer10, plan.repeatSts);
  const bodyRows = computeRows(plan.bodyLengthCm, swatch.blockedRowsPer10);
  const sleeveRows = computeRows(plan.sleeveLengthCm, swatch.blockedRowsPer10);

  const upperArmSts = Math.max(2, Math.round((plan.upperArmCm * swatch.blockedStsPer10) / 10));
  const wristSts = Math.max(2, Math.round((plan.wristCm * swatch.blockedStsPer10) / 10));
  const sleeveChangesPerSide = Math.max(0, Math.round((upperArmSts - wristSts) / 2));
  const sleeveSchedule = spreadChanges(sleeveChangesPerSide, sleeveRows);

  const easeCm = Number((plan.targetChestCm - plan.bustCm).toFixed(1));
  const easeBand = classifyEase(easeCm);

  const predictedChestCm = Number(((castOnSts / swatch.blockedStsPer10) * 10).toFixed(1));
  const predictedLengthCm = Number(((bodyRows / swatch.blockedRowsPer10) * 10).toFixed(1));
  const predictedSleeveCm = Number(((sleeveRows / swatch.blockedRowsPer10) * 10).toFixed(1));

  const latest = latestBlockingRecord(records);
  const effectiveChestCm = latest ? latest.chestCm : predictedChestCm;
  const effectiveLengthCm = latest ? latest.lengthCm : predictedLengthCm;
  const effectiveSleeveCm = latest ? latest.sleeveCm : predictedSleeveCm;

  const deviationCm = Number((effectiveChestCm - plan.targetChestCm).toFixed(1));
  const severity = classifyDeviation(deviationCm);

  const gaugeShiftPct =
    swatch.stsPer10 > 0
      ? Number((((swatch.stsPer10 - swatch.blockedStsPer10) / swatch.stsPer10) * 100).toFixed(1))
      : 0;

  return {
    castOnSts,
    bodyRows,
    sleeveRows,
    upperArmSts,
    wristSts,
    sleeveChangesPerSide,
    sleeveSchedule,
    easeCm,
    easeBand,
    predictedChestCm,
    predictedLengthCm,
    predictedSleeveCm,
    effectiveChestCm,
    effectiveLengthCm,
    effectiveSleeveCm,
    latestStage: latest ? latest.stage : null,
    deviationCm,
    severity,
    gaugeShiftPct,
  };
}

/** Rule 5: Tech check eligibility. */
export function evaluateTechCheck(
  plan: SweaterPlan,
  swatch: Swatch | undefined,
  checkerSub: string,
  checkerIsAdmin: boolean,
): TechCheckGate {
  const reasons: string[] = [];

  if (!checkerIsAdmin) {
    reasons.push('Only a pattern checker (admin) can mark a plan tech-checked.');
  }
  if (plan.ownerSub === checkerSub) {
    reasons.push('The plan owner cannot tech-check their own plan.');
  }
  if (!swatch) {
    reasons.push('No swatch is linked to this plan.');
    return { eligible: false, reasons };
  }
  if (!swatch.washed) {
    reasons.push('Swatch has not been washed and blocked yet.');
  }
  if (swatch.swatchSizeCm < MIN_SWATCH_CM) {
    reasons.push(`Swatch must be at least ${MIN_SWATCH_CM} cm across (currently ${swatch.swatchSizeCm} cm).`);
  }
  if (!swatch.measuredAt || swatch.blockedStsPer10 <= 0 || swatch.blockedRowsPer10 <= 0) {
    reasons.push('Blocked gauge measurements must be recorded after washing.');
  }

  const maths = computePlanMaths(plan, swatch);
  if (!maths.sleeveSchedule.resolvable) {
    reasons.push(`Sleeve schedule does not resolve (${maths.sleeveSchedule.text}).`);
  }

  return { eligible: reasons.length === 0, reasons };
}
