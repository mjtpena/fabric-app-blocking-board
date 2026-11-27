import { useCallback, useMemo, useState } from 'react';
import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Card,
  DataState,
  Field,
  PageHeader,
  Select,
  Stat,
  StatStrip,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { EASE_BANDS } from '../domain/config';
import { computePlanMaths } from '../domain/rules';
import { loadBoardData } from '../domain/store';

export function SchedulePage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadBoardData(store), [store]);
  const state = useAsync(load, [load]);

  const plans = state.data?.plans ?? [];
  const swatches = state.data?.swatches ?? [];
  const records = state.data?.records ?? [];

  const [planId, setPlanId] = useState<string>('');
  const activePlan = plans.find((p) => p.id === planId) ?? plans[0];
  const activeSwatch = swatches.find((s) => s.id === activePlan?.swatchId);

  const maths = useMemo(() => {
    if (!activePlan || !activeSwatch) return null;
    const recs = records.filter((r) => r.planId === activePlan.id);
    return computePlanMaths(activePlan, activeSwatch, recs);
  }, [activePlan, activeSwatch, records]);

  const rowMarks = useMemo(() => {
    if (!maths || !maths.sleeveSchedule.resolvable) return [];
    const marks: number[] = [];
    let row = 0;
    for (const g of maths.sleeveSchedule.gaps) {
      row += g;
      marks.push(row);
    }
    return marks;
  }, [maths]);

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Schedule Slip"
          subtitle="Printable cast-on and sleeve shaping schedule"
          actions={
            <Button variant="secondary" onClick={() => window.print()}>
              Print slip
            </Button>
          }
        />

        <DataState state={state} isEmpty={() => !activePlan}>
          {() =>
            activePlan && activeSwatch && maths ? (
              <div className="space-y-5">
                <div className="max-w-sm print:hidden">
                  <Field htmlFor="sched-plan" label="Sweater plan">
                    <Select id="sched-plan" value={activePlan.id} onChange={(e) => setPlanId(e.target.value)}>
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Card className="p-5 md:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <h2 className="text-lg font-semibold">{activePlan.name}</h2>
                      <div className="text-xs text-muted">
                        Swatch: {activeSwatch.name} · Blocked gauge {activeSwatch.blockedStsPer10} sts ×{' '}
                        {activeSwatch.blockedRowsPer10} rows / 10 cm
                      </div>
                    </div>
                    <Badge tone={activePlan.status === 'checked' ? 'ok' : 'neutral'}>
                      {activePlan.status === 'checked' ? 'Tech-checked' : 'Draft'}
                    </Badge>
                  </div>

                  <StatStrip>
                    <Stat label="Cast-on" value={`${maths.castOnSts} sts`} hint={`Multiple of ${activePlan.repeatSts}`} />
                    <Stat label="Body rows" value={`${maths.bodyRows}`} hint={`${activePlan.bodyLengthCm} cm`} />
                    <Stat label="Sleeve rows" value={`${maths.sleeveRows}`} hint={`${activePlan.sleeveLengthCm} cm`} />
                    <Stat
                      label="Ease"
                      value={`${maths.easeCm >= 0 ? '+' : ''}${maths.easeCm} cm`}
                      hint={EASE_BANDS[maths.easeBand].label}
                    />
                  </StatStrip>

                  <div className="space-y-2 pt-2 border-t border-border">
                    <div className="text-xs font-medium uppercase tracking-wider text-muted">
                      Sleeve shaping ({maths.upperArmSts} sts → {maths.wristSts} sts, {maths.sleeveChangesPerSide}{' '}
                      changes per side)
                    </div>
                    <div className="font-mono text-sm font-medium" data-testid="schedule-text">
                      {maths.sleeveSchedule.text}
                    </div>
                    {rowMarks.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {rowMarks.map((row, idx) => (
                          <span
                            key={idx}
                            className="font-mono text-xs px-2 py-1 rounded border border-border bg-surface-2"
                          >
                            #{idx + 1} · R{row}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}
