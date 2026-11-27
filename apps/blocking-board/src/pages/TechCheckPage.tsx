import { useCallback, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  InlineError,
  PageHeader,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { computePlanMaths, evaluateTechCheck } from '../domain/rules';
import { loadBoardData, markPlanChecked } from '../domain/store';

export function TechCheckPage() {
  const { store, me, isAdmin } = useApp<Schema>();
  const load = useCallback(() => loadBoardData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const plans = state.data?.plans ?? [];
  const swatches = state.data?.swatches ?? [];
  const records = state.data?.records ?? [];

  const checkedCount = plans.filter((p) => p.status === 'checked').length;
  const readyCount = plans.filter((p) => {
    if (p.status === 'checked') return false;
    const sw = swatches.find((s) => s.id === p.swatchId);
    return evaluateTechCheck(p, sw, me.sub, isAdmin).eligible;
  }).length;

  const handleCheck = async (planId: string) => {
    setError(null);
    setBusyId(planId);
    try {
      await markPlanChecked(store, me, planId);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Tech Check"
          subtitle="Verify washed swatches, minimum size, resolvable sleeve shaping, and independent sign-off"
        />

        <DataState state={state}>
          {() => (
            <div className="space-y-6">
              <StatStrip>
                <Stat label="Checked" value={`${checkedCount} / ${plans.length}`} />
                <Stat label="Ready to check" value={String(readyCount)} />
                <Stat
                  label="Signed in as"
                  value={me.displayName}
                  hint={isAdmin ? 'Pattern Checker (Admin)' : 'Non-checker'}
                />
              </StatStrip>

              {error && <InlineError error={error} />}

              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Plan</Th>
                      <Th>Swatch</Th>
                      <Th numeric>Cast-on</Th>
                      <Th>Gate status</Th>
                      <Th>Action</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {plans.map((p) => {
                      const sw = swatches.find((s) => s.id === p.swatchId);
                      const recs = records.filter((r) => r.planId === p.id);
                      const maths = sw ? computePlanMaths(p, sw, recs) : null;
                      const gate = evaluateTechCheck(p, sw, me.sub, isAdmin);
                      return (
                        <Tr key={p.id} data-testid={`tech-row-${p.name.toLowerCase().replace(/\s+/g, '-')}`}>
                          <Td>
                            <div className="font-medium">{p.name}</div>
                            <div className="text-xs text-muted">Owner: {p.ownerName}</div>
                          </Td>
                          <Td>
                            <div>{sw?.name ?? 'Missing'}</div>
                            <div className="text-xs text-muted">
                              {sw ? `${sw.swatchSizeCm} cm · ${sw.washed ? 'Washed' : 'Unwashed'}` : '—'}
                            </div>
                          </Td>
                          <Td numeric>{maths ? `${maths.castOnSts} sts` : '—'}</Td>
                          <Td>
                            {p.status === 'checked' ? (
                              <Badge tone="ok">Tech-checked</Badge>
                            ) : gate.eligible ? (
                              <Badge tone="info">Ready</Badge>
                            ) : (
                              <div className="space-y-1">
                                <Badge tone="warn">Blocked</Badge>
                                <div className="text-xs text-muted">{gate.reasons[0]}</div>
                              </div>
                            )}
                          </Td>
                          <Td>
                            {p.status === 'checked' ? (
                              <span className="text-xs text-muted">Verified</span>
                            ) : (
                              <Button
                                size="sm"
                                variant={gate.eligible ? 'primary' : 'secondary'}
                                disabled={!gate.eligible || busyId === p.id}
                                onClick={() => handleCheck(p.id)}
                              >
                                {busyId === p.id ? 'Checking…' : 'Mark checked'}
                              </Button>
                            )}
                          </Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableWrap>
            </div>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
