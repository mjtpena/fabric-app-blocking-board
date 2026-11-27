import { useId } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import type { BlockingRecord, Swatch, SweaterPlan } from '../model';
import { EASE_BANDS, type EaseBand } from '../domain/config';
import { computePlanMaths, evaluateTechCheck, type PlanMaths } from '../domain/rules';

export type BoardLens = 'fit' | 'ease' | 'stitches' | 'stage' | 'checks';

export interface BlockingMatProps {
  plan: SweaterPlan;
  swatch: Swatch;
  records: BlockingRecord[];
  comparePlans?: Array<{ plan: SweaterPlan; swatch: Swatch; records: BlockingRecord[] }>;
  lens: BoardLens;
  checkerSub: string;
  checkerIsAdmin: boolean;
  onSelectPlan?: (planId: string) => void;
}

const SCALE = 5; // 5 SVG units = 1 cm
const CX = 390; // centre X of sweater on 780×500 mat
const TOP_Y = 78; // shoulder top Y

interface SweaterGeom {
  halfBody: number;
  bodyH: number;
  sleeveLen: number;
  armHalf: number;
  wristHalf: number;
  neckHalf: number;
  path: string;
  pins: Array<{ x: number; y: number; label: string }>;
}

function buildSweaterGeom(
  chestCm: number,
  bodyLengthCm: number,
  sleeveLengthCm: number,
  upperArmCm: number,
  wristCm: number,
): SweaterGeom {
  const halfBody = (chestCm / 4) * SCALE; // flat front width is chest/2, so half-width is chest/4
  const bodyH = bodyLengthCm * SCALE;
  const sleeveLen = sleeveLengthCm * SCALE;
  const armHalf = (upperArmCm / 2) * SCALE;
  const wristHalf = (wristCm / 2) * SCALE;
  const neckHalf = Math.min(halfBody * 0.34, 44);
  const neckDrop = 16;
  const shoulderDrop = 10;

  // Sleeve angle ~24 deg downward from horizontal
  const cos = 0.91;
  const sin = 0.41;

  const shLX = CX - halfBody;
  const shLY = TOP_Y + shoulderDrop;
  const shRX = CX + halfBody;
  const shRY = TOP_Y + shoulderDrop;

  const cuffTopLX = shLX - sleeveLen * cos;
  const cuffTopLY = shLY + sleeveLen * sin;
  const cuffBotLX = cuffTopLX + wristHalf * sin;
  const cuffBotLY = cuffTopLY + wristHalf * cos;

  const underarmLX = shLX;
  const underarmLY = shLY + armHalf;

  const hemLX = shLX;
  const hemY = TOP_Y + bodyH;
  const hemRX = shRX;

  const underarmRX = shRX;
  const underarmRY = shRY + armHalf;

  const cuffTopRX = shRX + sleeveLen * cos;
  const cuffTopRY = shRY + sleeveLen * sin;
  const cuffBotRX = cuffTopRX - wristHalf * sin;
  const cuffBotRY = cuffTopRY + wristHalf * cos;

  const path = [
    `M ${CX - neckHalf} ${TOP_Y}`,
    `Q ${CX} ${TOP_Y + neckDrop} ${CX + neckHalf} ${TOP_Y}`,
    `L ${shRX} ${shRY}`,
    `L ${cuffTopRX.toFixed(1)} ${cuffTopRY.toFixed(1)}`,
    `L ${cuffBotRX.toFixed(1)} ${cuffBotRY.toFixed(1)}`,
    `L ${underarmRX} ${underarmRY}`,
    `L ${hemRX} ${hemY}`,
    `L ${hemLX} ${hemY}`,
    `L ${underarmLX} ${underarmLY}`,
    `L ${cuffBotLX.toFixed(1)} ${cuffBotLY.toFixed(1)}`,
    `L ${cuffTopLX.toFixed(1)} ${cuffTopLY.toFixed(1)}`,
    `L ${shLX} ${shLY}`,
    'Z',
  ].join(' ');

  const pins = [
    { x: shLX, y: shLY, label: 'L shoulder' },
    { x: shRX, y: shRY, label: 'R shoulder' },
    { x: cuffTopLX, y: cuffTopLY, label: 'L cuff' },
    { x: cuffTopRX, y: cuffTopRY, label: 'R cuff' },
    { x: underarmLX, y: underarmLY, label: 'L underarm' },
    { x: underarmRX, y: underarmRY, label: 'R underarm' },
    { x: hemLX, y: hemY, label: 'L hem' },
    { x: hemRX, y: hemY, label: 'R hem' },
  ];

  return { halfBody, bodyH, sleeveLen, armHalf, wristHalf, neckHalf, path, pins };
}

function severityColor(
  severity: PlanMaths['severity'],
  colors: ReturnType<typeof useThemeColors>,
): string {
  if (severity === 'bad') return colors.bad;
  if (severity === 'warn') return colors.warn;
  return colors.accent[8] ?? colors.info;
}

function easeColor(band: EaseBand, colors: ReturnType<typeof useThemeColors>): string {
  switch (band) {
    case 'negative':
      return colors.bad;
    case 'close':
      return colors.info;
    case 'classic':
      return colors.ok;
    case 'loose':
      return colors.warn;
    case 'oversized':
      return colors.accent[8] ?? colors.info;
  }
}

export function BlockingMatSvg({
  plan,
  swatch,
  records,
  comparePlans = [],
  lens,
  checkerSub,
  checkerIsAdmin,
}: BlockingMatProps) {
  const uid = useId().replace(/:/g, '');
  const colors = useThemeColors();
  const isDark = colors.dark;
  const fgColor = isDark ? '#e8eceb' : '#1e2926';
  const borderColor = isDark ? '#32413d' : '#cbd5d0';
  const accentColor = colors.accent[8] ?? colors.info;

  const maths = computePlanMaths(plan, swatch, records);
  const gate = evaluateTechCheck(plan, swatch, checkerSub, checkerIsAdmin);

  const targetGeom = buildSweaterGeom(
    plan.targetChestCm,
    plan.bodyLengthCm,
    plan.sleeveLengthCm,
    plan.upperArmCm,
    plan.wristCm,
  );
  const predictedGeom = buildSweaterGeom(
    maths.predictedChestCm,
    maths.predictedLengthCm,
    maths.predictedSleeveCm,
    plan.upperArmCm,
    plan.wristCm,
  );
  const recordedGeom = maths.latestStage
    ? buildSweaterGeom(
        maths.effectiveChestCm,
        maths.effectiveLengthCm,
        maths.effectiveSleeveCm,
        plan.upperArmCm,
        plan.wristCm,
      )
    : null;
  const bustGeom = buildSweaterGeom(
    plan.bustCm,
    plan.bodyLengthCm * 0.92,
    plan.sleeveLengthCm * 0.88,
    plan.upperArmCm * 0.88,
    plan.wristCm * 0.9,
  );

  // Knit pattern tile scaled to blocked gauge (1 stitch width = 10/stsPer10 cm * SCALE)
  const stitchW = Math.max(2.2, (10 / Math.max(4, swatch.blockedStsPer10)) * SCALE);
  const stitchH = Math.max(1.8, (10 / Math.max(4, swatch.blockedRowsPer10)) * SCALE);

  // Soft green-grey felt blocking mat palette (light & dark designed)
  const matBg = isDark ? '#1c2422' : '#dfe7e2';
  const matBorder = isDark ? '#32413d' : '#b7c7be';
  const gridMinor = isDark ? 'rgba(180, 205, 196, 0.08)' : 'rgba(54, 78, 70, 0.11)';
  const gridMajor = isDark ? 'rgba(180, 205, 196, 0.22)' : 'rgba(54, 78, 70, 0.26)';
  const rulerInk = isDark ? '#9ab0a8' : '#4a6058';

  const activeStroke =
    lens === 'ease'
      ? easeColor(maths.easeBand, colors)
      : lens === 'checks'
        ? plan.status === 'checked'
          ? colors.ok
          : gate.eligible
            ? colors.info
            : colors.warn
        : severityColor(maths.severity, colors);

  const woolFill = isDark ? 'rgba(226, 232, 240, 0.10)' : 'rgba(255, 252, 246, 0.62)';
  const stitchInk = isDark ? 'rgba(226, 232, 240, 0.22)' : 'rgba(65, 82, 78, 0.22)';
  const pinMetal = isDark ? '#d7e0e6' : '#334155';

  const devSign = maths.deviationCm > 0 ? '+' : '';
  const devLabel = `${devSign}${maths.deviationCm.toFixed(1)} cm`;

  return (
    <div
      className="w-full h-full flex items-center justify-center select-none overflow-hidden"
      data-testid="blocking-mat-stage"
      data-severity={maths.severity}
      data-lens={lens}
    >
      <svg
        viewBox="0 0 780 500"
        className="w-full h-full max-w-[960px] max-h-[640px]"
        role="img"
        aria-label={`Blocking mat for ${plan.name}: target ${plan.targetChestCm} cm, effective ${maths.effectiveChestCm} cm (${devLabel})`}
      >
        <defs>
          {/* 1 cm minor grid (5px) and 5 cm major grid (25px) */}
          <pattern id={`grid-minor-${uid}`} width={SCALE} height={SCALE} patternUnits="userSpaceOnUse">
            <path d={`M ${SCALE} 0 L 0 0 0 ${SCALE}`} fill="none" stroke={gridMinor} strokeWidth="0.6" />
          </pattern>
          <pattern id={`grid-major-${uid}`} width={SCALE * 5} height={SCALE * 5} patternUnits="userSpaceOnUse">
            <rect width={SCALE * 5} height={SCALE * 5} fill={`url(#grid-minor-${uid})`} />
            <path
              d={`M ${SCALE * 5} 0 L 0 0 0 ${SCALE * 5}`}
              fill="none"
              stroke={gridMajor}
              strokeWidth="0.9"
            />
          </pattern>

          {/* Knit V-stitch pattern scaled to blocked gauge */}
          <pattern
            id={`knit-${uid}`}
            width={stitchW}
            height={stitchH}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${(stitchW * 0.18).toFixed(2)} ${(stitchH * 0.15).toFixed(2)} L ${(stitchW * 0.5).toFixed(2)} ${(stitchH * 0.85).toFixed(2)} L ${(stitchW * 0.82).toFixed(2)} ${(stitchH * 0.15).toFixed(2)}`}
              fill="none"
              stroke={stitchInk}
              strokeWidth="0.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </pattern>

          <filter id={`pin-shadow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="1" dy="2" stdDeviation="1.2" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* Felt blocking mat surface */}
        <rect
          x="16"
          y="16"
          width="748"
          height="468"
          rx="14"
          fill={matBg}
          stroke={matBorder}
          strokeWidth="1.5"
        />
        <rect x="40" y="40" width="700" height="420" fill={`url(#grid-major-${uid})`} rx="4" />

        {/* Ruler ticks along top (cm from centre) and left (cm from shoulder) */}
        {Array.from({ length: 15 }, (_, i) => {
          const x = 40 + i * 50; // every 10 cm
          const cm = Math.round((x - CX) / SCALE);
          return (
            <g key={`rx-${i}`}>
              <line x1={x} y1="34" x2={x} y2="40" stroke={rulerInk} strokeWidth="1" />
              <text
                x={x}
                y="31"
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="var(--font-mono, monospace)"
                fill={rulerInk}
              >
                {cm === 0 ? '0' : `${cm > 0 ? '+' : ''}${cm}`}
              </text>
            </g>
          );
        })}
        {Array.from({ length: 9 }, (_, i) => {
          const y = 40 + i * 50; // every 10 cm
          const cm = i * 10;
          return (
            <g key={`ry-${i}`}>
              <line x1="34" y1={y} x2="40" y2={y} stroke={rulerInk} strokeWidth="1" />
              <text
                x="31"
                y={y + 3}
                textAnchor="end"
                fontSize="8.5"
                fontFamily="var(--font-mono, monospace)"
                fill={rulerInk}
              >
                {cm}
              </text>
            </g>
          );
        })}

        {/* Mat corner scale note */}
        <text
          x="736"
          y="475"
          textAnchor="end"
          fontSize="9"
          fontFamily="var(--font-mono, monospace)"
          fill={rulerInk}
        >
          1 sq = 1 cm · major = 5 cm · gauge {swatch.blockedStsPer10} sts × {swatch.blockedRowsPer10} rows / 10 cm
        </text>

        {/* Stacked comparison plans (ghost outlines) */}
        {comparePlans.map((cmp) => {
          const cMaths = computePlanMaths(cmp.plan, cmp.swatch, cmp.records);
          const cGeom = buildSweaterGeom(
            cMaths.effectiveChestCm,
            cMaths.effectiveLengthCm,
            cMaths.effectiveSleeveCm,
            cmp.plan.upperArmCm,
            cmp.plan.wristCm,
          );
          return (
            <g key={cmp.plan.id} opacity="0.55">
              <path
                d={cGeom.path}
                fill="none"
                stroke={colors.info}
                strokeWidth="1.4"
                strokeDasharray="3 4"
              />
              <text
                x={CX + cGeom.halfBody + 6}
                y={TOP_Y + cGeom.bodyH - 4}
                fontSize="9"
                fill={colors.info}
                fontFamily="var(--font-mono, monospace)"
              >
                {cmp.plan.name} ({cMaths.effectiveChestCm} cm)
              </text>
            </g>
          );
        })}

        {/* Primary sweater wool base + gauge-scaled knit texture */}
        <path
          d={(recordedGeom ?? predictedGeom).path}
          fill={woolFill}
          stroke="none"
        />
        <path
          d={(recordedGeom ?? predictedGeom).path}
          fill={`url(#knit-${uid})`}
          stroke="none"
        />

        {/* Ease lens: show wearer bust silhouette inside + tint */}
        {lens === 'ease' && (
          <g>
            <path
              d={(recordedGeom ?? predictedGeom).path}
              fill={easeColor(maths.easeBand, colors)}
              fillOpacity="0.16"
            />
            <path
              d={bustGeom.path}
              fill="none"
              stroke={fgColor}
              strokeWidth="1.2"
              strokeDasharray="2 3"
              opacity="0.6"
            />
            <text
              x={CX}
              y={TOP_Y + 115}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill={easeColor(maths.easeBand, colors)}
            >
              {maths.easeCm >= 0 ? `+${maths.easeCm}` : maths.easeCm} cm · {EASE_BANDS[maths.easeBand].label} ease
            </text>
            <text
              x={CX}
              y={TOP_Y + 132}
              textAnchor="middle"
              fontSize="10"
              fill={colors.muted}
              fontFamily="var(--font-mono, monospace)"
            >
              Wearer bust {plan.bustCm} cm → Target {plan.targetChestCm} cm
            </text>
          </g>
        )}

        {/* Layer 1: Target outline (thin solid line) */}
        <path
          d={targetGeom.path}
          fill="none"
          stroke={fgColor}
          strokeWidth="1.2"
          opacity="0.7"
        />

        {/* Layer 2: Predicted blocked outline (dashed line) */}
        <path
          d={predictedGeom.path}
          fill="none"
          stroke={activeStroke}
          strokeWidth="2"
          strokeDasharray="7 4"
        />

        {/* Layer 3: Recorded measurement outline (bold solid line, if blocking record exists) */}
        {recordedGeom && (
          <path
            d={recordedGeom.path}
            fill="none"
            stroke={activeStroke}
            strokeWidth="2.4"
          />
        )}

        {/* T-pins at key schematic points */}
        {(recordedGeom ?? predictedGeom).pins.map((pin, idx) => (
          <g key={idx} transform={`translate(${pin.x}, ${pin.y})`} filter={`url(#pin-shadow-${uid})`}>
            <circle cx="0" cy="0" r="2.2" fill={activeStroke} />
            <line x1="0" y1="0" x2="0" y2="-11" stroke={pinMetal} strokeWidth="1.4" strokeLinecap="round" />
            <line x1="-5" y1="-11" x2="5" y2="-11" stroke={pinMetal} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        ))}

        {/* Chest width dimension line & deviation callout */}
        <g>
          <line
            x1={CX - targetGeom.halfBody}
            y1={TOP_Y + 62}
            x2={CX + targetGeom.halfBody}
            y2={TOP_Y + 62}
            stroke={fgColor}
            strokeWidth="1"
            opacity="0.55"
          />
          <rect
            x={CX - 84}
            y={TOP_Y + 46}
            width="168"
            height="28"
            rx="6"
            fill={isDark ? 'rgba(20, 26, 25, 0.88)' : 'rgba(255, 255, 255, 0.9)'}
            stroke={activeStroke}
            strokeWidth="1.2"
          />
          <text
            x={CX}
            y={TOP_Y + 59}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-mono, monospace)"
            fill={fgColor}
          >
            {maths.effectiveChestCm} cm ({devLabel})
          </text>
          <text
            x={CX}
            y={TOP_Y + 70}
            textAnchor="middle"
            fontSize="8.5"
            fill={colors.muted}
          >
            Target {plan.targetChestCm} cm · {maths.latestStage ? maths.latestStage.replace('_', ' ') : 'predicted'}
          </text>
        </g>

        {/* Deviation arrows on right side of body if off target */}
        {Math.abs(maths.deviationCm) >= 0.5 && (
          <g>
            <line
              x1={CX + targetGeom.halfBody}
              y1={TOP_Y + 180}
              x2={CX + (recordedGeom ?? predictedGeom).halfBody}
              y2={TOP_Y + 180}
              stroke={activeStroke}
              strokeWidth="2.2"
            />
            <text
              x={CX + Math.max(targetGeom.halfBody, (recordedGeom ?? predictedGeom).halfBody) + 8}
              y={TOP_Y + 183}
              fontSize="10"
              fontWeight="600"
              fontFamily="var(--font-mono, monospace)"
              fill={activeStroke}
            >
              Δ {devLabel}
            </text>
          </g>
        )}

        {/* Lens-specific annotations */}
        {lens === 'stitches' && (
          <g fontFamily="var(--font-mono, monospace)">
            <rect
              x={CX - 132}
              y={TOP_Y + 150}
              width="264"
              height="68"
              rx="8"
              fill={isDark ? 'rgba(20, 26, 25, 0.9)' : 'rgba(255, 255, 255, 0.92)'}
              stroke={borderColor}
            />
            <text x={CX} y={TOP_Y + 169} textAnchor="middle" fontSize="11" fontWeight="600" fill={fgColor}>
              Cast-on: {maths.castOnSts} sts (×{plan.repeatSts} repeat)
            </text>
            <text x={CX} y={TOP_Y + 186} textAnchor="middle" fontSize="9.5" fill={colors.muted}>
              Body: {maths.bodyRows} rows · Sleeve: {maths.sleeveRows} rows
            </text>
            <text x={CX} y={TOP_Y + 203} textAnchor="middle" fontSize="9" fill={accentColor}>
              Sleeve: {maths.sleeveSchedule.text}
            </text>
          </g>
        )}

        {lens === 'stage' && (
          <g>
            <rect
              x={CX - 115}
              y={TOP_Y + 155}
              width="230"
              height="54"
              rx="8"
              fill={isDark ? 'rgba(20, 26, 25, 0.9)' : 'rgba(255, 255, 255, 0.92)'}
              stroke={borderColor}
            />
            <text x={CX} y={TOP_Y + 175} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={fgColor}>
              Stage: {maths.latestStage ? maths.latestStage.replace('_', ' ') : 'No blocking records yet'}
            </text>
            <text
              x={CX}
              y={TOP_Y + 194}
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="var(--font-mono, monospace)"
              fill={colors.muted}
            >
              {records.length} record{records.length === 1 ? '' : 's'} · Swatch {swatch.washed ? 'washed' : 'unwashed'} ({maths.gaugeShiftPct >= 0 ? '+' : ''}{maths.gaugeShiftPct}% bloom)
            </text>
          </g>
        )}

        {lens === 'checks' && (
          <g>
            <rect
              x={CX - 125}
              y={TOP_Y + 150}
              width="250"
              height="64"
              rx="8"
              fill={isDark ? 'rgba(20, 26, 25, 0.92)' : 'rgba(255, 255, 255, 0.94)'}
              stroke={activeStroke}
            />
            <text x={CX} y={TOP_Y + 170} textAnchor="middle" fontSize="11" fontWeight="600" fill={activeStroke}>
              {plan.status === 'checked'
                ? 'Tech-checked ✓'
                : gate.eligible
                  ? 'Ready for tech check'
                  : 'Tech check blocked'}
            </text>
            <text x={CX} y={TOP_Y + 189} textAnchor="middle" fontSize="9.5" fill={colors.muted}>
              {plan.status === 'checked'
                ? 'Swatch washed & schedule verified'
                : gate.eligible
                  ? 'All 5 gates pass — open Tech Check tool'
                  : gate.reasons[0]?.slice(0, 44)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
