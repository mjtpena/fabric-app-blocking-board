import { useCallback, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { Schema, Swatch } from '../model';
import { MIN_SWATCH_CM } from '../domain/config';
import { deleteSwatch, loadBoardData, saveSwatch } from '../domain/store';

interface SwatchDraft {
  id?: string;
  name: string;
  yarnNote: string;
  swatchSizeCm: string;
  washed: boolean;
  stsPer10: string;
  rowsPer10: string;
  blockedStsPer10: string;
  blockedRowsPer10: string;
}

const EMPTY: SwatchDraft = {
  name: '',
  yarnNote: '',
  swatchSizeCm: '12',
  washed: true,
  stsPer10: '18.5',
  rowsPer10: '24.0',
  blockedStsPer10: '17.5',
  blockedRowsPer10: '23.0',
};

export function RulerPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadBoardData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const [draft, setDraft] = useState<SwatchDraft>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const swatches = state.data?.swatches ?? [];

  const handleEdit = (s: Swatch) => {
    setError(null);
    setDraft({
      id: s.id,
      name: s.name,
      yarnNote: s.yarnNote,
      swatchSizeCm: String(s.swatchSizeCm),
      washed: s.washed,
      stsPer10: String(s.stsPer10),
      rowsPer10: String(s.rowsPer10),
      blockedStsPer10: String(s.blockedStsPer10),
      blockedRowsPer10: String(s.blockedRowsPer10),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await saveSwatch(store, me, {
        id: draft.id,
        name: draft.name,
        yarnNote: draft.yarnNote,
        swatchSizeCm: Number(draft.swatchSizeCm),
        washed: draft.washed,
        stsPer10: Number(draft.stsPer10),
        rowsPer10: Number(draft.rowsPer10),
        blockedStsPer10: Number(draft.blockedStsPer10),
        blockedRowsPer10: Number(draft.blockedRowsPer10),
      });
      setDraft(EMPTY);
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
      await deleteSwatch(store, me, id);
      if (draft.id === id) setDraft(EMPTY);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Swatch Ruler"
          subtitle="Dry and blocked gauge per 10 cm — cast-on counts always use blocked gauge"
          actions={
            draft.id ? (
              <Button variant="ghost" onClick={() => setDraft(EMPTY)}>
                Cancel edit
              </Button>
            ) : undefined
          }
        />

        <DataState state={state}>
          {() => (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5 p-4 md:p-5 space-y-4">
                <div className="text-sm font-medium">{draft.id ? 'Edit swatch' : 'Log a swatch'}</div>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <Field htmlFor="sw-name" label="Swatch name" required>
                    <Input
                      id="sw-name"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      placeholder="e.g. Nordic Highland DK"
                      required
                    />
                  </Field>
                  <Field htmlFor="sw-yarn" label="Yarn & needle note">
                    <Input
                      id="sw-yarn"
                      value={draft.yarnNote}
                      onChange={(e) => setDraft({ ...draft, yarnNote: e.target.value })}
                      placeholder="100% wool, 4.5 mm needles"
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field htmlFor="sw-size" label={`Swatch width (cm, min ${MIN_SWATCH_CM})`}>
                      <Input
                        id="sw-size"
                        type="number"
                        value={draft.swatchSizeCm}
                        onChange={(e) => setDraft({ ...draft, swatchSizeCm: e.target.value })}
                        required
                      />
                    </Field>
                    <div className="flex items-end pb-2">
                      <Checkbox
                        checked={draft.washed}
                        onChange={(checked) => setDraft({ ...draft, washed: checked })}
                        label="Washed & blocked"
                      />
                    </div>
                    <Field htmlFor="sw-dry-sts" label="Dry sts / 10 cm">
                      <Input
                        id="sw-dry-sts"
                        type="number"
                        step="0.5"
                        value={draft.stsPer10}
                        onChange={(e) => setDraft({ ...draft, stsPer10: e.target.value })}
                        required
                      />
                    </Field>
                    <Field htmlFor="sw-dry-rows" label="Dry rows / 10 cm">
                      <Input
                        id="sw-dry-rows"
                        type="number"
                        step="0.5"
                        value={draft.rowsPer10}
                        onChange={(e) => setDraft({ ...draft, rowsPer10: e.target.value })}
                        required
                      />
                    </Field>
                    <Field htmlFor="sw-blk-sts" label="Blocked sts / 10 cm">
                      <Input
                        id="sw-blk-sts"
                        type="number"
                        step="0.5"
                        value={draft.blockedStsPer10}
                        onChange={(e) => setDraft({ ...draft, blockedStsPer10: e.target.value })}
                        required
                      />
                    </Field>
                    <Field htmlFor="sw-blk-rows" label="Blocked rows / 10 cm">
                      <Input
                        id="sw-blk-rows"
                        type="number"
                        step="0.5"
                        value={draft.blockedRowsPer10}
                        onChange={(e) => setDraft({ ...draft, blockedRowsPer10: e.target.value })}
                        required
                      />
                    </Field>
                  </div>

                  {error && <InlineError error={error} />}

                  <Button type="submit" variant="primary" disabled={saving} className="w-full">
                    {saving ? 'Saving…' : draft.id ? 'Update swatch' : 'Save swatch'}
                  </Button>
                </form>
              </Card>

              <div className="lg:col-span-7">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Swatch</Th>
                        <Th numeric>Size</Th>
                        <Th numeric>Dry (s×r)</Th>
                        <Th numeric>Blocked (s×r)</Th>
                        <Th>Wash</Th>
                        <Th>Actions</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {swatches.map((s) => {
                        const isOwner = s.ownerSub === me.sub;
                        return (
                          <Tr key={s.id}>
                            <Td>
                              <div className="font-medium">{s.name}</div>
                              <div className="text-xs text-muted">{s.yarnNote}</div>
                            </Td>
                            <Td numeric>
                              <span className={s.swatchSizeCm < MIN_SWATCH_CM ? 'text-warn font-medium' : ''}>
                                {s.swatchSizeCm} cm
                              </span>
                            </Td>
                            <Td numeric>
                              {s.stsPer10} × {s.rowsPer10}
                            </Td>
                            <Td numeric>
                              {s.blockedStsPer10} × {s.blockedRowsPer10}
                            </Td>
                            <Td>
                              <Badge tone={s.washed ? 'ok' : 'warn'}>{s.washed ? 'Washed' : 'Unwashed'}</Badge>
                            </Td>
                            <Td>
                              {isOwner ? (
                                <div className="flex items-center gap-1.5">
                                  <Button size="sm" variant="ghost" onClick={() => handleEdit(s)}>
                                    Edit
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={() => handleDelete(s.id)}>
                                    Delete
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-xs text-muted">{s.ownerName}</span>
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
