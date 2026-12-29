'use client';

import React, { useState, useEffect } from 'react';

type Kind = 'resident' | 'guest' | 'unknown';

const KINDS: Record<Kind, { label: [string, string]; color: string; plate: string }> = {
  resident: { label: ['Penghuni (RFID)', 'Resident (RFID)'], color: '#3b82f6', plate: 'B 1234 EQP' },
  guest: { label: ['Tamu', 'Visitor'], color: '#94a3b8', plate: 'B 8890 TMU' },
  unknown: { label: ['Kartu tak dikenal', 'Unknown card'], color: '#ef4444', plate: 'B 9901 XYZ' },
};

export default function GateSim({ lang }: { lang: 'id' | 'en' }) {
  const [kind, setKind] = useState<Kind>('resident');
  const [play, setPlay] = useState(false);
  const [t, setT] = useState(0);
  const [decision, setDecision] = useState<'yes' | 'no' | null>(null);
  const [counts, setCounts] = useState({ resident: 0, guest: 0, deny: 0 });
  const [logs, setLogs] = useState<{ time: string; plate: string; no: boolean }[]>([]);
  const [logged, setLogged] = useState(false);

  const T = (i: string, e: string) => (lang === 'id' ? i : e);

  const denied = kind === 'unknown' || (kind === 'guest' && decision === 'no');
  const wait = kind === 'guest' && !decision && t >= 4;
  const end = denied ? 8.2 : 9.6;

  useEffect(() => {
    if (!play || wait) return;
    const id = setInterval(() => {
      setT((prev) => {
        const next = prev + 0.05;
        if (next >= end) {
          setPlay(false);
          return end;
        }
        return next;
      });
    }, 50);
    return () => clearInterval(id);
  }, [play, wait, end]);

  useEffect(() => {
    const ok = t >= 4.1 && !(kind === 'guest' && !decision);
    if (ok && !logged) {
      setLogged(true);
      setCounts((c) => ({
        resident: c.resident + (!denied && kind === 'resident' ? 1 : 0),
        guest: c.guest + (!denied && kind === 'guest' ? 1 : 0),
        deny: c.deny + (denied ? 1 : 0),
      }));
      const d = new Date();
      const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      setLogs((prev) => [{ time, plate: KINDS[kind].plate, no: denied }, ...prev].slice(0, 4));
    }
  }, [t, kind, decision, denied, logged]);

  const selectKind = (k: Kind) => {
    setKind(k);
    setT(0);
    setPlay(true);
    setDecision(null);
    setLogged(false);
  };

  const seg = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
  const ease = (x: number) => x * x * (3 - 2 * x);

  let z = 0.74 + 0.46 * (1 - (1 - seg(t, 0, 3)) ** 2);
  let open = 0;
  if (denied) {
    z -= 0.46 * ease(seg(t, 5.4, 8.2));
  } else {
    z += 5.3 * seg(t, 5.7, 9.2) ** 2;
    open = ease(seg(t, 4.4, 5.6)) - ease(seg(t, 8.2, 9.4));
  }

  const ok = t >= 4.1 && !(kind === 'guest' && !decision);
  const carX = 640 - 130 / z;
  const carY = 110 + 580 / z;
  const carScale = 330 / z / 100;
  const carOpacity = 1 - seg(z, 4.6, 6.4);
  const brake = t > 1.6 && t < (denied ? 5.4 : 5.7);
  const tap = ease(seg(t, 3.1, 3.7)) - ease(seg(t, 4.3, 4.8));

  const statusText = open > 0.97 ? T('Terbuka', 'Open') : open < 0.03 ? T('Tertutup', 'Closed') : t < 7 ? T('Membuka', 'Opening') : T('Menutup', 'Closing');

  const caption =
    t < 0.05 && !play
      ? T('Tekan putar untuk melihat mobil masuk lewat gerbang.', 'Press play to watch a car come through the gate.')
      : t < 3
      ? T('Mobil mendekat. Kamera merekam pelat nomor.', 'A car approaches. The camera records its plate.')
      : wait
      ? T('Tamu menekan tombol panggil. Petugas mendapat permintaan di dashboard.', 'The visitor presses call. The guard gets a request on the dashboard.')
      : t < 4.1
      ? T('Kartu RFID ditempelkan ke pembaca.', 'The RFID card is tapped on the reader.')
      : denied
      ? T('Akses ditolak. Palang tetap tertutup dan tercatat di log.', 'Access refused. The barrier stays closed and is logged.')
      : t < 8.2
      ? T('Akses diterima. Palang naik dan mobil lewat.', 'Access granted. The barrier rises and the car passes.')
      : T('Mobil sudah lewat, palang turun kembali.', 'The car is through and the barrier comes down.');

  const carEl = (
    <g transform={`translate(${carX} ${carY}) scale(${carScale})`} style={{ opacity: carOpacity }}>
      <ellipse cy="-1" rx="54" ry="7" fill="#070b11" opacity=".55" />
      <rect x="-45" y="-17" width="15" height="17" rx="4" fill="#0b0f15" />
      <rect x="30" y="-17" width="15" height="17" rx="4" fill="#0b0f15" />
      <path d="M-37-44Q-33-66-26-70 0-75 26-70 33-66 37-44Z" fill={KINDS[kind].color} />
      <path d="M-31-45Q-28-61-22-65 0-69 22-65 28-61 31-45Z" fill="#1a2533" />
      <path d="M-22-65Q-8-68-2-68L-14-45H-31Q-28-61-22-65Z" fill="#fff" opacity=".13" />
      <path d="M-49-36Q-48-46-38-47H38Q48-46 49-36V-13Q48-9 43-9H-43Q-48-9-49-13Z" fill={KINDS[kind].color} />
      <path d="M-49-22H49V-13Q48-9 43-9H-43Q-48-9-49-13Z" fill="#000" opacity=".28" />
      <path d="M-36-46.5H36" stroke="#fff" strokeOpacity=".45" />
      <path d="M-48-39l16 1v7h-17zM48-39l-16 1v7h17z" fill={brake ? '#ff4438' : '#9c2620'} />
      <rect x="-15" y="-34" width="30" height="8.5" rx="1.5" fill="#f4f4f4" />
      <text y="-27.7" textAnchor="middle" fontFamily="Inter" fontWeight="700" fontSize="5.2" fill="#111">
        {KINDS[kind].plate}
      </text>
      <path d="M-55-49h7v6h-7zM55-49h-7v6h7z" fill={KINDS[kind].color} />
    </g>
  );

  return (
    <section className="gs" id="gate-sim">
      <div className="gs-view">
        <svg id="gs-svg" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMax slice" role="img" aria-label={T('Animasi mobil masuk melewati barrier gate', 'Animation of a car entering through the barrier gate')}>
          <defs>
            <linearGradient id="gsk" x2="0" y2="1"><stop stopColor="#24395c" /><stop offset="1" stopColor="#d98d5a" /></linearGradient>
            <linearGradient id="grd" x2="0" y2="1"><stop stopColor="#3d4654" /><stop offset="1" stopColor="#252d39" /></linearGradient>
            <linearGradient id="gor" x2="1"><stop stopColor="#ff9a3d" /><stop offset=".7" stopColor="#ee7613" /><stop offset="1" stopColor="#b8540a" /></linearGradient>
            <linearGradient id="gbeam" x2="0" y2="1"><stop stopColor="#ffdf9e" stopOpacity=".42" /><stop offset="1" stopColor="#ffdf9e" stopOpacity="0" /></linearGradient>
            <linearGradient id="gglass" x2="1" y2="1"><stop stopColor="#ffe2ad" /><stop offset="1" stopColor="#d9964a" /></linearGradient>
            <pattern id="gstripe" width="44" height="14" patternUnits="userSpaceOnUse"><rect width="44" height="14" fill="#fff" /><rect width="22" height="14" fill="#d92d2d" /></pattern>
            <pattern id="gcurb" width="48" height="30" patternUnits="userSpaceOnUse"><rect width="48" height="30" fill="#1b1f26" /><rect width="24" height="30" fill="#EAB308" /></pattern>
          </defs>
          <rect width="1200" height="240" fill="url(#gsk)" />
          <rect y="222" width="1200" height="418" fill="#1f3a33" />
          <path d="M596 222h44L1300 640H-420Z" fill="#59626e" />
          <path d="M600 222h34L1130 640H-300Z" fill="url(#grd)" />
          {z > 3.2 && carEl}
          <path d="M96 0h54v470H96z" fill="#8b9098" />
          <path d="M150 0h16v470h-16z" fill="#5d636d" />
          <path d="M0 0h1200v52H0z" fill="#5a3722" />
          <path d="M0 52h1200v16H0z" fill="#9aa0a8" />
          {[230, 420, 610, 800].map((x) => (
            <g key={x}>
              <path d={`M${x - 14} 68h28l70 330h-168Z`} fill="url(#gbeam)" />
              <rect x={x - 14} y="62" width="28" height="8" rx="3" fill="#ffe9bd" />
            </g>
          ))}
          <text x="600" y="37" textAnchor="middle" fontFamily="Space Grotesk" fontWeight="600" fontSize="27" fill="#f7efe2" letterSpacing="3">EQUIPARK</text>
          <ellipse cx="1000" cy="494" rx="170" ry="16" fill="#0b1119" opacity=".5" />
          <path d="M868 150h270v340H868z" fill="#777e88" />
          <path d="M1138 150h40v332l-40 8z" fill="#545b66" />
          <path d="M846 128h350v26H846z" fill="#c3c7cc" />
          <path d="M890 214h226v140H890z" fill="url(#gglass)" />
          <path d="M890 214l64 0-48 140h-16z" fill="#fff" opacity=".18" />
          <path d="M1002 214v140" stroke="#38404c" strokeWidth="7" />
          <g transform="translate(946 354)">
            <path d="M-34 0q2-50 34-52 32 2 34 52Z" fill="#23303f" />
            <circle cy="-66" r="17" fill="#a8704a" />
            <path d="M-20-72q20-24 40 0l5 5h-50Z" fill="#18222F" />
          </g>
          <path d="M1026 316h64v38h-64z" fill="#18222F" />
          <path d="M1031 321h54v26h-54z" fill="#4aa7c9" />
          <path d="M882 354h242v14H882z" fill="#4b525d" />
          <path id="gs-loop" d="M452 508h206l34 74H416z" fill="none" stroke={z > 1 && z < 2 && t > 2 ? '#ffc53d' : '#f3f5f8'} strokeWidth="4" strokeDasharray="16 10" />
          <path d="M676 470h114l98 152H674z" fill="#8b9098" />
          <path d="M674 610h214v24H674z" fill="url(#gcurb)" />
          <path d="M676 470l-2 140h12l2-140z" fill="url(#gcurb)" opacity=".9" />
          {z <= 3.2 && z > 1.62 && carEl}
          <g id="gs-arm" transform={`rotate(${84 * open} 749 371)`}>
            <rect x="418" y="364" width="326" height="14" rx="6" fill="url(#gstripe)" />
            <path d="M418 375h326" stroke="#000" strokeOpacity=".22" strokeWidth="4" />
            <circle cx="426" cy="371" r="6" fill="#ff5a4d" />
          </g>
          <path d="M722 338h54v144h-54z" fill="url(#gor)" />
          <path d="M718 328h62v14h-62z" fill="#c75d08" />
          <circle cx="749" cy="371" r="13" fill="#2a313c" />
          <circle cx="749" cy="371" r="5" fill="#c3c7cc" />
          <rect x="735" y="404" width="28" height="42" rx="3" fill="#c75d08" />
          <circle id="gs-lamp" cx="749" cy="320" r="9" fill={open > 0.95 ? '#3ddc84' : open > 0.02 ? '#ffc53d' : '#ff5a4d'} />
          {z <= 1.62 && carEl}
          <path d="M700 446h22v146h-22z" fill="#c3c7cc" />
          <path d="M716 446h6v146h-6z" fill="#8b9098" />
          <path d="M690 590h42v10h-42z" fill="#6b727c" />
          <rect x="684" y="396" width="52" height="66" rx="8" fill="#141c27" />
          <rect id="gs-reader" x="691" y="403" width="38" height="30" rx="4" fill={!ok ? '#3f7fd6' : denied ? '#e0453a' : '#2fae6a'} />
          <text id="gs-rtext" x="710" y="423" textAnchor="middle" fontFamily="Inter" fontWeight="700" fontSize="13" fill="#fff">
            {!ok ? 'TAP' : denied ? 'NO' : 'OK'}
          </text>
          <path d="M702 445h16M702 451h16" stroke="#56657a" strokeWidth="3" />
          <g id="gs-card" transform={`translate(${662 + 40 * tap} ${476 - 54 * tap}) rotate(-12)`} style={{ opacity: kind === 'guest' ? 0 : Math.min(1, tap * 4) }}>
            <rect x="-19" y="-12" width="38" height="24" rx="4" fill="#fff" />
            <path d="M-19-5h38v6h-38z" fill="#EAB308" />
          </g>
          <g transform="translate(92 0)" fontFamily="Inter" fontSize="16" fill="#fff">
            <rect x="24" y="582" width="260" height="36" rx="18" fill="#0F1722" opacity=".82" />
            <circle cx="45" cy="600" r="6" fill="#ff5a4d" />
            <text x="60" y="606">{T('Kamera Gerbang 1, Masuk', 'Gate 1 camera, Entry')}</text>
          </g>
        </svg>

        {!play && t <= 0.05 && (
          <button
            type="button"
            className="gs-big"
            aria-label={T('Putar simulasi', 'Play the simulation')}
            onClick={() => {
              setT(0);
              setPlay(true);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 4v16l13-8Z" />
            </svg>
          </button>
        )}

        {wait && (
          <div className="gs-ask">
            <p>{T('Tamu menunggu di gerbang. Anda petugasnya, izinkan masuk?', 'A visitor is waiting. You are the guard. Let them in?')}</p>
            <div className="buyrow">
              <button type="button" className="pill full sm" onClick={() => setDecision('yes')}>
                {T('Izinkan', 'Allow')}
              </button>
              <button type="button" className="pill sm" onClick={() => setDecision('no')}>
                {T('Tolak', 'Refuse')}
              </button>
            </div>
          </div>
        )}

        <div className="gs-bar">
          <button
            type="button"
            className="icon"
            onClick={() => {
              if (t >= end) {
                setT(0);
                setDecision(null);
                setLogged(false);
                setPlay(true);
              } else {
                setPlay(!play);
              }
            }}
          >
            {play ? '❚❚' : '▶'}
          </button>
          <input
            type="range"
            min={0}
            max={end}
            step={0.05}
            value={t}
            onChange={(e) => {
              setPlay(false);
              setT(Number(e.target.value));
            }}
          />
          <span>{t.toFixed(1)}s</span>
        </div>
      </div>

      <div className="gs-side">
        <fieldset className="hs-scenes">
          <legend>{T('Siapa yang datang?', 'Who is arriving?')}</legend>
          {(Object.keys(KINDS) as Kind[]).map((k) => (
            <button
              key={k}
              type="button"
              className="pill sm"
              aria-pressed={kind === k}
              onClick={() => selectKind(k)}
            >
              {T(...KINDS[k].label)}
            </button>
          ))}
        </fieldset>

        <div className="gs-now">
          <span className="soft">{T('Status palang', 'Barrier status')}</span>
          <b style={{ color: open > 0.97 ? '#5fe39a' : open < 0.03 ? undefined : '#ffc53d' }}>{statusText}</b>
          <p aria-live="polite">{caption}</p>
        </div>

        <dl className="gs-n">
          <div>
            <dt>{T('Penghuni', 'Residents')}</dt>
            <dd>{counts.resident}</dd>
          </div>
          <div>
            <dt>{T('Tamu', 'Visitors')}</dt>
            <dd>{counts.guest}</dd>
          </div>
          <div>
            <dt>{T('Ditolak', 'Refused')}</dt>
            <dd>{counts.deny}</dd>
          </div>
        </dl>

        <div>
          <h3>{T('Log akses', 'Access log')}</h3>
          <ul className="lines gs-log">
            {logs.length === 0 ? (
              <li>
                <span className="soft">{T('Belum ada kendaraan.', 'No vehicles yet.')}</span>
              </li>
            ) : (
              logs.map((l, idx) => (
                <li key={idx}>
                  <span>{l.time}</span>
                  <span>{l.plate}</span>
                  <span>{l.no ? T('Ditolak', 'Refused') : T('Masuk', 'Entered')}</span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
