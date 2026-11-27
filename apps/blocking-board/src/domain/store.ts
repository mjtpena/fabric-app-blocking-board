import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import {
  limits,
  type BlockingRecord,
  type BlockingStage,
  type Schema,
  type Swatch,
  type SweaterPlan,
} from '../model';
import { evaluateTechCheck } from './rules';

export interface BoardData {
  swatches: Swatch[];
  plans: SweaterPlan[];
  records: BlockingRecord[];
}

export async function loadBoardData(store: DataStore<Schema>): Promise<BoardData> {
  const [swatches, plans, records] = await Promise.all([
    store.repo('Swatch').list(),
    store.repo('SweaterPlan').list(),
    store.repo('BlockingRecord').list(),
  ]);
  return {
    swatches: [...swatches].sort((a, b) => b.measuredAt.localeCompare(a.measuredAt)),
    plans: [...plans].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    records: [...records].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)),
  };
}

export interface SaveSwatchInput {
  id?: string;
  name: string;
  yarnNote: string;
  swatchSizeCm: number;
  washed: boolean;
  stsPer10: number;
  rowsPer10: number;
  blockedStsPer10: number;
  blockedRowsPer10: number;
}

export async function saveSwatch(
  store: DataStore<Schema>,
  user: Person,
  input: SaveSwatchInput,
): Promise<Swatch> {
  const name = input.name.trim();
  if (name.length < limits.name.min || name.length > limits.name.max) {
    throw new RuleError(`Swatch name must be ${limits.name.min}–${limits.name.max} characters.`);
  }
  if (input.swatchSizeCm < 5 || input.swatchSizeCm > 60) {
    throw new RuleError('Swatch size must be between 5 and 60 cm.');
  }
  if (input.stsPer10 <= 0 || input.rowsPer10 <= 0 || input.blockedStsPer10 <= 0 || input.blockedRowsPer10 <= 0) {
    throw new RuleError('Stitch and row gauges must be greater than zero.');
  }

  const repo = store.repo('Swatch');
  const now = new Date().toISOString();
  if (input.id) {
    const existing = await repo.get(input.id);
    if (!existing) throw new RuleError('Swatch not found.');
    if (existing.ownerSub !== user.sub) {
      throw new PermissionError('Only the swatch owner can edit this swatch.');
    }
    return repo.update(input.id, {
      name,
      yarnNote: input.yarnNote.trim().slice(0, limits.yarnNote.max),
      swatchSizeCm: Math.round(input.swatchSizeCm),
      washed: input.washed,
      stsPer10: Number(input.stsPer10.toFixed(1)),
      rowsPer10: Number(input.rowsPer10.toFixed(1)),
      blockedStsPer10: Number(input.blockedStsPer10.toFixed(1)),
      blockedRowsPer10: Number(input.blockedRowsPer10.toFixed(1)),
      measuredAt: now,
    });
  }

  return repo.create({
    name,
    yarnNote: input.yarnNote.trim().slice(0, limits.yarnNote.max),
    swatchSizeCm: Math.round(input.swatchSizeCm),
    washed: input.washed,
    stsPer10: Number(input.stsPer10.toFixed(1)),
    rowsPer10: Number(input.rowsPer10.toFixed(1)),
    blockedStsPer10: Number(input.blockedStsPer10.toFixed(1)),
    blockedRowsPer10: Number(input.blockedRowsPer10.toFixed(1)),
    measuredAt: now,
    ownerSub: user.sub,
    ownerName: user.displayName.slice(0, limits.ownerName.max),
  });
}

export async function deleteSwatch(store: DataStore<Schema>, user: Person, id: string): Promise<void> {
  const repo = store.repo('Swatch');
  const existing = await repo.get(id);
  if (!existing) return;
  if (existing.ownerSub !== user.sub) {
    throw new PermissionError('Only the swatch owner can delete this swatch.');
  }
  const plans = await store.repo('SweaterPlan').list();
  if (plans.some((p) => p.swatchId === id)) {
    throw new RuleError('This swatch is linked to a sweater plan. Reassign or delete that plan first.');
  }
  await repo.remove(id);
}

export interface SavePlanInput {
  id?: string;
  name: string;
  swatchId: string;
  bustCm: number;
  targetChestCm: number;
  bodyLengthCm: number;
  sleeveLengthCm: number;
  upperArmCm: number;
  wristCm: number;
  repeatSts: number;
}

export async function savePlan(
  store: DataStore<Schema>,
  user: Person,
  input: SavePlanInput,
): Promise<SweaterPlan> {
  const name = input.name.trim();
  if (name.length < limits.name.min || name.length > limits.name.max) {
    throw new RuleError(`Plan name must be ${limits.name.min}–${limits.name.max} characters.`);
  }
  if (!input.swatchId) throw new RuleError('Choose a swatch for this plan.');
  if (input.targetChestCm < 50 || input.targetChestCm > 200) {
    throw new RuleError('Target chest must be between 50 and 200 cm.');
  }
  if (input.repeatSts < 1 || input.repeatSts > 60) {
    throw new RuleError('Motif repeat must be between 1 and 60 stitches.');
  }
  if (input.upperArmCm < input.wristCm) {
    throw new RuleError('Upper arm measurement must be at least as wide as wrist measurement.');
  }

  const repo = store.repo('SweaterPlan');
  const now = new Date().toISOString();
  if (input.id) {
    const existing = await repo.get(input.id);
    if (!existing) throw new RuleError('Plan not found.');
    if (existing.ownerSub !== user.sub) {
      throw new PermissionError('Only the plan owner can edit measurements.');
    }
    return repo.update(input.id, {
      name,
      swatchId: input.swatchId,
      bustCm: Math.round(input.bustCm),
      targetChestCm: Math.round(input.targetChestCm),
      bodyLengthCm: Math.round(input.bodyLengthCm),
      sleeveLengthCm: Math.round(input.sleeveLengthCm),
      upperArmCm: Math.round(input.upperArmCm),
      wristCm: Math.round(input.wristCm),
      repeatSts: Math.round(input.repeatSts),
      status: 'draft',
      checkedBySub: null,
    });
  }

  return repo.create({
    name,
    swatchId: input.swatchId,
    bustCm: Math.round(input.bustCm),
    targetChestCm: Math.round(input.targetChestCm),
    bodyLengthCm: Math.round(input.bodyLengthCm),
    sleeveLengthCm: Math.round(input.sleeveLengthCm),
    upperArmCm: Math.round(input.upperArmCm),
    wristCm: Math.round(input.wristCm),
    repeatSts: Math.round(input.repeatSts),
    status: 'draft',
    checkedBySub: null,
    ownerSub: user.sub,
    ownerName: user.displayName.slice(0, limits.ownerName.max),
    createdAt: now,
  });
}

export async function deletePlan(store: DataStore<Schema>, user: Person, id: string): Promise<void> {
  const repo = store.repo('SweaterPlan');
  const existing = await repo.get(id);
  if (!existing) return;
  if (existing.ownerSub !== user.sub) {
    throw new PermissionError('Only the plan owner can delete this plan.');
  }
  const recRepo = store.repo('BlockingRecord');
  const records = await recRepo.list();
  for (const r of records.filter((rec) => rec.planId === id)) {
    await recRepo.remove(r.id);
  }
  await repo.remove(id);
}

export interface RecordBlockingInput {
  planId: string;
  stage: BlockingStage;
  chestCm: number;
  lengthCm: number;
  sleeveCm: number;
  note?: string;
}

export async function recordBlocking(
  store: DataStore<Schema>,
  user: Person,
  input: RecordBlockingInput,
): Promise<BlockingRecord> {
  const plan = await store.repo('SweaterPlan').get(input.planId);
  if (!plan) throw new RuleError('Sweater plan not found.');
  if (plan.ownerSub !== user.sub) {
    throw new PermissionError('Only the plan owner can log blocking records.');
  }
  if (input.chestCm <= 0 || input.lengthCm <= 0 || input.sleeveCm <= 0) {
    throw new RuleError('Measurements must be positive numbers.');
  }
  return store.repo('BlockingRecord').create({
    planId: input.planId,
    stage: input.stage,
    chestCm: Number(input.chestCm.toFixed(1)),
    lengthCm: Number(input.lengthCm.toFixed(1)),
    sleeveCm: Number(input.sleeveCm.toFixed(1)),
    recordedAt: new Date().toISOString(),
    note: input.note?.trim() ? input.note.trim().slice(0, limits.note.max) : null,
    ownerSub: plan.ownerSub,
  });
}

export async function deleteBlockingRecord(
  store: DataStore<Schema>,
  user: Person,
  id: string,
): Promise<void> {
  const repo = store.repo('BlockingRecord');
  const existing = await repo.get(id);
  if (!existing) return;
  if (existing.ownerSub !== user.sub) {
    throw new PermissionError('Only the plan owner can remove this blocking record.');
  }
  await repo.remove(id);
}

export async function markPlanChecked(
  store: DataStore<Schema>,
  checker: Person,
  planId: string,
): Promise<SweaterPlan> {
  const planRepo = store.repo('SweaterPlan');
  const plan = await planRepo.get(planId);
  if (!plan) throw new RuleError('Plan not found.');
  const swatch = await store.repo('Swatch').get(plan.swatchId);
  const isAdmin = checker.isAdmin === true;
  const gate = evaluateTechCheck(plan, swatch ?? undefined, checker.sub, isAdmin);
  if (!gate.eligible) {
    if (!isAdmin || plan.ownerSub === checker.sub) {
      throw new PermissionError(gate.reasons[0]);
    }
    throw new RuleError(gate.reasons[0]);
  }
  return planRepo.update(planId, {
    status: 'checked',
    checkedBySub: checker.sub,
  });
}
