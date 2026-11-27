/**
 * App data types and runtime entity definitions. Keep these in step with rayfin/data/*.ts.
 */
import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type PlanStatus = 'draft' | 'checked';
export type BlockingStage = 'cast_on' | 'post_wash' | 'blocked_final';

export const limits = {
  name: { min: 3, max: 80 },
  yarnNote: { max: 100 },
  note: { max: 200 },
  ownerName: { max: 100 },
} as const;

export interface Swatch {
  id: string;
  name: string;
  yarnNote: string;
  swatchSizeCm: number;
  washed: boolean;
  stsPer10: number;
  rowsPer10: number;
  blockedStsPer10: number;
  blockedRowsPer10: number;
  measuredAt: string;
  ownerSub: string;
  ownerName: string;
}

export interface SweaterPlan {
  id: string;
  name: string;
  swatchId: string;
  bustCm: number;
  targetChestCm: number;
  bodyLengthCm: number;
  sleeveLengthCm: number;
  upperArmCm: number;
  wristCm: number;
  repeatSts: number;
  status: PlanStatus;
  checkedBySub: string | null;
  ownerSub: string;
  ownerName: string;
  createdAt: string;
}

export interface BlockingRecord {
  id: string;
  planId: string;
  stage: BlockingStage;
  chestCm: number;
  lengthCm: number;
  sleeveCm: number;
  recordedAt: string;
  note: string | null;
  ownerSub: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Swatch: Swatch;
  SweaterPlan: SweaterPlan;
  BlockingRecord: BlockingRecord;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Swatch: {
    name: 'Swatch',
    fields: {
      id: 'uuid',
      name: 'text',
      yarnNote: 'text',
      swatchSizeCm: 'int',
      washed: 'bool',
      stsPer10: 'decimal',
      rowsPer10: 'decimal',
      blockedStsPer10: 'decimal',
      blockedRowsPer10: 'decimal',
      measuredAt: 'date',
      ownerSub: 'text',
      ownerName: 'text',
    },
  },
  SweaterPlan: {
    name: 'SweaterPlan',
    fields: {
      id: 'uuid',
      name: 'text',
      swatchId: 'uuid',
      bustCm: 'int',
      targetChestCm: 'int',
      bodyLengthCm: 'int',
      sleeveLengthCm: 'int',
      upperArmCm: 'int',
      wristCm: 'int',
      repeatSts: 'int',
      status: 'set',
      checkedBySub: 'text',
      ownerSub: 'text',
      ownerName: 'text',
      createdAt: 'date',
    },
  },
  BlockingRecord: {
    name: 'BlockingRecord',
    fields: {
      id: 'uuid',
      planId: 'uuid',
      stage: 'set',
      chestCm: 'decimal',
      lengthCm: 'decimal',
      sleeveCm: 'decimal',
      recordedAt: 'date',
      note: 'text',
      ownerSub: 'text',
    },
  },
};
