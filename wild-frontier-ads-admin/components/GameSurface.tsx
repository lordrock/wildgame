'use client';

import { useEffect, useRef, useState } from 'react';
import { createWildFrontierAds } from 'wild-frontier-ads-client';
import 'wild-frontier-ads-client/ads.css';
import styles from './GameSurface.module.css';

export default function GameSurface() {
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const adsRef = useRef<ReturnType<typeof createWildFrontierAds> | null>(null);
  const [screen, setScreen] = useState<'menu' | 'mission_select' | 'gameplay'>('menu');
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);

  useEffect(() => {
    if (!left.current || !right.current) return;
    const ads = createWildFrontierAds({
      // Same-origin proxy: the browser only needs the single deployed interface.
      apiUrl: '',
      slots: { 'position-01': left.current, 'position-02': right.current },
    });
    adsRef.current = ads;
    return () => ads.destroy();
  }, []);

  useEffect(() => {
    adsRef.current?.setScreen(screen);
  }, [screen]);

  function startMission() {
    setScore(0);
    setTimeLeft(60);
    setRunning(true);
    setScreen('gameplay');
  }

  useEffect(() => {
    if (screen !== 'gameplay' || !running) return;
    const timer = window.setInterval(() => {
      setTimeLeft((value) => {
        if (value <= 1) {
          setRunning(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, running]);

  useEffect(() => {
    if (screen !== 'gameplay' || !canvas.current) return;
    const surface = canvas.current;
    const context = surface.getContext('2d');
    if (!context) return;
    const keys = new Set<string>();
    const player = { x: 400, y: 230, size: 18, speed: 220 };
    const targets = [
      { x: 0, y: 0, alive: true },
      { x: 0, y: 0, alive: true },
      { x: 0, y: 0, alive: true },
      { x: 0, y: 0, alive: true },
    ];
    const moveTarget = (target: { x: number; y: number; alive: boolean }) => {
      target.x = 40 + Math.random() * Math.max(40, surface.clientWidth - 80);
      target.y = 40 + Math.random() * Math.max(40, surface.clientHeight - 80);
      target.alive = true;
    };
    let last = performance.now();
    let frame = 0;
    let active = true;

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const box = surface.getBoundingClientRect();
      surface.width = Math.max(1, Math.floor(box.width * ratio));
      surface.height = Math.max(1, Math.floor(box.height * ratio));
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const move = (event: KeyboardEvent) => keys.add(event.key.toLowerCase());
    const stop = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const shoot = (event: MouseEvent | TouchEvent) => {
      const point = 'touches' in event ? event.touches[0] : event;
      const box = surface.getBoundingClientRect();
      const x = point.clientX - box.left;
      const y = point.clientY - box.top;
      const target = targets.find((item) => item.alive && Math.hypot(item.x - x, item.y - y) < 30);
      if (!target) return;
      // Replace the target immediately so there is always another shot.
      moveTarget(target);
      setScore((value) => value + 10);
    };
    const draw = (now: number) => {
      if (!active) return;
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      const box = surface.getBoundingClientRect();
      const width = box.width;
      const height = box.height;
      if (keys.has('arrowleft') || keys.has('a')) player.x -= player.speed * delta;
      if (keys.has('arrowright') || keys.has('d')) player.x += player.speed * delta;
      if (keys.has('arrowup') || keys.has('w')) player.y -= player.speed * delta;
      if (keys.has('arrowdown') || keys.has('s')) player.y += player.speed * delta;
      player.x = Math.max(player.size, Math.min(width - player.size, player.x));
      player.y = Math.max(player.size, Math.min(height - player.size, player.y));
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#172313';
      context.fillRect(0, 0, width, height);
      context.strokeStyle = '#30462a';
      for (let x = 0; x < width; x += 40) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke(); }
      for (let y = 0; y < height; y += 40) { context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke(); }
      targets.filter((item) => item.alive).forEach((item) => {
        context.fillStyle = '#d45b42'; context.beginPath(); context.arc(item.x, item.y, 16, 0, Math.PI * 2); context.fill();
        context.strokeStyle = '#f5c16c'; context.stroke();
      });
      context.fillStyle = '#f0b45a'; context.fillRect(player.x - player.size / 2, player.y - player.size / 2, player.size, player.size);
      frame = requestAnimationFrame(draw);
    };
    resize();
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    [[0.2, 0.22], [0.78, 0.22], [0.28, 0.75], [0.72, 0.75]].forEach(([x, y], index) => {
      targets[index].x = width * x;
      targets[index].y = height * y;
    });
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', move);
    window.addEventListener('keyup', stop);
    surface.addEventListener('click', shoot);
    surface.addEventListener('touchstart', shoot, { passive: true });
    frame = requestAnimationFrame(draw);
    return () => { active = false; cancelAnimationFrame(frame); window.removeEventListener('resize', resize); window.removeEventListener('keydown', move); window.removeEventListener('keyup', stop); surface.removeEventListener('click', shoot); surface.removeEventListener('touchstart', shoot); };
  }, [screen]);

  return (
    <main className={styles.page}>
      <nav className={styles.nav}><span>Wild Frontier</span></nav>
      <section className={styles.game}>
        {screen === 'menu' && (
          <div className={styles.panel}>
            <h1>Wild Frontier</h1>
            <p>Explore the frontier and test your aim.</p>
            <button onClick={() => setScreen('mission_select')}>Start</button>
          </div>
        )}
        {screen === 'mission_select' && (
          <div className={styles.panel}>
            <h1>Select mission</h1>
            <p>Frontier Outpost · Easy</p>
            <button onClick={startMission}>Begin mission</button>
            <button className={styles.secondary} onClick={() => setScreen('menu')}>Back</button>
          </div>
        )}
        {screen === 'gameplay' && (
          <div className={styles.panel}>
            <h1>Frontier Outpost</h1>
            <p>Score: {score} · Time: {timeLeft}s · Move with WASD/arrow keys, tap targets to shoot.</p>
            <canvas ref={canvas} className={styles.canvas} aria-label="Frontier Outpost game" />
            {!running && <p className={styles.gameover}>GAME OVER · Final score: {score}</p>}
            <button className={styles.secondary} onClick={() => { setRunning(false); setScreen('menu'); }}>Exit mission</button>
          </div>
        )}
      </section>
      <footer className={styles.ads}>
        <div ref={left} />
        <div ref={right} />
      </footer>
    </main>
  );
}
