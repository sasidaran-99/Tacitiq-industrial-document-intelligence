import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import './public.css';
const Landing = lazy(() => import('./motion/Landing'));
const requiresLogin = () =>
  /^#(login|overview|chat|documents|graph|dashboard|twin|events|heatmap)(?:[/?]|$)/.test(
    location.hash,
  );
export default function Public({ form }: { form: ReactNode }) {
  const [login, set] = useState(requiresLogin());
  useEffect(() => {
    const change = () => set(requiresLogin());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    if (login) window.scrollTo(0, 0);
  }, [login]);
  if (!login)
    return (
      <Suspense fallback={<a href="#login">Open workspace</a>}>
        <Landing />
      </Suspense>
    );
  return (
    <main className="public">
      <header className="line">
        <a href="#home" className="word">
          <img src="/mark.svg" alt="" />
          TacitIQ
        </a>
        <a className="action" href="#home">
          Back to product <ArrowRight size={17} />
        </a>
      </header>
      <div className="login">
        <div className="waveGate" aria-hidden="true">
          <svg viewBox="0 0 560 480" fill="none">
            {Array.from({ length: 76 }, (_, i) => (
              <ellipse
                key={i}
                cx="280"
                cy="240"
                rx="218"
                ry={68 + 42 * Math.sin(i * 0.083)}
                stroke={i % 4 ? 'var(--interactive)' : 'var(--ai)'}
                transform={'rotate(' + i * 2.37 + ' 280 240)'}
                opacity={0.3 + i * 0.006}
              />
            ))}
          </svg>
          <img src="/mark.svg" alt="" />
        </div>
        <section className="auth">
          <span className="eyebrow">TacitIQ / Operator access</span>
          <h1>Sign in to TacitIQ</h1>
          {form}
        </section>
      </div>
    </main>
  );
}
