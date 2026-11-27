import { boolean, date, decimal, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Swatch {
  @uuid()
  id!: string;

  @text({ min: 3, max: 80 })
  name!: string;

  @text({ max: 100 })
  yarnNote!: string;

  @int()
  swatchSizeCm!: number;

  @boolean()
  washed!: boolean;

  @decimal()
  stsPer10!: number;

  @decimal()
  rowsPer10!: number;

  @decimal()
  blockedStsPer10!: number;

  @decimal()
  blockedRowsPer10!: number;

  @date()
  measuredAt!: Date;

  @text({ max: 100 })
  ownerSub!: string;

  @text({ max: 100 })
  ownerName!: string;
}
