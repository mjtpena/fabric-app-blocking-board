/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-checker', name: 'Henrik Solberg', email: 'henrik@knitguild.example', isAdmin: true, role: 'Pattern Checker' },
  { sub: 'demo-knitter', name: 'Maren Lind', email: 'maren@knitguild.example', isAdmin: false, role: 'Knitter' },
  { sub: 'demo-viewer', name: 'Sora Sato', email: 'sora@knitguild.example', isAdmin: false, role: 'Viewer' },
];

export const config: AppConfig<Schema> = {
  appId: 'blocking-board',
  title: 'Blocking Board',
  tagline: 'Gauge, sizing & fit maths workbench',
  accent: 'slate',
  // Custom 24x24 SVG paths: blocking mat grid corner + sweater T-silhouette + T-pin
  logoPaths: [
    'M3 4h18v16H3z',
    'M6 9l3-2h6l3 2-1.5 3-1.5-.8V17H9v-5.8L7.5 12z',
    'M12 4v3',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Board', end: true },
    { to: '/pins', label: 'Pins' },
    { to: '/ruler', label: 'Swatch Ruler' },
    { to: '/schedule', label: 'Schedule Slip' },
    { to: '/steam', label: 'Steam' },
    { to: '/check', label: 'Tech Check' },
    { to: '/about', label: 'About' },
  ],
};
