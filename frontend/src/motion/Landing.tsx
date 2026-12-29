import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowDown, Menu, X, Pause, Play } from 'lucide-react';
import Plant from './Plant';
import './motion.css';
const Story = lazy(() => import('./Story'));
const links = [
  ['explore', 'Platform'],
  ['capabilities', 'Capabilities'],
  ['digital-twin', 'Digital Twin'],
  ['architecture', 'How It Works'],
];
const chapters = [
  ['explore', 'Connect'],
  ['document', 'Extract'],
  ['relationships', 'Trace'],
  ['digital-twin', 'Inspect'],
  ['condition', 'Compare'],
  ['assistant', 'Ask'],
  ['people', 'Preserve'],
];
function Brand() {
  return (
    <a className="brandM" href="#home">
      <img src="/mark.svg" alt="" />
      TacitIQ
    </a>
  );
}
export default function Landing() {
  const [menu, open] = useState(false),
    [paused, pause] = useState(false),
    [active, set] = useState('home'),
    [zone, stage] = useState('hero'),
    [ready, load] = useState(!!location.hash),
    [interactive, enable] = useState(
      () => !matchMedia('(max-width:760px)').matches,
    ),
    [failed, fail] = useState(false);
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => load(true), 120);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const el = root.current!;
    let frame = 0;
    let last = '';
    const update = () => {
      frame = 0;
      const h = innerHeight;
      let here = 'home';
      for (const section of el.querySelectorAll<HTMLElement>(
        '[data-chapter]',
      )) {
        const r = section.getBoundingClientRect();
        if (r.top < h * 0.42) here = section.id;
        if (r.bottom > -h && r.top < 2 * h) {
          const t = Math.max(0, Math.min(1, (h * 0.92 - r.top) / (h * 0.68)));
          section.style.setProperty('--arrival', String(t));
          section.classList.toggle('onscreen', r.top < h && r.bottom > 0);
        } else section.classList.remove('onscreen');
      }
      if (here !== last) {
        last = here;
        set(here);
      }
      el.classList.toggle('scrolled', scrollY > 16);
      el.style.setProperty(
        '--read',
        String(
          scrollY / Math.max(1, document.documentElement.scrollHeight - h),
        ),
      );
      const twin = document
        .getElementById('digital-twin')
        ?.getBoundingClientRect();
      stage(
        twin && twin.top < h * 1.25 && twin.bottom > -h * 0.25
          ? 'tour'
          : 'hero',
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
  useEffect(() => {
    const close = () => open(false);
    window.addEventListener('hashchange', close);
    return () => window.removeEventListener('hashchange', close);
  }, []);
  const shared = {
    interactive,
    activate: () => enable(true),
    failed,
    onFailure: () => fail(true),
    paused,
  };
  const group =
    chapters.some(([id]) => id === active) && active !== 'digital-twin'
      ? 'explore'
      : active;
  return (
    <div
      className={'motionSite' + (paused ? ' still' : '')}
      ref={root}
      onKeyDown={(e) => {
        if (menu && e.key === 'Escape') {
          open(false);
          trigger.current?.focus();
        }
      }}
    >
      <a className="skipM" href="#home">
        Skip to content
      </a>
      <header className="mast">
        <div className="wrapM">
          <Brand />
          <nav
            id="menuM"
            aria-label="Main navigation"
            className={menu ? 'shown' : ''}
            onClick={() => open(false)}
          >
            {links.map(([id, label]) => (
              <a
                key={id}
                href={'#' + id}
                aria-current={group === id ? 'location' : undefined}
              >
                {label}
              </a>
            ))}
            <a className="phoneSign" href="#login">
              Sign in
            </a>
          </nav>
          <div className="actionsM">
            <button
              className="iconM"
              aria-label={paused ? 'Resume motion' : 'Pause motion'}
              title={paused ? 'Resume motion' : 'Pause motion'}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <a className="signM" href="#login">
              Sign in
            </a>
            <a className="ctaM" href="#login">
              Open workspace <ArrowRight />
            </a>
            <button
              className="burger iconM"
              ref={trigger}
              aria-label="Toggle navigation"
              aria-expanded={menu}
              aria-controls="menuM"
              onClick={() => open(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section id="home" data-chapter tabIndex={-1} className="opening">
          <div className="plantHero">
            <div className="plantLead">
              <div className="kicker">Industrial intelligence</div>
              <h1>
                Know your <em>plant.</em>
              </h1>
              <p>
                Follow a fault from the workshop to the records, decisions and
                people behind it.
              </p>
              <div className="launchM">
                <a className="ctaM" href="#login">
                  Open workspace <ArrowRight />
                </a>
                <a href="#explore" className="textM">
                  Explore the platform <ArrowDown />
                </a>
              </div>
            </div>
            <Plant />
          </div>
        </section>
        <nav className="chapterM" aria-label="Investigation chapters">
          {chapters.map(([id, label]) => (
            <a
              key={id}
              href={'#' + id}
              aria-current={active === id ? 'location' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        {ready && (
          <Suspense
            fallback={<p className="wrapM">Loading the investigation…</p>}
          >
            <Story {...shared} live={zone === 'tour'} />
          </Suspense>
        )}
      </main>
      <footer className="wrapM footM">
        <Brand />
        <a href="#explore">Platform</a>
        <a href="#digital-twin">Digital Twin</a>
        <a href="#architecture">How it works</a>
        <a href="#login">Sign in to TacitIQ</a>
      </footer>
    </div>
  );
}
