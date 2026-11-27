import { describe, expect, it } from 'vitest';

import type { BlockingRecord, Swatch, SweaterPlan } from '../model';
import {
  classifyDeviation,
  classifyEase,
  computeCastOn,
  computePlanMaths,
  computeRows,
  evaluateTechCheck,
  roundToMultiple,
  spreadChanges,
} from './rules';

const baseSwatch: Swatch = {
  id: 'sw-1',
  name: 'Nordic Wool Swatch',
  yarnNote: 'DK wool',
  swatchSizeCm: 14,
  washed: true,
  stsPer10: 18.5,
  rowsPer10: 24,
  blockedStsPer10: 17.5,
  blockedRowsPer10: 23,
  measuredAt: '2026-11-20T10:00:00.000Z',
  ownerSub: 'demo-knitter',
  ownerName: 'Maren Lind',
};

const basePlan: SweaterPlan = {
  id: 'pl-1',
  name: 'Solstice Yoke',
  swatchId: 'sw-1',
  bustCm: 100,
  targetChestCm: 110,
  bodyLengthCm: 62,
  sleeveLengthCm: 48,
  upperArmCm: 38,
  wristCm: 22,
  repeatSts: 8,
  status: 'draft',
  checkedBySub: null,
  ownerSub: 'demo-knitter',
  ownerName: 'Maren Lind',
  createdAt: '2026-11-20T12:00:00.000Z',
};

describe('Rule 1: Stitch counts (blocked gauge & repeat rounding)', () => {
  it('AC1: 110 cm target at 17.5 sts/10 cm with repeat 8 gives 192 cast-on stitches', () => {
    expect(computeCastOn(110, 17.5, 8)).toBe(192);
  });

  it('rounds to nearest multiple and respects minimum of 1 repeat', () => {
    expect(roundToMultiple(192.5, 8)).toBe(192);
    expect(roundToMultiple(196, 8)).toBe(200);
    expect(roundToMultiple(2, 8)).toBe(8);
  });

  it('uses blocked gauge rather than dry gauge for cast-on and rows', () => {
    const maths = computePlanMaths(basePlan, baseSwatch);
    expect(maths.castOnSts).toBe(192);
    expect(maths.bodyRows).toBe(computeRows(62, 23));
  });
});

describe('Rule 2: Even changes (spreadChanges)', () => {
  it('AC2: spreadChanges(14, 60) returns ten 4s and four 5s summing to 60 and matching print', () => {
    const res = spreadChanges(14, 60);
    expect(res.resolvable).toBe(true);
    expect(res.gaps.reduce((a, b) => a + b, 0)).toBe(60);
    expect(res.gaps.filter((g) => g === 4)).toHaveLength(10);
    expect(res.gaps.filter((g) => g === 5)).toHaveLength(4);
    expect(res.shortGap).toBe(4);
    expect(res.shortCount).toBe(10);
    expect(res.longGap).toBe(5);
    expect(res.longCount).toBe(4);
    expect(res.even).toBe(false);
    expect(res.text).toBe('every 4th row × 10, every 5th row × 4');
  });

  it('handles exact even division', () => {
    const res = spreadChanges(10, 40);
    expect(res.resolvable).toBe(true);
    expect(res.even).toBe(true);
    expect(res.text).toBe('every 4th row × 10');
  });

  it('flags unresolvable schedules when k > r', () => {
    const res = spreadChanges(20, 12);
    expect(res.resolvable).toBe(false);
    expect(res.gaps).toEqual([]);
  });

  it('handles zero changes as work straight', () => {
    const res = spreadChanges(0, 50);
    expect(res.resolvable).toBe(true);
    expect(res.text).toBe('Work straight (no shaping)');
  });
});

describe('Rule 3: Ease classification', () => {
  it('AC3: 5 cm is classic and 4.9 cm is close; tests all band edges', () => {
    expect(classifyEase(-0.1)).toBe('negative');
    expect(classifyEase(0)).toBe('close');
    expect(classifyEase(4.9)).toBe('close');
    expect(classifyEase(5)).toBe('classic');
    expect(classifyEase(9.9)).toBe('classic');
    expect(classifyEase(10)).toBe('loose');
    expect(classifyEase(19.9)).toBe('loose');
    expect(classifyEase(20)).toBe('oversized');
  });
});

describe('Rule 4: Predicted fit & deviation severity', () => {
  it('AC4: 3 cm deviation is amber (warn) and 4.5 cm is red (bad)', () => {
    expect(classifyDeviation(2.0)).toBe('ok');
    expect(classifyDeviation(2.1)).toBe('warn');
    expect(classifyDeviation(3.0)).toBe('warn');
    expect(classifyDeviation(4.0)).toBe('warn');
    expect(classifyDeviation(4.5)).toBe('bad');
    expect(classifyDeviation(-4.5)).toBe('bad');
  });

  it('replaces prediction with actual recorded measurement when a blocking record exists', () => {
    const rec: BlockingRecord = {
      id: 'rec-1',
      planId: 'pl-1',
      stage: 'post_wash',
      chestCm: 114.5,
      lengthCm: 63,
      sleeveCm: 48.5,
      recordedAt: '2026-11-22T10:00:00.000Z',
      note: 'Grew after soak',
      ownerSub: 'demo-knitter',
    };
    const maths = computePlanMaths(basePlan, baseSwatch, [rec]);
    expect(maths.effectiveChestCm).toBe(114.5);
    expect(maths.deviationCm).toBe(4.5);
    expect(maths.severity).toBe('bad');
    expect(maths.latestStage).toBe('post_wash');
  });
});

describe('Rule 5: Tech check gate', () => {
  it('AC5: blocks unwashed swatch and blocks owner from checking own plan', () => {
    const unwashed = { ...baseSwatch, washed: false };
    const gateUnwashed = evaluateTechCheck(basePlan, unwashed, 'demo-checker', true);
    expect(gateUnwashed.eligible).toBe(false);
    expect(gateUnwashed.reasons.some((r) => r.toLowerCase().includes('washed'))).toBe(true);

    const gateOwner = evaluateTechCheck(basePlan, baseSwatch, 'demo-knitter', true);
    expect(gateOwner.eligible).toBe(false);
    expect(gateOwner.reasons.some((r) => r.toLowerCase().includes('owner'))).toBe(true);
  });

  it('blocks undersized swatch (< 10 cm) and non-admin checker', () => {
    const small = { ...baseSwatch, swatchSizeCm: 8 };
    const gateSmall = evaluateTechCheck(basePlan, small, 'demo-checker', true);
    expect(gateSmall.eligible).toBe(false);

    const gateNonAdmin = evaluateTechCheck(basePlan, baseSwatch, 'demo-viewer', false);
    expect(gateNonAdmin.eligible).toBe(false);
  });

  it('passes when swatch is washed, >= 10 cm, schedule resolves, and checker is admin != owner', () => {
    const gate = evaluateTechCheck(basePlan, baseSwatch, 'demo-checker', true);
    expect(gate.eligible).toBe(true);
    expect(gate.reasons).toEqual([]);
  });
});
