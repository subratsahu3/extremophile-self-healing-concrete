import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ConcreteHealingPanel } from './components/ConcreteHealingPanel';

export function App() {
  const [resetCounter, setResetCounter] = useState(0);

  return (
    <ErrorBoundary
      moduleName="Extremophile Self-Healing Concrete"
      onReset={() => setResetCounter((c) => c + 1)}
    >
      <div className="app-shell">
        <header className="app-header">
          <div className="header-inner">
            <div className="brand">
              <div className="brand-icon">
                <ShieldCheck size={21} />
              </div>
              <div>
                <h1 className="brand-title">Extremophile Self-Healing Concrete Bioreactor Lab</h1>
                <p className="brand-subtitle">
                  Deep-mine brine alkaliphile calcite precipitation kinetics, pore pH survival &amp; infrastructure lifespan modeling
                </p>
              </div>
            </div>
            <div className="status-pill" title="100% client-side offline-ready workbench">
              <span className="status-dot" />
              24/7 OFFLINE READY
            </div>
          </div>
        </header>

        <main className="main-content">
          <ErrorBoundary
            key={resetCounter}
            moduleName="Extremophile Self-Healing Concrete"
            onReset={() => setResetCounter((c) => c + 1)}
          >
            <ConcreteHealingPanel />
          </ErrorBoundary>
        </main>

        <footer className="app-footer">
          Extremophile Self-Healing Concrete Bioreactor Lab · Deployed on GitHub Pages · 100% Client-Side Scientific Simulator
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
