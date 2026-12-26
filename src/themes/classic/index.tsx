import './styles/index.css';
import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { useTheme } from './hooks/useTheme';
import Index from './pages/index';
import { withOptionalGAPageTracking } from './utils/trackRoute';

const Summary = lazy(() => import('./pages/summary'));

export default function ClassicTheme() {
  const { theme } = useTheme();
  return (
    <div className="classic-theme" data-theme={theme}>
      <HelmetProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Suspense fallback={<div>Loading...</div>}>
            <Routes>
              <Route path="/" element={withOptionalGAPageTracking(<Index />)} />
              <Route
                path="/summary"
                element={withOptionalGAPageTracking(<Summary />)}
              />
              <Route path="*" element={withOptionalGAPageTracking(<Index />)} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </HelmetProvider>
    </div>
  );
}
