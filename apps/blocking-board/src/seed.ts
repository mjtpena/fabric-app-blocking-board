import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { Schema } from './model';

function daysAgo(now: Date, days: number): string {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const now = ctx.now;
  const knitter = { sub: 'demo-knitter', name: 'Maren Lind' };
  const checker = { sub: 'demo-checker', name: 'Henrik Solberg' };

  const swatchRepo = store.repo('Swatch');
  const planRepo = store.repo('SweaterPlan');
  const recRepo = store.repo('BlockingRecord');

  // 6 swatches (two unwashed)
  const swNordic = await swatchRepo.create({
    name: 'Nordic Highland DK',
    yarnNote: '100% highland wool, 4.5 mm needles',
    swatchSizeCm: 14,
    washed: true,
    stsPer10: 18.5,
    rowsPer10: 24.0,
    blockedStsPer10: 17.5,
    blockedRowsPer10: 23.0,
    measuredAt: daysAgo(now, 12),
    ownerSub: knitter.sub,
    ownerName: knitter.name,
  });

  const swAlpaca = await swatchRepo.create({
    name: 'Brushed Alpaca Worsted',
    yarnNote: '70% alpaca / 30% silk, 5.0 mm needles',
    swatchSizeCm: 13,
    washed: true,
    stsPer10: 16.0,
    rowsPer10: 22.0,
    blockedStsPer10: 14.0,
    blockedRowsPer10: 20.0,
    measuredAt: daysAgo(now, 10),
    ownerSub: knitter.sub,
    ownerName: knitter.name,
  });

  const swMerino = await swatchRepo.create({
    name: 'Winter Merino Aran',
    yarnNote: 'Superwash merino, 5.0 mm needles',
    swatchSizeCm: 12,
    washed: true,
    stsPer10: 17.5,
    rowsPer10: 23.5,
    blockedStsPer10: 16.0,
    blockedRowsPer10: 22.0,
    measuredAt: daysAgo(now, 8),
    ownerSub: knitter.sub,
    ownerName: knitter.name,
  });

  const swMohair = await swatchRepo.create({
    name: 'Hearthside Mohair Blend',
    yarnNote: 'Wool + kid mohair held double, 4.5 mm',
    swatchSizeCm: 11,
    washed: false,
    stsPer10: 18.0,
    rowsPer10: 24.0,
    blockedStsPer10: 18.0,
    blockedRowsPer10: 24.0,
    measuredAt: daysAgo(now, 4),
    ownerSub: knitter.sub,
    ownerName: knitter.name,
  });

  const swLinen = await swatchRepo.create({
    name: 'Birch Cotton-Linen DK',
    yarnNote: '60% linen / 40% cotton, 4.0 mm',
    swatchSizeCm: 9,
    washed: false,
    stsPer10: 21.0,
    rowsPer10: 28.0,
    blockedStsPer10: 21.0,
    blockedRowsPer10: 28.0,
    measuredAt: daysAgo(now, 3),
    ownerSub: checker.sub,
    ownerName: checker.name,
  });

  const swTweed = await swatchRepo.create({
    name: 'Fjord Donegal Tweed',
    yarnNote: '100% wool tweed, 4.5 mm needles',
    swatchSizeCm: 15,
    washed: true,
    stsPer10: 19.5,
    rowsPer10: 26.5,
    blockedStsPer10: 19.0,
    blockedRowsPer10: 26.0,
    measuredAt: daysAgo(now, 6),
    ownerSub: knitter.sub,
    ownerName: knitter.name,
  });

  // 7 plans
  const plSolstice = await planRepo.create({
    name: 'Solstice Yoke',
    swatchId: swNordic.id,
    bustCm: 100,
    targetChestCm: 110,
    bodyLengthCm: 62,
    sleeveLengthCm: 48,
    upperArmCm: 38,
    wristCm: 22,
    repeatSts: 8,
    status: 'checked',
    checkedBySub: checker.sub,
    ownerSub: knitter.sub,
    ownerName: knitter.name,
    createdAt: daysAgo(now, 11),
  });

  const plFrost = await planRepo.create({
    name: 'Frost Cable Pullover',
    swatchId: swMerino.id,
    bustCm: 97,
    targetChestCm: 102,
    bodyLengthCm: 60,
    sleeveLengthCm: 46,
    upperArmCm: 36,
    wristCm: 21,
    repeatSts: 12,
    status: 'draft',
    checkedBySub: null,
    ownerSub: knitter.sub,
    ownerName: knitter.name,
    createdAt: daysAgo(now, 9),
  });

  const plDriftwood = await planRepo.create({
    name: 'Driftwood Raglan',
    swatchId: swAlpaca.id,
    bustCm: 96,
    targetChestCm: 105,
    bodyLengthCm: 64,
    sleeveLengthCm: 49,
    upperArmCm: 40,
    wristCm: 22,
    repeatSts: 14,
    status: 'draft',
    checkedBySub: null,
    ownerSub: knitter.sub,
    ownerName: knitter.name,
    createdAt: daysAgo(now, 8),
  });

  const plPine = await planRepo.create({
    name: 'Pine Cone Cardigan',
    swatchId: swTweed.id,
    bustCm: 92,
    targetChestCm: 98,
    bodyLengthCm: 58,
    sleeveLengthCm: 45,
    upperArmCm: 38,
    wristCm: 22,
    repeatSts: 6,
    status: 'draft',
    checkedBySub: null,
    ownerSub: knitter.sub,
    ownerName: knitter.name,
    createdAt: daysAgo(now, 6),
  });

  await planRepo.create({
    name: 'Hearthside Slipover',
    swatchId: swMohair.id,
    bustCm: 98,
    targetChestCm: 102,
    bodyLengthCm: 56,
    sleeveLengthCm: 44,
    upperArmCm: 34,
    wristCm: 20,
    repeatSts: 4,
    status: 'draft',
    checkedBySub: null,
    ownerSub: knitter.sub,
    ownerName: knitter.name,
    createdAt: daysAgo(now, 4),
  });

  await planRepo.create({
    name: 'Birch Rib Tunic',
    swatchId: swLinen.id,
    bustCm: 96,
    targetChestCm: 94,
    bodyLengthCm: 66,
    sleeveLengthCm: 47,
    upperArmCm: 35,
    wristCm: 20,
    repeatSts: 4,
    status: 'draft',
    checkedBySub: null,
    ownerSub: checker.sub,
    ownerName: checker.name,
    createdAt: daysAgo(now, 3),
  });

  const plFjord = await planRepo.create({
    name: 'Fjord Fisherman',
    swatchId: swNordic.id,
    bustCm: 94,
    targetChestCm: 116,
    bodyLengthCm: 65,
    sleeveLengthCm: 50,
    upperArmCm: 42,
    wristCm: 24,
    repeatSts: 8,
    status: 'draft',
    checkedBySub: null,
    ownerSub: knitter.sub,
    ownerName: knitter.name,
    createdAt: daysAgo(now, 2),
  });

  // 11 blocking records across stages
  const records: Array<{
    planId: string;
    stage: 'cast_on' | 'post_wash' | 'blocked_final';
    chestCm: number;
    lengthCm: number;
    sleeveCm: number;
    days: number;
    note: string;
    ownerSub: string;
  }> = [
    { planId: plSolstice.id, stage: 'cast_on', chestCm: 106.2, lengthCm: 60.0, sleeveCm: 46.5, days: 9, note: 'Off needles, dry tension', ownerSub: knitter.sub },
    { planId: plSolstice.id, stage: 'post_wash', chestCm: 109.4, lengthCm: 61.8, sleeveCm: 47.8, days: 7, note: 'Wool soak 20 min, rolled in towel', ownerSub: knitter.sub },
    { planId: plSolstice.id, stage: 'blocked_final', chestCm: 110.2, lengthCm: 62.1, sleeveCm: 48.0, days: 5, note: 'Pinned to schematic, dried flat', ownerSub: knitter.sub },

    { planId: plFrost.id, stage: 'cast_on', chestCm: 101.5, lengthCm: 59.0, sleeveCm: 45.2, days: 7, note: 'Cables pulling in before soak', ownerSub: knitter.sub },
    { planId: plFrost.id, stage: 'post_wash', chestCm: 105.0, lengthCm: 60.6, sleeveCm: 46.5, days: 5, note: 'Superwash relaxed +3 cm across chest', ownerSub: knitter.sub },

    { planId: plDriftwood.id, stage: 'cast_on', chestCm: 104.0, lengthCm: 62.5, sleeveCm: 48.0, days: 6, note: 'Dry measurement on needles', ownerSub: knitter.sub },
    { planId: plDriftwood.id, stage: 'post_wash', chestCm: 109.8, lengthCm: 65.5, sleeveCm: 50.4, days: 4, note: 'Alpaca bloomed noticeably', ownerSub: knitter.sub },
    { planId: plDriftwood.id, stage: 'blocked_final', chestCm: 110.0, lengthCm: 65.2, sleeveCm: 50.2, days: 2, note: 'Final measurement 5 cm wide', ownerSub: knitter.sub },

    { planId: plPine.id, stage: 'cast_on', chestCm: 97.4, lengthCm: 57.5, sleeveCm: 44.5, days: 4, note: 'Body and first sleeve complete', ownerSub: knitter.sub },

    { planId: plFjord.id, stage: 'cast_on', chestCm: 114.2, lengthCm: 64.0, sleeveCm: 49.0, days: 1, note: 'Heavy texture, waiting for soak', ownerSub: knitter.sub },
    { planId: plFjord.id, stage: 'post_wash', chestCm: 116.4, lengthCm: 65.2, sleeveCm: 50.1, days: 0, note: 'Just laid on mat to dry', ownerSub: knitter.sub },
  ];

  for (const r of records) {
    await recRepo.create({
      planId: r.planId,
      stage: r.stage,
      chestCm: r.chestCm,
      lengthCm: r.lengthCm,
      sleeveCm: r.sleeveCm,
      recordedAt: daysAgo(now, r.days),
      note: r.note,
      ownerSub: r.ownerSub,
    });
  }
}
