import { useCallback, useMemo, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Card,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { Schema, SweaterPlan } from '../model';
import { EASE_BANDS } from '../domain/config';
import { computePlanMaths } from '../domain/rules';
import { deletePlan, loadBoardData, savePlan } from '../domain/store';

interface PlanDraft {
  id?: string;
  name: string;
  swatchId: string;
  bustCm: string;
  targetChestCm: string;
  bodyLengthCm: string;
  sleeveLengthCm: string;
  upperArmCm: string;
  wristCm: string;
  repeatSts: string;
}

const EMPTY_DRAFT: PlanDraft = {
  name: '',
  swatchId: '',
  bustCm: '100',
  targetChestCm: '110',
  bodyLengthCm: '62',
  sleeveLengthCm: '48',
  upperArmCm: '38',
  wristCm: '22',
  repeatSts: '8',
};

export function PinsPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadBoardData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const [draft, setDraft] = useState<PlanDraft>(EMPTY_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const swatches = state.data?.swatches ?? [];
  const plans = state.data?.plans ?? [];
  const records = state.data?.records ?? [];

  const activeSwatchId = draft.swatchId || swatches[0]?.id || '';
  const activeSwatch = swatches.find((s) => s.id === activeSwatchId);

  const previewMaths = useMemo(() => {
    if (!activeSwatch) return null;
    const mockPlan: SweaterPlan = {
      id: 'preview',
      name: draft.name || 'Draft',
      swatchId: activeSwatch.id,
      bustCm: Number(draft.bustCm) || 96,
      targetChestCm: Number(draft.targetChestCm) || 106,
      bodyLengthCm: Number(draft.bodyLengthCm) || 60,
      sleeveLengthCm: Number(draft.sleeveLengthCm) || 46,
      upperArmCm: Number(draft.upperArmCm) || 36,
      wristCm: Number(draft.wristCm) || 21,
      repeatSts: Number(draft.repeatSts) || 8,
      status: 'draft',
      checkedBySub: null,
      ownerSub: me.sub,
      ownerName: me.displayName,
      createdAt: new Date().toISOString(),
    };
    return computePlanMaths(mockPlan, activeSwatch);
  }, [activeSwatch, draft, me]);

  const handleEdit = (p: SweaterPlan) => {
    setError(null);
    setDraft({
      id: p.id,
      name: p.name,
      swatchId: p.swatchId,
      bustCm: String(p.bustCm),
      targetChestCm: String(p.targetChestCm),
      bodyLengthCm: String(p.bodyLengthCm),
      sleeveLengthCm: String(p.sleeveLengthCm),
      upperArmCm: String(p.upperArmCm),
      wristCm: String(p.wristCm),
      repeatSts: String(p.repeatSts),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await savePlan(store, me, {
        id: draft.id,
        name: draft.name,
        swatchId: activeSwatchId,
        bustCm: Number(draft.bustCm),
        targetChestCm: Number(draft.targetChestCm),
        bodyLengthCm: Number(draft.bodyLengthCm),
        sleeveLengthCm: Number(draft.sleeveLengthCm),
        upperArmCm: Number(draft.upperArmCm),
        wristCm: Number(draft.wristCm),
        repeatSts: Number(draft.repeatSts),
      });
      setDraft(EMPTY_DRAFT);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deletePlan(store, me, id);
      if (draft.id === id) setDraft(EMPTY_DRAFT);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Pins"
          subtitle="Target measurements, motif repeats, and live fit maths"
          actions={
            draft.id ? (
              <Button variant="ghost" onClick={() => setDraft(EMPTY_DRAFT)}>
                Cancel edit
              </Button>
            ) : undefined
          }
        />

        <DataState state={state}>
          {() => (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5 p-4 md:p-5 space-y-4">
                <div className="text-sm font-medium">{draft.id ? 'Edit sweater plan' : 'Pin a new sweater plan'}</div>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <Field htmlFor="plan-name" label="Plan name" required>
                    <Input
                      id="plan-name"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      placeholder="e.g. Winter Yoke Pullover"
                      required
                    />
                  </Field>
                  <Field htmlFor="plan-swatch" label="Swatch (blocked gauge)" required>
                    <Select
                      id="plan-swatch"
                      value={activeSwatchId}
                      onChange={(e) => setDraft({ ...draft, swatchId: e.target.value })}
                    >
                      {swatches.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.blockedStsPer10} sts × {s.blockedRowsPer10} rows{s.washed ? '' : ' · unwashed'})
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field htmlFor="plan-bust" label="Wearer bust (cm)">
                      <Input
                        id="plan-bust"
                        type="number"
                        value={draft.bustCm}
                        onChange={(e) => setDraft({ ...draft, bustCm: e.target.value })}
                        required
                      />
                    </Field>
                    <Field htmlFor="plan-chest" label="Target chest (cm)">
                      <Input
                        id="plan-chest"
                        type="number"
                        value={draft.targetChestCm}
                        onChange={(e) => setDraft({ ...draft, targetChestCm: e.target.value })}
                        required
                      />
                    </Field>
                    <Field htmlFor="plan-body" label="Body length (cm)">
                      <Input
                        id="plan-body"
                        type="number"
                        value={draft.bodyLengthCm}
                        onChange={(e) => setDraft({ ...draft, bodyLengthCm: e.target.value })}
                        required
                      />
                    </Field>
                    <Field htmlFor="plan-sleeve" label="Sleeve length (cm)">
                      <Input
                        id="plan-sleeve"
                        type="number"
                        value={draft.sleeveLengthCm}
                        onChange={(e) => setDraft({ ...draft, sleeveLengthCm: e.target.value })}
                        required
                      />
                    </Field>
                    <Field htmlFor="plan-arm" label="Upper arm (cm)">
                      <Input
                        id="plan-arm"
                        type="number"
                        value={draft.upperArmCm}
                        onChange={(e) => setDraft({ ...draft, upperArmCm: e.target.value })}
                        required
                      />
                    </Field>
                    <Field htmlFor="plan-wrist" label="Wrist (cm)">
                      <Input
                        id="plan-wrist"
                        type="number"
                        value={draft.wristCm}
                        onChange={(e) => setDraft({ ...draft, wristCm: e.target.value })}
                        required
                      />
                    </Field>
                  </div>
                  <Field htmlFor="plan-repeat" label="Motif repeat (stitches)">
                    <Input
                      id="plan-repeat"
                      type="number"
                      min={1}
                      max={60}
                      value={draft.repeatSts}
                      onChange={(e) => setDraft({ ...draft, repeatSts: e.target.value })}
                      required
                    />
                  </Field>

                  {previewMaths && (
                    <div className="pt-2 border-t border-border">
                      <StatStrip>
                        <Stat label="Cast-on" value={`${previewMaths.castOnSts} sts`} />
                        <Stat label="Predicted" value={`${previewMaths.predictedChestCm} cm`} />
                        <Stat
                          label="Ease"
                          value={`${previewMaths.easeCm >= 0 ? '+' : ''}${previewMaths.easeCm} cm`}
                          hint={EASE_BANDS[previewMaths.easeBand].label}
                        />
                      </StatStrip>
                    </div>
                  )}

                  {error && <InlineError error={error} />}

                  <Button type="submit" variant="primary" disabled={saving || swatches.length === 0} className="w-full">
                    {saving ? 'Saving…' : draft.id ? 'Update plan' : 'Save plan'}
                  </Button>
                </form>
              </Card>

              <div className="lg:col-span-7 space-y-4">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Plan</Th>
                        <Th numeric>Cast-on</Th>
                        <Th numeric>Predicted</Th>
                        <Th numeric>Deviation</Th>
                        <Th>Ease</Th>
                        <Th>Actions</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {plans.map((p) => {
                        const sw = swatches.find((s) => s.id === p.swatchId);
                        if (!sw) return null;
                        const recs = records.filter((r) => r.planId === p.id);
                        const m = computePlanMaths(p, sw, recs);
                        const isOwner = p.ownerSub === me.sub;
                        return (
                          <Tr key={p.id}>
                            <Td>
                              <div className="font-medium">{p.name}</div>
                              <div className="text-xs text-muted">{p.ownerName}</div>
                            </Td>
                            <Td numeric>{m.castOnSts}</Td>
                            <Td numeric>{m.effectiveChestCm} cm</Td>
                            <Td numeric>
                              <Badge tone={m.severity === 'bad' ? 'bad' : m.severity === 'warn' ? 'warn' : 'ok'}>
                                {m.deviationCm >= 0 ? '+' : ''}
                                {m.deviationCm} cm
                              </Badge>
                            </Td>
                            <Td>{EASE_BANDS[m.easeBand].label}</Td>
                            <Td>
                              {isOwner ? (
                                <div className="flex items-center gap-1.5">
                                  <Button size="sm" variant="ghost" onClick={() => handleEdit(p)}>
                                    Edit
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={() => handleDelete(p.id)}>
                                    Delete
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-xs text-muted">Read-only</span>
                              )}
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            </div>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
