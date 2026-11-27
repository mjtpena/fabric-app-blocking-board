import { date, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type PlanStatus = 'draft' | 'checked';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub', 'createdAt'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class SweaterPlan {
  @uuid()
  id!: string;

  @text({ min: 3, max: 80 })
  name!: string;

  @uuid()
  swatchId!: string;

  @int()
  bustCm!: number;

  @int()
  targetChestCm!: number;

  @int()
  bodyLengthCm!: number;

  @int()
  sleeveLengthCm!: number;

  @int()
  upperArmCm!: number;

  @int()
  wristCm!: number;

  @int()
  repeatSts!: number;

  @set('draft', 'checked')
  status!: PlanStatus;

  @text({ max: 100, optional: true })
  checkedBySub?: string;

  @text({ max: 100 })
  ownerSub!: string;

  @text({ max: 100 })
  ownerName!: string;

  @date()
  createdAt!: Date;
}
