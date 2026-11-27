import { useCallback, useState } from 'react';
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
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { BlockingStage, Schema } from '../model';
import { classifyDeviation } from '../domain/rules';
import { deleteBlockingRecord, loadBoardData, recordBlocking } from '../domain/store';

const STAGE_LABEL: Record<BlockingStage, string> = {
  cast_on: 'Cast-on (dry)',
  post_wash: 'Post-wash (wet)',
  blocked_final: 'Blocked final',
};

export function SteamPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadBoardData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const plans = state.data?.plans ?? [];
  const records = state.data?.records ?? [];
  const ownedPlans = plans.filter((p) => p.ownerSub === me.sub);

  const [planId, setPlanId] = useState('');
  const [stage, setStage] = useState<BlockingStage>('post_wash');
  const [chestCm, setChestCm] = useState('109.5');
  const [lengthCm, setLengthCm] = useState('62.0');
  const [sleeveCm, setSleeveCm] = useState('48.0');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activePlanId = planId || ownedPlans[0]?.id || plans[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await recordBlocking(store, me, {
        planId: activePlanId,
        stage,
        chestCm: Number(chestCm),
        lengthCm: Number(lengthCm),
        sleeveCm: Number(sleeveCm),
        note,
      });
      setNote('');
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
      await deleteBlockingRecord(store, me, id);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Steam"
          subtitle="Log actual measurements across cast-on, post-wash, and final blocking"
        />

        <DataState state={state}>
          {() => (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-4 p-4 md:p-5 space-y-4">
                <div className="text-sm font-medium">Record measurement</div>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <Field htmlFor="steam-plan" label="Sweater plan" required>
                    <Select id="steam-plan" value={activePlanId} onChange={(e) => setPlanId(e.target.value)}>
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.ownerSub === me.sub ? '' : `(${p.ownerName})`}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field htmlFor="steam-stage" label="Stage" required>
                    <Select
                      id="steam-stage"
                      value={stage}
                      onChange={(e) => setStage(e.target.value as BlockingStage)}
                    >
                      <option value="cast_on">Cast-on (dry)</option>
                      <option value="post_wash">Post-wash (wet)</option>
                      <option value="blocked_final">Blocked final</option>
                    </Select>
                  </Field>
                  <div className="grid grid-cols-3 gap-2">
                    <Field htmlFor="steam-chest" label="Chest (cm)">
                      <Input
                        id="steam-chest"
                        type="number"
                        step="0.1"
                        value={chestCm}
                        onChange={(e) => setChestCm(e.target.value)}
                        required
                      />
                    </Field>
                    <Field htmlFor="steam-len" label="Length (cm)">
                      <Input
                        id="steam-len"
                        type="number"
                        step="0.1"
                        value={lengthCm}
                        onChange={(e) => setLengthCm(e.target.value)}
                        required
                      />
                    </Field>
                    <Field htmlFor="steam-slv" label="Sleeve (cm)">
                      <Input
                        id="steam-slv"
                        type="number"
                        step="0.1"
                        value={sleeveCm}
                        onChange={(e) => setSleeveCm(e.target.value)}
                        required
                      />
                    </Field>
                  </div>
                  <Field htmlFor="steam-note" label="Note">
                    <Input
                      id="steam-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Soak time, pin tension, wool bloom…"
                    />
                  </Field>

                  {error && <InlineError error={error} />}

                  <Button type="submit" variant="primary" disabled={saving || !activePlanId} className="w-full">
                    {saving ? 'Logging…' : 'Log measurement'}
                  </Button>
                </form>
              </Card>

              <div className="lg:col-span-8">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Plan</Th>
                        <Th>Stage</Th>
                        <Th numeric>Chest</Th>
                        <Th numeric>Delta</Th>
                        <Th numeric>Length</Th>
                        <Th numeric>Sleeve</Th>
                        <Th>Actions</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {records.map((r) => {
                        const plan = plans.find((p) => p.id === r.planId);
                        const dev = plan ? Number((r.chestCm - plan.targetChestCm).toFixed(1)) : 0;
                        const sev = classifyDeviation(dev);
                        return (
                          <Tr key={r.id}>
                            <Td>
                              <div className="font-medium">{plan?.name ?? 'Unknown'}</div>
                              {r.note && <div className="text-xs text-muted">{r.note}</div>}
                            </Td>
                            <Td>
                              <Badge tone={r.stage === 'blocked_final' ? 'ok' : 'neutral'}>
                                {STAGE_LABEL[r.stage]}
                              </Badge>
                            </Td>
                            <Td numeric>{r.chestCm} cm</Td>
                            <Td numeric>
                              <Badge tone={sev === 'bad' ? 'bad' : sev === 'warn' ? 'warn' : 'ok'}>
                                {dev >= 0 ? '+' : ''}
                                {dev} cm
                              </Badge>
                            </Td>
                            <Td numeric>{r.lengthCm} cm</Td>
                            <Td numeric>{r.sleeveCm} cm</Td>
                            <Td>
                              {r.ownerSub === me.sub ? (
                                <Button size="sm" variant="ghost" onClick={() => handleDelete(r.id)}>
                                  Remove
                                </Button>
                              ) : (
                                <span className="text-xs text-muted">—</span>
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
