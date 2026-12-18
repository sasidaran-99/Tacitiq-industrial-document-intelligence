import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import './public.css';
const Landing = lazy(() => import('./motion/Landing'));
export default function Public({ form }: { form: ReactNode }) {
  const [login, set] = useState(location.hash === '#login');
  useEffect(() => {
    const change = () => set(location.hash === '#login');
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
        <div className="exhibit gridfield">
          <div className="line">
            <span className="eyebrow">Engineering workspace</span>
            <small>Illustrative model</small>
          </div>
          <img
            className="poster"
            src="/pump-preview.jpg"
            alt="Illustrative centrifugal pump and electric drive assembly"
          />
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
