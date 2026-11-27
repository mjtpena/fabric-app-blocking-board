import { mountApp } from '@x10/shared/runtime';
import {
  CheckSquare,
  Droplets,
  FileSpreadsheet,
  Grid,
  Info,
  Pin,
  Ruler,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const ICONS: Record<string, ReactNode> = {
  '/': <Grid className="size-4" />,
  '/pins': <Pin className="size-4" />,
  '/ruler': <Ruler className="size-4" />,
  '/schedule': <FileSpreadsheet className="size-4" />,
  '/steam': <Droplets className="size-4" />,
  '/check': <CheckSquare className="size-4" />,
  '/about': <Info className="size-4" />,
};

const nav = config.nav.map((item) => ({
  ...item,
  icon: ICONS[item.to],
}));

mountApp({ ...config, nav }, <App />);
