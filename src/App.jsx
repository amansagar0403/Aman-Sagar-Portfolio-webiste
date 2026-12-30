import { useEffect, useRef, useState } from 'react';
import portrait from './portrait.webp';
import portraitStill from './portrait-still.webp';
import { alsoWrote, earlier, education, email, job, links, projects, resume, shown, skills } from './content.js';

const outside = { target: '_blank', rel: 'noreferrer' };

// The page is complete without the 3D scene. It loads afterwards, and if it can't
// run (no WebGL), the plain photo and text stay.
function useScene(canvas, page) {
  const [state, setState] = useState(); // 'live' with 3D, 'plain' without, 'slow' while still waiting
  useEffect(() => {
    let stop;
    let cancelled = false;
    const slow = setTimeout(() => setState((now) => now || 'slow'), 3000);
    import('./scene.js')
      .then(({ start }) => (cancelled ? null : start(canvas.current, page.current, portrait)))
      .then((dispose) => {
        if (!dispose) return;
        if (cancelled) return dispose();
        stop = dispose;
        setState('live');
      })
      .catch(() => cancelled || setState('plain'));
    return () => {
      cancelled = true;
      clearTimeout(slow);
      stop?.();
    };
  }, [canvas, page]);
  return state;
}

// The nav turns dark while a white section is behind it.
function useOnSheet() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () => {
      setOn([...document.querySelectorAll('.sheet')].some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 34 && r.bottom > 34;
      }));
    };
    check();
    addEventListener('scroll', check, { passive: true });
    addEventListener('resize', check);
    return () => {
      removeEventListener('scroll', check);
      removeEventListener('resize', check);
    };
  }, []);
  // The scrollbar belongs to the page itself, so it is told through a class there.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('on-sheet', on);
    // Chrome can leave the scrollbar in its old colours. Swapping between these two
    // values, which look the same on this page, makes it build a new one.
    root.style.overflowY = on ? 'scroll' : 'auto';
  }, [on]);
  return on;
}

function CopyEmail() {
  const [state, setState] = useState('Copy email');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setState('Copied');
    } catch {
      setState('Select the address to copy it');
    }
    setTimeout(() => setState('Copy email'), 2000);
  };
  return <button className="button" type="button" onClick={copy} aria-live="polite">{state}</button>;
}

export default function App() {
  const page = useRef(null);
  const canvas = useRef(null);
  const scene = useScene(canvas, page);
  const onSheet = useOnSheet();

  return (
    <div ref={page} className={scene}>
      <a className="skip" href="#work">Skip to work</a>
      <canvas ref={canvas} aria-hidden="true" />
      <nav aria-label="Sections" className={onSheet ? 'on-sheet' : undefined}>
        <a href="#work">Work</a>
        <a href="#projects">Projects</a>
        <a href="#research">Research</a>
        <a href="#contact">Contact</a>
        <a className="cv" href={resume} {...outside}>Résumé</a>
      </nav>

      <a className={onSheet ? 'float on-sheet' : 'float'} href={resume} {...outside}>Résumé</a>

      <header className="hero" data-shape="face">
        <h1 data-words><span>Aman</span> <span>Sagar</span></h1>
        <div className="still" role="img" aria-label="Aman Sagar laughing, in a striped shirt">
          {(scene === 'plain' || scene === 'slow') && <img src={portraitStill} width="1024" height="1024" alt="" />}
        </div>
        <div className="intro" data-words>
          <p className="title">Software engineer, backend</p>
          <p>I build banking services at Oracle Financial Services, and I’ve co-authored four papers on computer vision.</p>
        </div>
        <div className="actions" data-words>
          <p className="hint">Click the portrait</p>
          <a className="button" href={resume} {...outside}>View résumé</a>
        </div>
      </header>

      <main>
        <section id="work" className="speed" data-shape="flow" data-speed aria-labelledby="speed-title">
          <div className="pin">
            <h2 id="speed-title" className="sr">I cut one banking service’s response time from 20 minutes to a few seconds</h2>
            <div className="clock" data-words data-done="true" aria-hidden="true">
              <p className="before">One banking service took</p>
              <p className="after">I got it down to a few</p>
              <strong data-clock>seconds</strong>
              <p className="why">I optimised the database integration behind it. It runs in production at Oracle Financial Services.</p>
            </div>
          </div>
        </section>

        <section className="sheet work" aria-label="Work">
          <div className="job">
            <h2>{job.place}</h2>
            <p className="role">{job.role}<span>{job.when}</span></p>
          </div>
          <ul className="done">
            {job.done.map((d) => <li key={d.what}><h3>{d.what}</h3><p>{d.how}</p></li>)}
          </ul>
          <h3 className="sub">Earlier internships</h3>
          <ul className="earlier">
            {earlier.map((w) => <li key={w.place}><h4>{w.place}</h4><p className="role">{w.role}</p><p>{w.body}</p></li>)}
          </ul>
        </section>

        <div id="projects">
          {projects.map((p) => (
            <section key={p.name} className="chapter" data-shape={p.shape}>
              <div className="text" data-words>
                <h2>{p.name}</h2>
                <p className="big">{p.body}</p>
                <p>{p.part}</p>
                <p className="stack">{p.stack}</p>
                {p.href && <p><a href={p.href} {...outside}>View code on GitHub</a></p>}
              </div>
            </section>
          ))}
        </div>

        <section id="research" className="chapter" data-shape="scan">
          <div className="text" data-words>
            <h2>{shown.question}</h2>
            <p>{shown.body}</p>
            <p className="big">{shown.result}</p>
            <p><a href={shown.href} {...outside}>{shown.title}</a></p>
          </div>
        </section>

        <section className="sheet more" aria-label="More research, skills and education">
          <h2>More research</h2>
          <ul className="papers">
            {alsoWrote.map((p) => (
              <li key={p.title}>{p.href ? <a href={p.href} {...outside}>{p.title}</a> : p.title}<span>{p.note}</span></li>
            ))}
          </ul>
          <div className="about">
            <div>
              <h2>Skills</h2>
              <dl>{skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
            <div>
              <h2>Education</h2>
              <dl>{education.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
          </div>
        </section>
      </main>

      <footer data-shape="letters">
        <h2>Let’s talk</h2>
        <p className="mail" id="contact"><a href={`mailto:${email}`}>{email}</a><CopyEmail /></p>
        <ul>{links.map((l) => <li key={l.label}><a href={l.href} {...outside}>{l.label}</a></li>)}</ul>
      </footer>
    </div>
  );
}
