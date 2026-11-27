import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { HomePage } from './pages/HomePage';
import { PinsPage } from './pages/PinsPage';
import { RulerPage } from './pages/RulerPage';
import { SchedulePage } from './pages/SchedulePage';
import { SteamPage } from './pages/SteamPage';
import { TechCheckPage } from './pages/TechCheckPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/pins" element={<PinsPage />} />
      <Route path="/ruler" element={<RulerPage />} />
      <Route path="/schedule" element={<SchedulePage />} />
      <Route path="/steam" element={<SteamPage />} />
      <Route path="/check" element={<TechCheckPage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
