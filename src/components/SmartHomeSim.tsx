'use client';

import React, { useState } from 'react';

type Product = {
  id: number;
  slug: string;
  category: string;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
  price: number | null;
  image: string;
};

type DeviceKey = 'main' | 'strip' | 'lamp' | 'wake' | 'ac' | 'tv' | 'air' | 'lock';

const DEVICES: [DeviceKey, string, number, number, string, string][] = [
  ['main', 'downlight-8', 33, 17.8, 'Lampu plafon', 'Ceiling lights'],
  ['strip', 'strip-2m', 56, 45, 'LED strip', 'LED strip'],
  ['lamp', 'bulb-12', 25.2, 58.5, 'Lampu tidur', 'Bedside lamp'],
  ['wake', 'clock-light', 28.6, 65.6, 'Wake up light', 'Wake up light'],
  ['ac', 'ir-display', 77, 15, 'AC', 'AC'],
  ['tv', 'ir-display', 77.2, 47, 'TV', 'TV'],
  ['air', 'plug', 85, 79, 'Pembersih udara', 'Air purifier'],
  ['lock', 'lock-z01', 96.2, 55, 'Kunci pintu', 'Door lock'],
];

const SCENES: Record<
  string,
  { label: [string, string]; state: Partial<Record<DeviceKey, number>> & { temp?: number; tint?: string }; say: [string, string] }
> = {
  pagi: {
    label: ['Pagi', 'Morning'],
    state: { main: 1, strip: 0, lamp: 0, wake: 1, ac: 0, tv: 0, air: 1, lock: 1 },
    say: ['Lampu bangun menyala seperti matahari terbit, AC berhenti.', 'The wake up light glows like sunrise and the AC stops.'],
  },
  santai: {
    label: ['Santai', 'Relax'],
    state: { main: 1, strip: 1, lamp: 1, wake: 0, ac: 1, temp: 24, tv: 0, air: 1, lock: 1, tint: '#ffb35c' },
    say: ['Cahaya hangat di seluruh ruangan, AC 24°.', 'Warm light all round, AC at 24°.'],
  },
  film: {
    label: ['Nonton', 'Movie'],
    state: { main: 0, strip: 1, lamp: 0, wake: 0, ac: 1, temp: 22, tv: 1, air: 1, lock: 1, tint: '#5f8dff' },
    say: ['Lampu plafon padam, LED strip menjadi biru, TV menyala.', 'Ceiling lights go off, the LED strip turns blue, the TV comes on.'],
  },
  tidur: {
    label: ['Tidur', 'Sleep'],
    state: { main: 0, strip: 0, lamp: 1, wake: 0, ac: 1, temp: 26, tv: 0, air: 1, lock: 1 },
    say: ['Tinggal satu lampu, pintu terkunci, AC naik ke 26°.', 'One lamp stays on, the door locks, the AC rises to 26°.'],
  },
  pergi: {
    label: ['Pergi', 'Away'],
    state: { main: 0, strip: 0, lamp: 0, wake: 0, ac: 0, tv: 0, air: 0, lock: 1 },
    say: ['Semua perangkat mati dan pintu terkunci.', 'Everything is off and the door is locked.'],
  },
};

const TINTS: [string, string, string][] = [
  ['#ffb35c', 'Hangat', 'Warm'],
  ['#f4f1e8', 'Putih', 'White'],
  ['#5f8dff', 'Biru', 'Blue'],
  ['#ff5fa2', 'Merah muda', 'Pink'],
  ['#42d6a4', 'Hijau', 'Green'],
];

const HOME_KIT: [string, number][] = [
  ['downlight-8', 2],
  ['strip-2m', 2],
  ['adaptor-1a', 1],
  ['bulb-12', 1],
  ['clock-light', 1],
  ['ir-display', 1],
  ['plug', 1],
  ['lock-z01', 1],
];

export default function SmartHomeSim({
  lang,
  products,
  onAddMany,
  onNavigate,
}: {
  lang: 'id' | 'en';
  products: Product[];
  onAddMany: (items: { product: Product; qty: number }[]) => void;
  onNavigate?: (route: string) => void;
}) {
  const [state, setState] = useState({
    main: 1,
    strip: 1,
    lamp: 1,
    wake: 0,
    ac: 1,
    temp: 24,
    tv: 0,
    air: 1,
    lock: 1,
    tint: '#ffb35c',
    scene: 'santai',
  });

  const T = (i: string, e: string) => (lang === 'id' ? i : e);
  const rp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

  const toggleDev = (k: DeviceKey) => {
    setState((prev) => ({ ...prev, [k]: prev[k] ? 0 : 1, scene: '' }));
  };

  const applyScene = (key: string) => {
    const s = SCENES[key];
    if (!s) return;
    setState((prev) => ({ ...prev, ...s.state, scene: key }));
  };

  const kitTotal = HOME_KIT.reduce((sum, [slug, qty]) => {
    const p = products.find((x) => x.slug === slug);
    return sum + (p?.price ?? 0) * qty;
  }, 0);

  const addKit = () => {
    const items = HOME_KIT.map(([slug, qty]) => {
      const p = products.find((x) => x.slug === slug);
      return p ? { product: p, qty } : null;
    }).filter(Boolean) as { product: Product; qty: number }[];
    if (items.length > 0) onAddMany(items);
  };

  const stageCls = [
    'hs',
    state.tv ? 'on-tv' : '',
    state.ac ? 'on-ac' : '',
    state.air ? 'on-air' : '',
    state.lock ? 'locked' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={stageCls} id="home-sim">
      <div className="hs-stage">
        <img className="dark" src="/img/room.jpg" alt={T('Kamar tidur dengan perangkat smart home', 'Bedroom with smart home devices')} />
        {(['main', 'strip', 'lamp', 'wake', 'tv'] as const).map((k) => (
          <div key={k} className={`lit ${k}`} style={{ opacity: state[k] ? 1 : 0 }}>
            <img src="/img/room.jpg" alt="" />
            <i style={k === 'strip' ? { background: state.tint } : undefined} />
          </div>
        ))}
        <svg viewBox="0 0 1200 762" aria-hidden="true">
          <defs>
            <clipPath id="tvclip">
              <path d="M874 303 976 291 978 433 874 407Z" />
            </clipPath>
          </defs>
          <g className="tvpic" clipPath="url(#tvclip)">
            <image href="/img/gate-pagi.jpg" x="850" y="285" width="160" height="152" preserveAspectRatio="xMidYMid slice" />
            <rect x="874" y="300" width="60" height="14" fill="#0F1722" opacity=".75" />
            <text x="880" y="311" fontSize="10" fill="#fff" fontFamily="Inter">
              {T('Gerbang 1', 'Gate 1')}
            </text>
          </g>
          <g className="wind" fill="none" stroke="#dff3ff" strokeWidth="2.5" strokeLinecap="round">
            <path d="M882 172c-14 26-34 34-40 62" />
            <path d="M904 166c-12 30-30 42-34 72" />
            <path d="M926 158c-10 32-24 46-28 78" />
          </g>
          <circle className="airled" cx="989" cy="547" r="7" fill="none" stroke="#5fd3ff" strokeWidth="3" />
          <circle className="lockled" cx="1153" cy="384" r="7" />
        </svg>
        {DEVICES.map(([k, , x, y, i, e]) => (
          <button
            key={k}
            type="button"
            className={`hs-dot ${state[k] ? 'on' : ''}`}
            style={{ left: `${x}%`, top: `${y}%` }}
            aria-pressed={!!state[k]}
            aria-label={T(i, e)}
            onClick={() => toggleDev(k)}
          >
            <i />
          </button>
        ))}
      </div>

      <div className="hs-panel">
        <fieldset className="hs-scenes">
          <legend>{T('Pilih suasana', 'Choose a scene')}</legend>
          {Object.entries(SCENES).map(([k, s]) => (
            <button
              key={k}
              type="button"
              className="pill sm"
              aria-pressed={state.scene === k}
              onClick={() => applyScene(k)}
            >
              {T(...s.label)}
            </button>
          ))}
        </fieldset>

        <p className="soft" id="hs-say" aria-live="polite">
          {state.scene && SCENES[state.scene] ? T(...SCENES[state.scene].say) : ''}
        </p>

        <ul className="lines hs-list">
          {DEVICES.map(([k, slug, , , i, e]) => (
            <li key={k}>
              <a
                href={`#p-${slug}`}
                onClick={(ev) => {
                  ev.preventDefault();
                  onNavigate?.(`p-${slug}`);
                }}
              >
                {T(i, e)}
              </a>
              {k === 'ac' ? (
                <span className="hs-temp">
                  <button type="button" aria-label={T('Turunkan suhu', 'Lower temperature')} onClick={() => setState((p) => ({ ...p, temp: Math.max(16, p.temp - 1) }))}>
                    −
                  </button>
                  <output id="hs-temp">{state.temp}°</output>
                  <button type="button" aria-label={T('Naikkan suhu', 'Raise temperature')} onClick={() => setState((p) => ({ ...p, temp: Math.min(30, p.temp + 1) }))}>
                    +
                  </button>
                </span>
              ) : k === 'strip' ? (
                <span className="hs-tints">
                  {TINTS.map(([c, a, b]) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={T(a, b)}
                      aria-pressed={state.tint === c}
                      onClick={() => setState((p) => ({ ...p, tint: c }))}
                    >
                      <i style={{ background: c }} />
                    </button>
                  ))}
                </span>
              ) : (
                <span />
              )}
              <button
                type="button"
                className={`sw ${state[k] ? 'on' : ''}`}
                role="switch"
                aria-checked={!!state[k]}
                aria-label={T(i, e)}
                onClick={() => toggleDev(k)}
              >
                <i />
              </button>
            </li>
          ))}
        </ul>

        <div className="sum">
          <div className="bud" style={{ display: 'block' }}>
            {T('Perangkat di simulasi ini', 'The devices in this simulation')}
            <br />
            <b>{rp(kitTotal)}</b>
          </div>
          <button type="button" className="pill full" onClick={addKit}>
            {T('Masukkan ke keranjang', 'Add to cart')}
          </button>
        </div>
      </div>
    </div>
  );
}
