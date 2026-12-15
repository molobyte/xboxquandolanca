import { lazy, Suspense } from 'react';
import { useRoute } from './lib/router.js';
import HomePage from './pages/HomePage.jsx';
import GamePage from './pages/GamePage.jsx';

const RecapTga2026Page = lazy(() => import('./pages/RecapTga2026Page.jsx'));

export default function App() {
  const route = useRoute();
  if (route.name === 'game') return <GamePage key={route.id} id={route.id} />;
  if (route.name === 'recap-tga-2026') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-xbox-bg" />}>
        <RecapTga2026Page />
      </Suspense>
    );
  }
  return <HomePage section={route.section} releaseFilter={route.releaseFilter} />;
}
