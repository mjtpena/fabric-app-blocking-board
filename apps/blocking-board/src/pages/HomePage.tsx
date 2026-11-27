import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { EASE_BANDS, WARN_CM } from '../domain/config';
import { computePlanMaths, evaluateTechCheck } from '../domain/rules';
import { loadBoardData } from '../domain/store';
import { BlockingMatSvg, type BoardLens } from '../stage/BlockingMatSvg';

const LENSES: Array<{ value: BoardLens; label: string; key: string }> = [
  { value: 'fit', label: 'Target vs Predicted', key: '1' },
  { value: 'ease', label: 'Ease Band', key: '2' },
  { value: 'stitches', label: 'Stitch Counts', key: '3' },
  { value: 'stage', label: 'Stage', key: '4' },
  { value: 'checks', label: 'Checks Passed', key: '5' },
];

type ViewRole = 'knitter' | 'checker';

export function HomePage() {
  const { store, me, isAdmin } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<BoardLens>('fit');
  const [viewAs, setViewAs] = useState<ViewRole>(isAdmin ? 'checker' : 'knitter');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const load = useCallback(() => loadBoardData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const data = state.data;

  const swatchById = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>['swatches'][number]>();
    if (!data) return map;
    for (const s of data.swatches) map.set(s.id, s);
    return map;
  }, [data]);

  const recordsByPlan = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>['records']>();
    if (!data) return map;
    for (const r of data.records) {
      const list = map.get(r.planId) ?? [];
      list.push(r);
      map.set(r.planId, list);
    }
    return map;
  }, [data]);

  const enriched = useMemo(() => {
    if (!data) return [];
    return data.plans
      .map((plan) => {
        const swatch = swatchById.get(plan.swatchId);
        if (!swatch) return null;
        const records = recordsByPlan.get(plan.id) ?? [];
        const maths = computePlanMaths(plan, swatch, records);
        const gate = evaluateTechCheck(plan, swatch, me.sub, viewAs === 'checker');
        return { plan, swatch, records, maths, gate };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [data, swatchById, recordsByPlan, me.sub, viewAs]);

  const active = useMemo(() => {
    if (enriched.length === 0) return null;
    if (selectedPlanId) {
      const found = enriched.find((e) => e.plan.id === selectedPlanId);
      if (found) return found;
    }
    return enriched[0];
  }, [enriched, selectedPlanId]);

  const todayItems = useMemo(() => {
    const items: Array<{
      id: string;
      planId: string;
      title: string;
      meta: string;
      severity: 'bad' | 'warn' | 'info' | 'ok';
    }> = [];

    for (const e of enriched) {
      if (Math.abs(e.maths.deviationCm) > WARN_CM) {
        const sign = e.maths.deviationCm > 0 ? '+' : '';
        items.push({
          id: `dev-${e.plan.id}`,
          planId: e.plan.id,
          title: `${e.plan.name}: ${sign}${e.maths.deviationCm} cm off`,
          meta: e.maths.severity === 'bad' ? 'Over 4 cm red threshold' : 'Over 2 cm amber threshold',
          severity: e.maths.severity === 'bad' ? 'bad' : 'warn',
        });
      }
      if (!e.swatch.washed) {
        items.push({
          id: `wash-${e.plan.id}`,
          planId: e.plan.id,
          title: `${e.swatch.name} unwashed`,
          meta: `Blocks tech check for ${e.plan.name}`,
          severity: 'warn',
        });
      }
      if (!e.maths.sleeveSchedule.even && e.maths.sleeveSchedule.resolvable) {
        items.push({
          id: `sleeve-${e.plan.id}`,
          planId: e.plan.id,
          title: `${e.plan.name}: uneven sleeve`,
          meta: e.maths.sleeveSchedule.text,
          severity: 'info',
        });
      }
      if (e.plan.status === 'draft' && e.swatch.washed) {
        items.push({
          id: `check-${e.plan.id}`,
          planId: e.plan.id,
          title: `${e.plan.name} awaiting check`,
          meta: `${e.maths.castOnSts} sts · ${EASE_BANDS[e.maths.easeBand].label} ease`,
          severity: 'info',
        });
      }
    }
    return items.slice(0, 5);
  }, [enriched]);

  useHotkeys({
    '1': () => setLens('fit'),
    '2': () => setLens('ease'),
    '3': () => setLens('stitches'),
    '4': () => setLens('stage'),
    '5': () => setLens('checks'),
    v: () => setViewAs((prev) => (prev === 'checker' ? 'knitter' : 'checker')),
  });

  const toggleCompare = (planId: string) => {
    setCompareIds((prev) =>
      prev.includes(planId) ? prev.filter((id) => id !== planId) : [...prev.slice(-2), planId],
    );
  };

  const legendItems = [
    { label: 'Target (thin solid)', color: 'var(--fg)' },
    { label: 'Predicted (dashed)', color: 'var(--accent-9)' },
    { label: 'Amber (> 2 cm off)', color: 'var(--warn)' },
    { label: 'Red (> 4 cm off)', color: 'var(--bad)' },
  ];

  const comparePlans = enriched
    .filter((e) => compareIds.includes(e.plan.id) && e.plan.id !== active?.plan.id)
    .map((e) => ({ plan: e.plan, swatch: e.swatch, records: e.records }));

  return (
    <AppShell immersive>
      <DataState state={state} isEmpty={() => enriched.length === 0}>
        {() =>
          active ? (
            <StagePage
              label="Blocking board"
              view={view}
              title={active.plan.name}
              meta={`${active.maths.castOnSts} sts cast-on · ${active.maths.effectiveChestCm} cm chest (${active.maths.deviationCm >= 0 ? '+' : ''}${active.maths.deviationCm} cm) · ${EASE_BANDS[active.maths.easeBand].label} ease`}
              breadcrumb={[
                { label: 'Blocking Board', onClick: () => setSelectedPlanId(enriched[0]?.plan.id ?? null) },
                { label: active.plan.name },
              ]}
              topRight={
                <div className="flex items-center gap-2">
                  <ViewToggle value={view} onChange={setView} stageLabel="Mat" glass={view === 'stage'} />
                  <Link to="/pins">
                    <Button size="sm" variant="primary">
                      New plan
                    </Button>
                  </Link>
                </div>
              }
              lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
              legend={<Legend title="Mat key" items={legendItems} collapsible />}
              bottomRight={
                <ViewAsSwitch
                  options={[
                    { value: 'knitter', label: 'Knitter' },
                    { value: 'checker', label: 'Checker' },
                  ]}
                  value={viewAs}
                  onChange={setViewAs}
                />
              }
              side={
                <div className="flex flex-col gap-4">
                  <TodayPanel
                    bare
                    title="Bench queue"
                    items={todayItems.map((t) => ({
                      id: t.id,
                      title: t.title,
                      meta: t.meta,
                      severity: t.severity,
                    }))}
                    activeId={todayItems.find((t) => t.planId === active.plan.id)?.id ?? null}
                    onSelect={(item) => {
                      const hit = todayItems.find((t) => t.id === item.id);
                      if (hit) setSelectedPlanId(hit.planId);
                    }}
                  />
                  <div className="border-t border-border pt-3">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-muted mb-2">
                      Plans on bench (click to focus)
                    </div>
                    <div className="flex flex-col gap-1">
                      {enriched.map((e) => {
                        const isSelected = e.plan.id === active.plan.id;
                        const isCmp = compareIds.includes(e.plan.id);
                        return (
                          <div
                            key={e.plan.id}
                            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-xs ${
                              isSelected ? 'bg-accent-3 text-accent-11 font-medium' : 'hover:bg-surface-2'
                            }`}
                          >
                            <button
                              type="button"
                              className="text-left truncate flex-1 cursor-pointer"
                              onClick={() => setSelectedPlanId(e.plan.id)}
                            >
                              {e.plan.name}
                            </button>
                            <button
                              type="button"
                              className={`text-[10px] px-1.5 py-0.5 rounded border cursor-pointer ${
                                isCmp
                                  ? 'border-accent-9 text-accent-11 bg-accent-3'
                                  : 'border-border text-muted hover:text-fg'
                              }`}
                              onClick={() => toggleCompare(e.plan.id)}
                              disabled={isSelected}
                              title="Stack outline on mat to compare"
                            >
                              {isCmp ? 'Stacked' : '+Stack'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              }
              sideCount={todayItems.length}
              stage={
                <div className="w-[calc(100%-var(--side-w,0px))] h-full flex items-center justify-center p-2 md:p-4">
                  <BlockingMatSvg
                    plan={active.plan}
                    swatch={active.swatch}
                    records={active.records}
                    comparePlans={comparePlans}
                    lens={lens}
                    checkerSub={me.sub}
                    checkerIsAdmin={viewAs === 'checker'}
                  />
                </div>
              }
              list={
                <div className="p-4 md:p-6 max-w-6xl mx-auto">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Plan</Th>
                          <Th>Swatch</Th>
                          <Th numeric>Cast-on</Th>
                          <Th numeric>Target</Th>
                          <Th numeric>Predicted / Actual</Th>
                          <Th numeric>Deviation</Th>
                          <Th>Ease</Th>
                          <Th>Status</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {enriched.map(({ plan, swatch, maths }) => (
                          <Tr
                            key={plan.id}
                            onClick={() => {
                              setSelectedPlanId(plan.id);
                              setView('stage');
                            }}
                            className="cursor-pointer"
                          >
                            <Td className="font-medium">{plan.name}</Td>
                            <Td>
                              <span className="text-muted">{swatch.name}</span>
                              {!swatch.washed && (
                                <span className="ml-2">
                                  <Badge tone="warn">Unwashed</Badge>
                                </span>
                              )}
                            </Td>
                            <Td numeric>{maths.castOnSts} sts</Td>
                            <Td numeric>{plan.targetChestCm} cm</Td>
                            <Td numeric>{maths.effectiveChestCm} cm</Td>
                            <Td numeric>
                              <Badge
                                tone={
                                  maths.severity === 'bad'
                                    ? 'bad'
                                    : maths.severity === 'warn'
                                      ? 'warn'
                                      : 'ok'
                                }
                              >
                                {maths.deviationCm >= 0 ? '+' : ''}
                                {maths.deviationCm} cm
                              </Badge>
                            </Td>
                            <Td>
                              {EASE_BANDS[maths.easeBand].label} ({maths.easeCm >= 0 ? '+' : ''}
                              {maths.easeCm} cm)
                            </Td>
                            <Td>
                              <Badge tone={plan.status === 'checked' ? 'ok' : 'neutral'}>
                                {plan.status === 'checked' ? 'Checked' : 'Draft'}
                              </Badge>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </div>
              }
            />
          ) : null
        }
      </DataState>
    </AppShell>
  );
}
