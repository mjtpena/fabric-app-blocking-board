import { date, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type BlockingStage = 'cast_on' | 'post_wash' | 'blocked_final';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub', 'planId'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class BlockingRecord {
  @uuid()
  id!: string;

  @uuid()
  planId!: string;

  @set('cast_on', 'post_wash', 'blocked_final')
  stage!: BlockingStage;

  @decimal()
  chestCm!: number;

  @decimal()
  lengthCm!: number;

  @decimal()
  sleeveCm!: number;

  @date()
  recordedAt!: Date;

  @text({ max: 200, optional: true })
  note?: string;

  @text({ max: 100 })
  ownerSub!: string;
}
