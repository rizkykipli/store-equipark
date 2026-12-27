'use client';

import React, { useState, useMemo, useRef } from 'react';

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

type SamplePin = {
  slug: string;
  name: string;
  price: number;
  qty: number;
  x: number;
  y: number;
  whyId: string;
  whyEn: string;
};

const SAMPLE_PINS: SamplePin[] = [
  { slug: 'bulb-12', name: 'Light Bulb 12W RGBWW', price: 166000, qty: 1, x: 0.251, y: 0.565, whyId: 'Mengganti bohlam lampu tidur agar bisa redup dari ponsel.', whyEn: 'Replaces the bedside bulb so you can dim it from your phone.' },
  { slug: 'strip-2m', name: 'LED Strip 2M', price: 299000, qty: 2, x: 0.515, y: 0.456, whyId: 'Cahaya tidak langsung di atas panel kayu.', whyEn: 'Indirect light above the wood panelling.' },
  { slug: 'ir-display', name: 'IR Remote with Display', price: 320000, qty: 1, x: 0.8, y: 0.626, whyId: 'Mengatur AC dan TV, sekaligus menampilkan suhu kamar.', whyEn: 'Runs the AC and TV and shows the room temperature.' },
  { slug: 'switch-2', name: 'Smart Switch 2 Gang', price: 285000, qty: 1, x: 0.889, y: 0.492, whyId: 'Menggantikan sakelar di dekat pintu.', whyEn: 'Replaces the switch by the door.' },
  { slug: 'downlight-8', name: 'Downlight Beacon Panel 8W', price: 138000, qty: 2, x: 0.394, y: 0.178, whyId: 'Dua titik lampu plafon yang sudah ada.', whyEn: 'Fits the two existing ceiling light points.' },
  { slug: 'clock-light', name: 'Wake Up Light', price: 450000, qty: 1, x: 0.285, y: 0.665, whyId: 'Membangunkan Anda dengan cahaya matahari terbit.', whyEn: 'Wakes you with sunrise light.' },
  { slug: 'lock-z01', name: 'Door Lock Z01', price: 1116000, qty: 1, x: 0.959, y: 0.545, whyId: 'Masuk kamar tanpa kunci fisik.', whyEn: 'Enter without a physical key.' },
  { slug: 'curtain-24', name: 'Smart Curtain 2.4M', price: 1850000, qty: 1, x: 0.28, y: 0.075, whyId: 'Tirai samping tempat tidur terbuka sesuai jadwal.', whyEn: 'Opens the bedside curtains on a schedule.' },
  { slug: 'plug', name: 'Smart Plug', price: 145000, qty: 1, x: 0.85, y: 0.77, whyId: 'Menjadwalkan pembersih udara dan memantau listriknya.', whyEn: 'Schedules the air purifier and tracks its energy use.' },
];

export default function RoomPlanner({
  lang,
  products,
  aiEndpoint,
  onAddMany,
  onNavigate,
  mode = 'mini',
}: {
  lang: 'id' | 'en';
  products: Product[];
  aiEndpoint?: string;
  onAddMany: (items: { product: Product; qty: number }[]) => void;
  onNavigate?: (route: string) => void;
  mode?: 'mini' | 'full';
}) {
  const [budget, setBudget] = useState(5000000);
  const [photo, setPhoto] = useState<string>('/img/room.jpg');
  const [isSample, setIsSample] = useState(true);
  const [goals, setGoals] = useState<string[]>([]);
  const [removed, setRemoved] = useState<Record<string, boolean>>({});
  const [activePin, setActivePin] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const T = (i: string, e: string) => (lang === 'id' ? i : e);
  const rp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

  const toggleGoal = (g: string) => {
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const fitted = useMemo(() => {
    const out: (SamplePin & { product?: Product })[] = [];
    let sum = 0;
    for (const pin of SAMPLE_PINS) {
      if (removed[pin.slug]) continue;
      const dbProd = products.find((p) => p.slug === pin.slug);
      const price = dbProd?.price ?? pin.price;
      for (let q = pin.qty; q > 0; q--) {
        if (sum + price * q <= budget) {
          sum += price * q;
          out.push({
            ...pin,
            qty: q,
            price,
            name: dbProd ? T(dbProd.nameId, dbProd.nameEn) : pin.name,
            product: dbProd,
          });
          break;
        }
      }
    }
    return { items: out, total: sum };
  }, [budget, products, removed, lang]);

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      setPhoto(dataUrl);
      setIsSample(false);
      if (aiEndpoint) {
        setBusy(true);
        try {
          const res = await fetch(aiEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: `Budget: Rp ${budget}. Priorities: ${goals.join(', ') || 'balanced'}`,
              image: dataUrl,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            setAiNote(data.text || '');
            if (data.image) setPhoto(data.image);
          }
        } catch {
          // fallback
        } finally {
          setBusy(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const addAllToCart = () => {
    const toAdd = fitted.items.map((i, idx) => ({
      product: i.product ?? {
        id: -(idx + 1),
        slug: i.slug,
        category: 'smarthome',
        nameId: i.name,
        nameEn: i.name,
        descId: i.whyId,
        descEn: i.whyEn,
        price: i.price,
        image: '/img/room.jpg',
      },
      qty: i.qty,
    }));
    if (toAdd.length > 0) onAddMany(toAdd);
  };

  const full = mode === 'full';

  return (
    <div className="plan">
      <div className="stage">
        <img src={photo} alt={isSample ? T('Contoh kamar tidur', 'Example bedroom') : T('Foto ruangan Anda', 'Your room photo')} />
        {isSample && <span className="tag">{T('Contoh ruangan', 'Example room')}</span>}
        {fitted.items.map((s, i) => {
          const cls = `pin ${s.x > 0.72 ? 'r' : s.x < 0.28 ? 'l' : ''} ${s.y < 0.3 ? 'b' : ''} ${activePin === s.slug ? 'on' : ''}`;
          return (
            <button
              key={s.slug}
              type="button"
              className={cls}
              style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
              onClick={() => setActivePin(activePin === s.slug ? null : s.slug)}
              aria-label={`${i + 1}. ${s.name}`}
            >
              <i>{i + 1}</i>
              <b
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 34,
                  width: 1.5,
                  height: 10,
                  background: '#EAB308',
                  transform: 'translateX(-50%)',
                  pointerEvents: 'none',
                }}
              />
              <em
                style={{
                  position: 'absolute',
                  top: 44,
                  left: s.x > 0.72 ? 'auto' : s.x < 0.28 ? 0 : '50%',
                  right: s.x > 0.72 ? 0 : 'auto',
                  transform: s.x > 0.72 || s.x < 0.28 ? 'none' : 'translateX(-50%)',
                  background: 'rgba(15, 23, 34, 0.9)',
                  color: '#F3F5F8',
                  fontStyle: 'normal',
                  fontSize: 11,
                  fontWeight: 500,
                  padding: '2px 7px',
                  borderRadius: 6,
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  border: '1px solid rgba(234, 179, 8, 0.45)',
                  backdropFilter: 'blur(4px)',
                }}
              >
                {s.name}
              </em>
              <span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img
                    src={s.product?.image || '/img/p/53.jpg'}
                    alt=""
                    style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                  />
                  <div>
                    {s.name}
                    <br />
                    {rp(s.price * s.qty)}
                  </div>
                </div>
              </span>
            </button>
          );
        })}
        {busy && (
          <div className="busy" role="status">
            <h3>{T('Melihat ruangan Anda', 'Looking at your room')}</h3>
            <p>{T('Mencari titik yang pas untuk setiap produk.', 'Finding the right spot for each product.')}</p>
          </div>
        )}
      </div>

      <div className="ctl">
        {full && (
          <div
            className={`drop ${dragOver ? 'over' : ''}`}
            id="drop"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file) processFile(file);
            }}
          >
            <p>
              {isSample
                ? T('Unggah foto ruangan yang terang dan memperlihatkan plafon serta dinding.', 'Upload a bright photo that shows the ceiling and walls.')
                : T('Foto Anda siap. Atur budget dan prioritas di bawah.', 'Your photo is ready. Set a budget and priorities below.')}
            </p>
            <input ref={fileRef} type="file" id="room-file" accept="image/*" hidden onChange={handlePhotoUpload} />
            <div className="buyrow">
              <button type="button" className={`pill ${isSample ? 'full' : ''}`} onClick={() => fileRef.current?.click()}>
                {isSample ? T('Pilih foto ruangan', 'Choose a room photo') : T('Ganti foto', 'Change photo')}
              </button>
              {!isSample && (
                <button
                  type="button"
                  className="pill"
                  onClick={() => {
                    setPhoto('/img/room.jpg');
                    setIsSample(true);
                    setAiNote('');
                  }}
                >
                  {T('Lihat contoh', 'See the example')}
                </button>
              )}
            </div>
            <p className="soft" style={{ fontSize: 14 }}>
              {T(
                'Foto dikirim ke layanan AI hanya untuk membuat rekomendasi. Equipark tidak menyimpannya.',
                'Your photo goes to an AI service only to create the plan. Equipark does not keep it.'
              )}{' '}
              <a href="#privasi" onClick={(e) => { e.preventDefault(); onNavigate?.('retur'); }}>
                {T('Kebijakan privasi', 'Privacy policy')}
              </a>
            </p>
          </div>
        )}

        <div>
          <div className="bud">
            <label htmlFor={`budget-${mode}`}>{T('Budget Anda', 'Your budget')}</label>
            <output id="bud-out">{rp(budget)}</output>
          </div>
          <input
            type="range"
            id={`budget-${mode}`}
            min={500000}
            max={20000000}
            step={250000}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
          />
        </div>

        {full && (
          <fieldset>
            <legend>{T('Yang paling penting (boleh lebih dari satu)', 'What matters most (choose any)')}</legend>
            {[
              ['cahaya', T('Pencahayaan', 'Lighting')],
              ['keamanan', T('Keamanan', 'Security')],
              ['nyaman', T('Kenyamanan', 'Comfort')],
              ['hewan', T('Hewan peliharaan', 'Pets')],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                className="pill sm"
                aria-pressed={goals.includes(k)}
                onClick={() => toggleGoal(k)}
              >
                {label}
              </button>
            ))}
          </fieldset>
        )}

        {aiNote && <p className="note">{aiNote}</p>}

        {fitted.items.length > 0 ? (
          <>
            <ul className="lines pick">
              {fitted.items.map((s, idx) => (
                <li
                  key={s.slug}
                  className={activePin === s.slug ? 'on' : ''}
                  onClick={() => setActivePin(activePin === s.slug ? null : s.slug)}
                >
                  <span className="no">{idx + 1}</span>
                  <a href={`#p-${s.slug}`} onClick={(e) => { e.preventDefault(); onNavigate?.(`p-${s.slug}`); }}>
                    {s.qty > 1 ? `${s.qty} × ` : ''}{s.name}
                  </a>
                  <span className="q">
                    {rp(s.price * s.qty)}
                    {full && (
                      <button
                        type="button"
                        aria-label={T('Hapus', 'Remove')}
                        onClick={(e) => {
                          e.stopPropagation();
                          setRemoved((prev) => ({ ...prev, [s.slug]: true }));
                        }}
                      >
                        ×
                      </button>
                    )}
                  </span>
                  {full && <small>{T(s.whyId, s.whyEn)}</small>}
                </li>
              ))}
            </ul>

            <div className="meter">
              <i style={{ width: `${Math.min(100, (fitted.total / budget) * 100)}%` }} />
            </div>

            <div className="sum">
              <div className="bud" style={{ display: 'block' }}>
                {T('Total produk', 'Product total')}
                <br />
                <b>{rp(fitted.total)}</b>
                <br />
                <span className="soft" style={{ fontSize: 15 }}>
                  {T('Sisa budget', 'Left over')} {rp(Math.max(0, budget - fitted.total))}
                </span>
              </div>
              {full ? (
                <button type="button" className="pill full" onClick={addAllToCart}>
                  {T('Masukkan semua ke keranjang', 'Add all to cart')}
                </button>
              ) : (
                <a
                  className="pill full"
                  href="#desain-ruangan"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate?.('desain-ruangan');
                  }}
                >
                  {T('Pakai foto ruangan saya', 'Use my own room photo')}
                </a>
              )}
            </div>

            {full && (
              <p className="soft" style={{ fontSize: 14 }}>
                {T(
                  'Rekomendasi AI bisa keliru. Periksa ukuran, jalur kabel, dan posisi sebelum membeli. Ongkos kirim dan pemasangan belum termasuk.',
                  'AI suggestions can be wrong. Check sizes, wiring and positions before buying. Shipping and installation are not included.'
                )}
              </p>
            )}
          </>
        ) : (
          <p className="note">{T('Belum ada produk yang masuk budget ini. Naikkan budget sedikit.', 'No product fits this budget yet. Raise it a little.')}</p>
        )}
      </div>
    </div>
  );
}
