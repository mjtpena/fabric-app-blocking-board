import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Blocking Board: Gauge, sizing & fit maths',
  persona: 'demo-checker',
  scenes: [
    {
      id: 'hook',
      say: [
        'Winter sweaters often come off the blocking mat eight centimetres wider than planned because swatches were measured dry.',
        'Blocking Board puts every sweater plan to true scale on a one-centimetre felt mat using your blocked gauge.',
      ],
      async run(h) {
        await h.goto('/', 'demo-checker');
        await h.pause(2000);
      },
    },
    {
      id: 'lenses',
      say: [
        'Each stitch texture inside the silhouette scales directly to the blocked gauge, so looser yarns show bigger stitches.',
        'Switching to the Stitch Counts lens overlays cast-on stitches rounded to the motif repeat and the sleeve shaping schedule.',
        'The Ease Band lens compares the finished garment against the wearer bust measurement.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('button', { name: /Stitch Counts/i }));
        await h.pause(1500);
        await h.click(h.page.getByRole('button', { name: /Ease Band/i }));
        await h.pause(1500);
        await h.click(h.page.getByRole('button', { name: /Target vs Predicted/i }));
        await h.pause(1000);
      },
    },
    {
      id: 'today-focus',
      say: [
        'The bench queue flags plans more than two centimetres off target, unwashed swatches, and uneven sleeve schedules.',
        'Selecting Driftwood Raglan focuses the mat on a five-centimetre red deviation where alpaca bloomed after washing.',
      ],
      async run(h) {
        await h.click(h.page.getByText(/Driftwood Raglan: \+5 cm off/i).first());
        await h.pause(1800);
      },
    },
    {
      id: 'list-view',
      say: [
        'Switching to the list view shows the same seven plans with cast-on counts, predicted widths, and deviation badges.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('button', { name: /List/i }));
        await h.pause(1500);
        await h.click(h.page.getByRole('button', { name: /Mat/i }));
        await h.pause(1000);
      },
    },
    {
      id: 'schedule-slip',
      say: [
        'The Schedule Slip tool prints the exact cast-on count and distributes sleeve increases evenly across the available rows.',
        'No manual rounding or bunched-up shaping.',
      ],
      async run(h) {
        await h.goto('/schedule', 'demo-checker');
        await h.pause(2000);
      },
    },
    {
      id: 'tech-check',
      say: [
        'In Tech Check, an unwashed swatch blocks sign-off, and a pattern checker cannot approve their own plan.',
        'Fjord Fisherman passes all five gates, so the checker can mark it tech-checked with one click.',
        'Built on Microsoft Fabric Apps, Blocking Board keeps swatch maths, blocking logs, and tech checks in one place.',
      ],
      async run(h) {
        await h.goto('/check', 'demo-checker');
        await h.pause(1200);
        const row = h.page.getByTestId('tech-row-fjord-fisherman');
        await h.click(row.getByRole('button', { name: /Mark checked/i }));
        await h.pause(2000);
      },
    },
  ],
};
