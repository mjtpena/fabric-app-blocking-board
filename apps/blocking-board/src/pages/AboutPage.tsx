import { AppShell } from '@x10/shared/runtime';
import { Card, PageHeader, Section } from '@x10/shared/ui';

import { EASE_BANDS, MIN_SWATCH_CM, RED_CM, WARN_CM } from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="About Blocking Board"
          subtitle="Gauge, sizing & fit maths for knitters and pattern tech checkers"
        />

        <Section title="The problem">
          <Card className="p-4 text-sm leading-relaxed space-y-2">
            <p>
              Resizing sweater patterns by hand fails in predictable ways: cast-on counts do not divide cleanly by the
              motif repeat, sleeve increases bunch up unevenly, and finished garments bloom eight centimetres wider
              than planned because the swatch was measured dry before washing.
            </p>
            <p>
              Blocking Board computes stitch counts from your <strong>blocked</strong> gauge, spreads shaping changes
              evenly across rows, classifies ease, and plots target, predicted, and actual blocked outlines to true
              scale on a 1 cm felt blocking mat.
            </p>
          </Card>
        </Section>

        <Section title="Rules & thresholds">
          <Card className="p-4 text-sm space-y-2">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Stitch counts:</strong> cast-on uses blocked stitches per 10 cm, rounded to the nearest
                multiple of the motif repeat.
              </li>
              <li>
                <strong>Even shaping:</strong> <code>spreadChanges(k, r)</code> distributes <em>k</em> changes across{' '}
                <em>r</em> rows using gaps of <code>floor(r/k)</code> and <code>floor(r/k) + 1</code> summing to
                exactly <em>r</em>.
              </li>
              <li>
                <strong>Ease bands:</strong> Negative (&lt; 0 cm), Close ({EASE_BANDS.close.min}–{EASE_BANDS.close.max}{' '}
                cm), Classic ({EASE_BANDS.classic.min}–{EASE_BANDS.classic.max} cm), Loose ({EASE_BANDS.loose.min}–
                {EASE_BANDS.loose.max} cm), Oversized (≥ {EASE_BANDS.oversized.min} cm).
              </li>
              <li>
                <strong>Deviation alerts:</strong> amber above ±{WARN_CM} cm, red above ±{RED_CM} cm. Recorded blocking
                measurements replace predictions for that stage.
              </li>
              <li>
                <strong>Tech check gate:</strong> requires a washed swatch at least {MIN_SWATCH_CM} cm across, a
                resolvable sleeve schedule, and an admin checker who is not the plan owner.
              </li>
            </ul>
          </Card>
        </Section>

        <Section title="Scope note">
          <Card className="p-4 text-xs text-muted leading-relaxed">
            Blocking Board supports hand-knitting fit calculations and independent tech-checking workflows. It is a
            sizing aid and does not replace physical swatching or professional garment engineering.
          </Card>
        </Section>
      </div>
    </AppShell>
  );
}
