'use client';

import React, { useState, useMemo, useEffect } from 'react';
import '@/app/equipark.css';
import RoomPlanner from '@/components/RoomPlanner';
import SmartHomeSim from '@/components/SmartHomeSim';
import GateSim from '@/components/GateSim';

type StoreConfig = {
  id: number;
  email: string;
  company: string;
  address: string;
  shipDaysMin: number;
  shipDaysMax: number;
  returnDays: number;
  warrantyDays: number;
  policyDateId: string;
  policyDateEn: string;
  checkoutUrl: string;
  aiEndpoint: string;
} | null;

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
  specsJson?: string;
};

type PageContent = {
  id: number;
  slug: string;
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
};

type CartItem = { product: Product; qty: number };

export default function StorefrontClient({
  config,
  products,
  pages,
  initialPendingOrders = [],
  initialCart = [],
  initialCustomer = null,
}: {
  config: StoreConfig;
  products: Product[];
  pages: PageContent[];
  initialPendingOrders?: { id: number; total: number; method: string; status?: string; items?: { productId: number; name: string; qty: number; unitPrice: number }[] }[];
  initialCart?: CartItem[];
  initialCustomer?: { name: string; phone: string; address: string } | null;
}) {
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [route, setRoute] = useState<string>('beranda');
  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(initialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string>('');
  const [showCheckout, setShowCheckout] = useState(false);

  const [orderForm, setOrderForm] = useState({
    name: initialCustomer?.name || '',
    email: '',
    phone: initialCustomer?.phone || '',
    address: initialCustomer?.address || '',
    paymentMethod: 'manual_transfer',
  });
  const [orderList, setOrderList] = useState<{ id: number; total: number; method: string; status?: string; items?: { productId: number; name: string; qty: number; unitPrice: number }[] }[]>(initialPendingOrders);
  const [activeOrder, setActiveOrder] = useState<{ id: number; total: number; method: string; status?: string; items?: { productId: number; name: string; qty: number; unitPrice: number }[] } | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [zoomItem, setZoomItem] = useState<{ img: string; name: string; qty: number; unitPrice: number; desc?: string; specs?: [string, string][] } | null>(null);
  const [processedOrder, setProcessedOrder] = useState<{ id: number; total: number; method: string } | null>(null);
  const [surveyForm, setSurveyForm] = useState({ name: '', phone: '', place: '', need: '', note: '' });
  const [surveySent, setSurveySent] = useState(false);
  const [calcType, setCalcType] = useState('kanopi-solarflat');
  const [calcM, setCalcM] = useState(12);
  const [searchQ, setSearchQ] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [prodQty, setProdQty] = useState(1);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const compact = cart.map((c) => ({ id: c.product.id, qty: c.qty }));
    document.cookie = `equipark_cart=${encodeURIComponent(JSON.stringify(compact))}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
  }, [cart]);

  const T = (i: string, e: string) => (lang === 'id' ? i : e);
  const rp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const ex = prev.find((c) => c.product.id === product.id);
      if (ex) return prev.map((c) => (c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { product, qty: 1 }];
    });
    showToast(T(`${product.nameId} ditambahkan ke keranjang`, `${product.nameEn} added to cart`));
  };

  const addManyToCart = (items: { product: Product; qty: number }[]) => {
    setCart((prev) => {
      const next = [...prev];
      for (const { product, qty } of items) {
        const idx = next.findIndex((c) => c.product.id === product.id);
        if (idx >= 0) next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        else next.push({ product, qty });
      }
      return next;
    });
    setCartOpen(true);
    showToast(T('Produk rekomendasi ditambahkan ke keranjang', 'Recommended products added to cart'));
  };

  const updateQty = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.product.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartCount = cart.reduce((s, x) => s + x.qty, 0);
  const cartTotal = cart.reduce((s, x) => s + (x.product.price ?? 0) * x.qty, 0);

  const navigate = (r: string) => {
    setRoute(r);
    setMenuOpen(false);
    if (typeof window !== 'undefined') {
      const targetHash = `#${r}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  useEffect(() => {
    const syncFromHash = () => {
      const h = decodeURIComponent(window.location.hash.slice(1)) || 'beranda';
      setRoute(h);
      setMenuOpen(false);
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    try {
      localStorage.removeItem('equipark-customer-info');
      localStorage.removeItem('equipark-pending-order');
      const savedReceipt = localStorage.getItem('equipark-pending-receipt');
      if (savedReceipt) setReceiptPreview(savedReceipt);
    } catch {
      // ignore storage errors
    }
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: orderForm.name,
        customerEmail: orderForm.email,
        customerPhone: orderForm.phone,
        address: orderForm.address,
        paymentMethod: orderForm.paymentMethod,
        items: cart.map((i) => ({ productId: i.product.id, qty: i.qty })),
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setCart([]);
      setShowCheckout(false);
      const pending = {
        id: created.id,
        total: created.totalAmount,
        method: orderForm.paymentMethod,
        status: created.status || 'pending',
        items: cart.map((c) => ({ productId: c.product.id, name: T(c.product.nameId, c.product.nameEn), qty: c.qty, unitPrice: c.product.price ?? 0 })),
      };
      setActiveOrder(pending);
      setOrderList((prev) => [pending, ...prev.filter((o) => o.id !== pending.id)].slice(0, 10));
      try {
        localStorage.setItem('equipark-pending-order', JSON.stringify(pending));
      } catch {
        // ignore
      }
      showToast(T('Pesanan berhasil dibuat!', 'Order placed!'));
    } else {
      showToast(T('Gagal membuat pesanan.', 'Failed to place order.'));
    }
  };

  const handleSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/survey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: surveyForm.name,
        phone: surveyForm.phone,
        address: surveyForm.place,
        notes: `${surveyForm.need ? `[${surveyForm.need}] ` : ''}${surveyForm.note}`,
      }),
    });
    if (res.ok) {
      setSurveySent(true);
      setSurveyForm({ name: '', phone: '', place: '', need: '', note: '' });
      showToast(T('Permintaan survei terkirim!', 'Survey request sent!'));
    } else {
      showToast(T('Gagal mengirim permintaan survei.', 'Failed to send survey request.'));
    }
  };

  const filteredProducts = useMemo(() => {
    let list = products;
    if (route === 'belanja-cctv') list = products.filter((p) => p.category === 'cctv');
    else if (route === 'belanja-smarthome') list = products.filter((p) => p.category === 'smarthome');
    else if (route === 'access-control') list = products.filter((p) => p.category === 'access-control');
    else if (route === 'kanopi') list = products.filter((p) => p.category === 'kanopi');

    const q = searchQ.trim().toLowerCase();
    if (q) {
      list = list.filter((p) => p.nameId.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q));
    }
    if (sortBy === 'low') {
      list = [...list].sort((a, b) => (a.price ?? 9e12) - (b.price ?? 9e12));
    } else if (sortBy === 'high') {
      list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return list;
  }, [route, products, searchQ, sortBy]);

  const homePage = pages.find((p) => p.slug === 'beranda');
  const returPage = pages.find((p) => p.slug === 'retur');

  const renderCard = (p: Product) => (
    <article className="item" key={p.id}>
      <a className="ph" href={`#p-${p.slug}`} onClick={(e) => { e.preventDefault(); navigate(`p-${p.slug}`); }} tabIndex={-1} aria-hidden="true">
        <img src={p.image} alt="" loading="lazy" width={720} height={680} />
      </a>
      <h3>
        <a href={`#p-${p.slug}`} onClick={(e) => { e.preventDefault(); navigate(`p-${p.slug}`); }}>
          {T(p.nameId, p.nameEn)}
        </a>
      </h3>
      <div className="row">
        <span className="price">{p.price ? rp(p.price) : T('Harga sesuai ukuran', 'Priced on request')}</span>
        {p.price ? (
          <button type="button" className="pill sm" onClick={() => addToCart(p)}>
            {T('+ Keranjang', '+ Cart')}
          </button>
        ) : (
          <a className="pill sm" href="#survei" onClick={(e) => { e.preventDefault(); navigate('survei'); }}>
            {T('Minta harga', 'Ask for a price')}
          </a>
        )}
      </div>
    </article>
  );

  const selectedProduct = route.startsWith('p-') ? products.find((p) => p.slug === route.slice(2)) : null;

  return (
    <>
      <a className="skip" href="#main" id="skip">
        {T('Langsung ke konten', 'Skip to content')}
      </a>

      <header id="top">
        <div className="bar">
          <div>
            <button
              type="button"
              className="icon burger"
              aria-expanded={menuOpen}
              aria-label="Menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 8h16M4 16h16" />
              </svg>
            </button>
            <nav className={menuOpen ? 'open' : ''} aria-label={T('Utama', 'Main')}>
              <a href="#beranda" aria-current={route === 'beranda' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); navigate('beranda'); }}>
                {T('Beranda', 'Home')}
              </a>
              <a href="#access-control" aria-current={route === 'access-control' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); navigate('access-control'); }}>
                Access Control
              </a>
              <a href="#belanja-cctv" aria-current={route === 'belanja-cctv' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); navigate('belanja-cctv'); }}>
                CCTV
              </a>
              <a href="#kanopi" aria-current={route === 'kanopi' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); navigate('kanopi'); }}>
                {T('Kanopi', 'Canopy')}
              </a>
              <a href="#belanja-smarthome" aria-current={route === 'belanja-smarthome' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); navigate('belanja-smarthome'); }}>
                Smart Home
              </a>
              <a href="#desain-ruangan" className="only" onClick={(e) => { e.preventDefault(); navigate('desain-ruangan'); }}>
                {T('Desain dengan AI', 'Design with AI')}
              </a>
            </nav>
          </div>

          <a className="logo" href="#beranda" aria-label="Equipark" onClick={(e) => { e.preventDefault(); navigate('beranda'); }}>
            <img src="/img/logo.png" alt="Equipark, every space matters" width={720} height={190} />
          </a>

          <div className="tools">
            <div className="lang" role="group" aria-label={T('Bahasa', 'Language')}>
              <button type="button" aria-pressed={lang === 'id'} onClick={() => setLang('id')}>ID</button>
              <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
            </div>
            <a className="pill" href="#desain-ruangan" onClick={(e) => { e.preventDefault(); navigate('desain-ruangan'); }}>
              {T('Desain dengan AI', 'Design with AI')}
            </a>
            <button type="button" className="icon" aria-label={`${T('Keranjang', 'Cart')}, ${cartCount}`} onClick={() => setCartOpen(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 8h14l1 13H4L5 8Z" />
                <path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10" />
              </svg>
              {cartCount > 0 && <b>{cartCount}</b>}
            </button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {route === 'beranda' && (
          <>
            <section className="hero">
              <div className="intro">
                <div className="say">
                  <h1>Every Space Matters</h1>
                  <p>
                    {T(
                      'Equipark adalah bagian dari Reunion Grup, di bawah PT Reuni Teknologi Indonesia. Kami menghadirkan teknologi IoT mulai dari pintu gerbang (access control) sampai dengan dapur penghuni.',
                      'Equipark is part of Reunion Grup, under PT Reuni Teknologi Indonesia. We bring IoT technology from the front gate (access control) all the way to the residents’ kitchen.'
                    )}
                  </p>
                  <p className="soft">
                    {T(
                      'Platform ini diharapkan membantu para developer dan pemilik properti dalam menyelesaikan problem access control dan kebutuhan properti berbasis IoT, mulai dari pintu gerbang sampai dengan dapur.',
                      'This platform is intended to help developers and property owners solve access control problems and meet their IoT-based property needs, from the front gate to the kitchen.'
                    )}
                  </p>
                  <p className="soft">
                    {T(
                      'Kami juga menyediakan fitur Interactive Simulator Smart Home by Bardi untuk memberikan gambaran kehadiran smart home pada space Anda.',
                      'We also provide the Smart Home by Bardi Interactive Simulator, to give you a picture of what a smart home would be like in your space.'
                    )}
                  </p>
                  <p className="soft">
                    {T(
                      'Equipark memiliki keyakinan bahwa pengalaman menggunakan teknologi Smart Home by Bardi bukan hanya untuk rumah, namun juga untuk penghuni kosan dan apartemen yang mengedepankan kenyamanan dan pengalaman teknologi IoT dalam genggaman smartphone.',
                      'Equipark believes that Smart Home by Bardi technology is not only for houses, but also for people living in boarding houses and apartments who value comfort and the experience of IoT technology in the palm of their hand.'
                    )}
                  </p>
                  <a className="pill full" href="#belanja" onClick={(e) => { e.preventDefault(); navigate('belanja'); }}>
                    {T('Belanja semua produk', 'Shop all products')}
                  </a>
                </div>
                <img
                  className="host"
                  src="/img/pramuniaga.webp"
                  width={1664}
                  height={1547}
                  alt={T('Pramuniaga Equipark dan Bardi', 'Equipark and Bardi sales associate')}
                />
              </div>
              <div className="panels">
                {[
                  ['access-control', 'hero-gate', 'Access Control', '58% 50%'],
                  ['belanja-cctv', 'hero-cctv', 'CCTV', '62% 50%'],
                  ['kanopi', 'hero-kanopi', T('Kanopi & Solarflat', 'Canopy & Solarflat'), '66% 50%'],
                  ['belanja-smarthome', 'hero-home', 'Smart Home', '40% 50%'],
                ].map(([h, i, t, o]) => (
                  <a key={h} href={`#${h}`} onClick={(e) => { e.preventDefault(); navigate(h); }}>
                    <img src={`/img/${i}.jpg`} alt="" style={{ objectPosition: o }} />
                    <span className="t">{t}</span>
                    <span className="c" aria-hidden="true">{T('Lihat', 'View')}</span>
                    <span className="v" aria-hidden="true">→ {T('Lihat', 'View')}</span>
                  </a>
                ))}
              </div>
            </section>

            <section className="band">
              <div className="head">
                <div>
                  <h2>{T('Coba kendalikan ruangan ini', 'Try controlling this room')}</h2>
                  <p className="soft">
                    {T(
                      'Pilih suasana, nyalakan perangkat satu per satu, atau ubah warna lampu dan suhu AC.',
                      'Pick a scene, toggle devices one by one, or change the light colour and AC temperature.'
                    )}
                  </p>
                </div>
              </div>
              <SmartHomeSim lang={lang} products={products} onAddMany={addManyToCart} onNavigate={navigate} />
            </section>

            <section className="band" style={{ paddingTop: 0 }}>
              <div className="head">
                <div>
                  <h2>{T('Foto ruangan Anda, AI yang menata', 'Snap your room, let AI plan it')}</h2>
                  <p className="soft">
                    {T(
                      'Unggah foto, geser budget, dan lihat produk BARDI yang pas tepat di posisinya. Coba geser budget pada contoh ini.',
                      'Upload a photo, set a budget and see the right BARDI products exactly where they go. Try moving the budget on this example.'
                    )}
                  </p>
                </div>
              </div>
              <RoomPlanner lang={lang} products={products} aiEndpoint={config?.aiEndpoint} onAddMany={addManyToCart} onNavigate={navigate} mode="mini" />
            </section>

            <section className="duo">
              <a href="#access-control" onClick={(e) => { e.preventDefault(); navigate('access-control'); }}>
                <img src="/img/gate-pagi.jpg" alt="" loading="lazy" style={{ objectPosition: '50% 50%' }} />
                <span>
                  <h2>{T('Gerbang cluster yang terpantau', 'A gate you can keep an eye on')}</h2>
                  <p>{T('Barrier gate, RFID, CCTV, dan dashboard akses. Mulai 25 jutaan, sudah termasuk pemasangan.', 'Barrier gate, RFID, CCTV and an access dashboard. From around Rp 25 million, installation included.')}</p>
                  <b className="pill">{T('Lihat paket gate', 'See gate packages')}</b>
                </span>
              </a>
              <a href="#kanopi" onClick={(e) => { e.preventDefault(); navigate('kanopi'); }}>
                <img src="/img/hero-kanopi.jpg" alt="" loading="lazy" />
                <span>
                  <h2>{T('Kanopi yang ikut arsitektur rumah', 'Canopies that suit the house')}</h2>
                  <p>{T('Lima pilihan atap, dari Alderon sampai kaca tempered. Mulai Rp 650.000 per meter.', 'Five roof types, from Alderon to tempered glass. From Rp 650,000 per metre.')}</p>
                  <b className="pill">{T('Minta survei', 'Request a survey')}</b>
                </span>
              </a>
            </section>

            <section className="band">
              <div className="head">
                <div>
                  <h2>{T('Coba kendalikan ruangan ini', 'Try controlling this room')}</h2>
                  <p className="soft">
                    {T(
                      'Pilih suasana, nyalakan perangkat satu per satu, atau ubah warna lampu dan suhu AC.',
                      'Pick a scene, toggle devices one by one, or change the light colour and AC temperature.'
                    )}
                  </p>
                </div>
              </div>
              <SmartHomeSim lang={lang} products={products} onAddMany={addManyToCart} onNavigate={navigate} />
            </section>

            <section className="band" style={{ paddingTop: 0 }}>
              <div className="head">
                <div>
                  <h2>{T('Produk pilihan', 'Featured products')}</h2>
                </div>
                <a className="pill" href="#belanja" onClick={(e) => { e.preventDefault(); navigate('belanja'); }}>
                  {T('Semua produk', 'All products')}
                </a>
              </div>
              <div className="grid four">{products.slice(0, 8).map(renderCard)}</div>
            </section>

            <section className="band" style={{ paddingTop: 0 }}>
              <div className="facts">
                <div>
                  <h3>{T('Kirim ke seluruh Indonesia', 'Delivery across Indonesia')}</h3>
                  <p className="soft">{T(`Perkiraan tiba ${config?.shipDaysMin ?? 3} sampai ${config?.shipDaysMax ?? 5} hari.`, `Arrives in about ${config?.shipDaysMin ?? 3} to ${config?.shipDaysMax ?? 5} days.`)}</p>
                </div>
                <div>
                  <h3>{T('Survei gratis', 'Free site survey')}</h3>
                  <p className="soft">{T('Untuk gate dan kanopi. Kanopi di wilayah Jabodetabek.', 'For gates and canopies. Canopies within Greater Jakarta.')}</p>
                </div>
                <div>
                  <h3>{T(`Garansi ${config?.warrantyDays ?? 90} hari`, `${config?.warrantyDays ?? 90}-day warranty`)}</h3>
                  <p className="soft">{T('Untuk pemasangan access control dan kanopi.', 'On access control and canopy installations.')}</p>
                </div>
                <div>
                  <h3>{T(`Retur ${config?.returnDays ?? 5} hari`, `${config?.returnDays ?? 5}-day returns`)}</h3>
                  <p className="soft">
                    {T('Untuk produk BARDI.', 'On BARDI products.')}{' '}
                    <a href="#retur" onClick={(e) => { e.preventDefault(); navigate('retur'); }}>
                      {T('Lihat syaratnya', 'See the conditions')}
                    </a>
                  </p>
                </div>
              </div>
            </section>
          </>
        )}

        {(route === 'belanja' || route === 'belanja-cctv' || route === 'belanja-smarthome') && (
          <div className="page">
            <div className="head">
              <div className={route !== 'belanja' ? 'full' : undefined}>
                {route === 'belanja-cctv' ? (
                  <div className="brand cctv">
                    <h1>CCTV by Bardi</h1>
                    <img src="/img/bardi.jpg" alt="Bardi, Always in Control" width={360} height={360} />
                  </div>
                ) : route === 'belanja-smarthome' ? (
                  <>
                    <div className="brand smarthome">
                      <h1>Smart Home by Bardi</h1>
                      <img src="/img/bardi.jpg" alt="Bardi, Always in Control" width={360} height={360} />
                    </div>
                    <p className="soft">
                      {T('Tidak yakin mulai dari mana?', 'Not sure where to start?')}{' '}
                      <a href="#desain-ruangan" onClick={(e) => { e.preventDefault(); navigate('desain-ruangan'); }}>
                        {T('Biarkan AI memilihkan dari foto ruangan Anda', 'Let AI choose from a photo of your room')}
                      </a>
                      .
                    </p>
                  </>
                ) : (
                  <h1>{T('Semua produk', 'All products')}</h1>
                )}
              </div>
              <div className="find">
                <input
                  type="search"
                  id="q"
                  placeholder={T('Cari produk...', 'Search products...')}
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                />
                <select id="sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label={T('Urutkan', 'Sort')}>
                  <option value="default">{T('Urutan standar', 'Default order')}</option>
                  <option value="low">{T('Harga terendah', 'Lowest price')}</option>
                  <option value="high">{T('Harga tertinggi', 'Highest price')}</option>
                </select>
              </div>
            </div>
            {route === 'belanja-smarthome' && (
              <section className="about" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, margin: '32px 0' }}>
                <div>
                  <h2>{T('Tentang Bardi', 'About Bardi')}</h2>
                  <p className="soft" style={{ marginTop: 8, marginBottom: 24 }}>
                    {T(
                      'Bardi membuat perangkat smart home yang memberi Anda kendali penuh atas rumah dan membuat hidup lebih mudah.',
                      'Bardi makes smart home devices that give you full control over your home and make life easier.'
                    )}
                  </p>
                  <div className="facts" style={{ gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                    <div>
                      <h3>{T('Garansi 1 tahun', '1-year warranty')}</h3>
                      <p className="soft">{T('Garansi produk dari brand Bardi: diperbaiki, atau diganti baru jika tidak bisa. Klaimnya dibantu Equipark.', 'Product warranty from Bardi: repaired or replaced if unfixable. Equipark helps with claims.')}</p>
                    </div>
                    <div>
                      <h3>{T('Bersertifikat Postel', 'Postel certified')}</h3>
                      <p className="soft">{T('Produk sudah diuji dan aman digunakan.', 'Tested and safe to use.')}</p>
                    </div>
                    <div>
                      <h3>{T('Lebih dari 30 jenis', 'Over 30 types')}</h3>
                      <p className="soft">{T('Rangkaian produknya terus bertambah.', 'The product line keeps growing.')}</p>
                    </div>
                    <div>
                      <h3>{T('38 provinsi', '38 provinces')}</h3>
                      <p className="soft">{T('Komitmen untuk produk dan layanan purna jual.', 'Committed to products and after-sales service.')}</p>
                    </div>
                    <div>
                      <h3>{T('Dibuat untuk Indonesia', 'Made for Indonesia')}</h3>
                      <p className="soft">{T('Desain, tegangan listrik, iklim, dan cuaca ikut diperhitungkan.', 'Design, voltage, climate and weather are all accounted for.')}</p>
                    </div>
                    <div>
                      <h3>Powered by Tuya</h3>
                      <p className="soft">{T('Chipset, aplikasi, dan penyimpanan cloud dari Tuya Smart.', 'Chipset, app and cloud storage from Tuya Smart.')}</p>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <h2>{T('Ekosistem Bardi', 'Bardi Ecosystem')}</h2>
                  <p className="soft" style={{ marginTop: 8, marginBottom: 24 }}>
                    {T(
                      'Atur dari ponsel Android atau iOS, atau cukup dengan suara lewat Alexa, Google Assistant, dan Siri. Dukungan tiap produk bisa berbeda.',
                      'Control from Android or iOS, or by voice via Alexa, Google Assistant and Siri. Support varies by product.'
                    )}
                  </p>
                  <div style={{ display: 'grid', gap: 20, width: '100%', maxWidth: 540, margin: '0 auto' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                      <img src="/img/bardi.jpg" alt="Bardi" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 16 }} />
                      <img src="/img/eko-tuya.png" alt="Powered by Tuya" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 16 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: 210, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.03)' }}>
                        <svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="#31C4F3" strokeWidth="3" /></svg>
                        <div style={{ lineHeight: 1.15, textAlign: 'left' }}>
                          <div style={{ fontSize: 11, opacity: 0.75, letterSpacing: 0.8 }}>WORKS WITH</div>
                          <div style={{ fontSize: 18, fontWeight: 600 }}>amazon alexa</div>
                        </div>
                      </div>
                      <div style={{ flex: 1, minWidth: 210, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.03)' }}>
                        <svg width="36" height="36" viewBox="0 0 24 24"><circle cx="9" cy="9" r="5" fill="#4285F4" /><circle cx="16.5" cy="10.5" r="2.5" fill="#EA4335" /><circle cx="16.5" cy="16.5" r="3" fill="#FBBC05" /><circle cx="19.5" cy="7.5" r="1.5" fill="#34A853" /></svg>
                        <div style={{ lineHeight: 1.15, textAlign: 'left' }}>
                          <div style={{ fontSize: 11, opacity: 0.75 }}>works with</div>
                          <div style={{ fontSize: 18, fontWeight: 600 }}>Google Assistant</div>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 36, alignItems: 'center', justifyContent: 'center', paddingTop: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <svg width="38" height="38" viewBox="0 0 24 24"><defs><radialGradient id="siri" cx="40%" cy="40%"><stop offset="0%" stopColor="#fff" /><stop offset="50%" stopColor="#a855f7" /><stop offset="100%" stopColor="#0ea5e9" /></radialGradient></defs><circle cx="12" cy="12" r="10" fill="url(#siri)" /></svg>
                        <span style={{ fontSize: 16, fontWeight: 500 }}>Siri</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <svg width="36" height="36" viewBox="0 0 24 24" fill="#3DDC84"><path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.43 11.43 0 0 0-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85l1.84 3.18C3.85 10.95 2.13 13.5 2 16.5h20c-.13-3-1.85-5.55-4.4-7.02zM7 13.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm10 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" /></svg>
                        <span style={{ fontSize: 16, fontWeight: 500 }}>android</span>
                      </div>
                      <span style={{ fontSize: 26, fontWeight: 500, background: 'linear-gradient(90deg, #60a5fa, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>iOS</span>
                    </div>
                  </div>
                </div>
              </section>
            )}
            {route === 'belanja-smarthome' && (
              <nav className="filters" aria-label={T('Kategori', 'Categories')}>
                {[
                  T('Semua', 'All'),
                  T('Paket Smart Home', 'Smart Home Bundles'),
                  'Lighting Series',
                  T('Kunci & sensor', 'Locks & sensors'),
                  'Electrical Series',
                  'Living Series',
                  'Pet Series',
                  'Bardi x Grak',
                  'Bardi x ONNA Series',
                ].map((label, idx) => (
                  <a
                    key={label}
                    className="pill sm"
                    href="#belanja-smarthome"
                    aria-current={idx === 0 ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      setSearchQ(idx === 0 ? '' : label.split(' ')[0]);
                    }}
                  >
                    {label}
                  </a>
                ))}
              </nav>
            )}
            <div className="grid four">{filteredProducts.map(renderCard)}</div>
          </div>
        )}

        {route === 'access-control' && (
          <div className="page">
            <div className="lead">
              <img
                src="/img/access-headline.jpg"
                alt={T(
                  'Gerbang klaster dengan barrier gate dan dashboard akses Equipark di ponsel',
                  'Estate gate with a barrier and the Equipark access dashboard on a phone'
                )}
                width={1700}
                height={1275}
              />
              <div>
                <h1>Access Control</h1>
                <p className="soft">
                  {T(
                    'Penghuni cukup tap kartu RFID. Pengelola melihat siapa yang masuk dan keluar dari satu dashboard, di PC pos maupun ponsel.',
                    'Residents tap an RFID card. Managers see who comes and goes on one dashboard, on the guard post PC or a phone.'
                  )}
                </p>
                <a className="pill full" href="#survei" onClick={(e) => { e.preventDefault(); navigate('survei'); }}>
                  {T('Minta survei gratis', 'Request a free survey')}
                </a>
              </div>
            </div>
            <div className="head">
              <div>
                <h2>{T('Coba barrier gate-nya', 'Try the barrier gate')}</h2>
                <p className="soft">
                  {T(
                    'Pilih siapa yang datang, lalu putar videonya. Untuk tamu, Anda yang memutuskan.',
                    'Choose who is arriving and play the video. For visitors, you decide.'
                  )}
                </p>
              </div>
            </div>
            <GateSim lang={lang} />
            <div className="pack">
              {(products.filter((p) => p.category === 'access-control').length > 0
                ? products.filter((p) => p.category === 'access-control')
                : [
                    { id: 1001, slug: 'gate-1', nameId: 'Paket Access Control 1 Jalur', nameEn: '1-Lane Access Control Package', price: 25000000, image: '/img/gate-1.jpg', descId: 'Untuk cluster atau perumahan subsidi dengan satu jalur.', descEn: 'For clusters or subsidised housing with one lane.' },
                    { id: 1002, slug: 'gate-2', nameId: 'Paket Access Control 2 Jalur', nameEn: '2-Lane Access Control Package', price: 34000000, image: '/img/gate-2.jpg', descId: 'Untuk cluster atau perumahan subsidi dengan dua jalur, masuk dan keluar.', descEn: 'For clusters or subsidised housing with two lanes, in and out.' },
                  ]
              ).map((g, idx) => {
                const qty = g.slug.includes('2') || idx === 1 ? 2 : 1;
                const priceJuta = g.price ? Math.round(g.price / 1000000) : 25;
                return (
                  <article key={g.id}>
                    <img src={g.image} alt={T(g.nameId, g.nameEn)} />
                    <div className="in">
                      <h2>{T(g.nameId, g.nameEn)}</h2>
                      <p className="soft">{T(g.descId, g.descEn)}</p>
                      <p className="price" style={{ fontSize: 28 }}>
                        {T(`${priceJuta} jutaan`, `Around Rp ${priceJuta} million`)}
                      </p>
                      <ul className="lines">
                        <li><span>Barrier Gate MX-50 / MX-80</span><span>{qty}</span></li>
                        <li><span>RFID Reader & Controller</span><span>{qty}</span></li>
                        <li><span>IP Camera ANPR / Gate</span><span>{qty}</span></li>
                        <li><span>{T('Mobilisasi dan pemasangan', 'Mobilisation and installation')}</span><span>{T('Termasuk', 'Included')}</span></li>
                        <li><span>{T('Pemeliharaan 90 hari', '90 days of maintenance')}</span><span>{T('Gratis', 'Free')}</span></li>
                      </ul>
                      <p className="soft" style={{ fontSize: 15 }}>
                        {T('Biaya mobilisasi dapat berubah sesuai lokasi.', 'Mobilisation cost may change with the location.')}
                      </p>
                      <a className="pill full" href="#survei" onClick={(e) => { e.preventDefault(); navigate('survei'); }}>
                        {T('Minta survei untuk paket ini', 'Request a survey for this package')}
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="head" style={{ marginTop: 'clamp(48px,6vw,90px)' }}>
              <div><h2>{T('Yang terlihat di dashboard', 'What the dashboard shows')}</h2></div>
            </div>
            <div className="facts">
              <div><h3>{T('Lalu lintas real-time', 'Live traffic')}</h3><p className="soft">{T('Jumlah penghuni, tamu, dan total akses hari itu.', 'Residents, visitors and total entries for the day.')}</p></div>
              <div><h3>{T('Tampilan gerbang langsung', 'Live gate view')}</h3><p className="soft">{T('Antrean kendaraan lewat kamera.', 'The vehicle queue on camera.')}</p></div>
              <div><h3>{T('Manajemen tamu', 'Visitor management')}</h3><p className="soft">{T('Setujui atau tolak tamu yang menunggu.', 'Approve or turn away waiting visitors.')}</p></div>
              <div><h3>{T('Log akses', 'Access log')}</h3><p className="soft">{T('Riwayat masuk dan keluar tersimpan rapi.', 'A tidy record of every entry and exit.')}</p></div>
            </div>
          </div>
        )}

        {route === 'kanopi' && (
          <div className="page">
            <div className="lead" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <img
                src="/img/kanopi-headline.jpg"
                alt={T('Kanopi carport rumah modern', 'Carport canopy on a modern house')}
                width={1700}
                height={1275}
              />
              <div>
                <h1>{T('Kanopi & Solarflat', 'Canopy & Solarflat')}</h1>
                <p className="soft">
                  {T(
                    'Lima pilihan atap, sudah termasuk rangka dan finishing. Harga adalah estimasi dan bisa menyesuaikan merek serta aksesori.',
                    'Five roof types, with frame and finishing included. Prices are estimates and can change with brand and accessories.'
                  )}
                </p>
                <section className="calc">
                  <div>
                    <h2>{T('Hitung perkiraan biaya', 'Estimate the cost')}</h2>
                    <label className="field">
                      {T('Jenis atap', 'Roof type')}
                      <select value={calcType} onChange={(e) => setCalcType(e.target.value)}>
                        <option value="kanopi-rs">Alderon RS (Rp 650.000/m)</option>
                        <option value="kanopi-r830">Alderon R830 (Rp 780.000/m)</option>
                        <option value="kanopi-solarflat">Solarflat 3 mm (Rp 850.000/m)</option>
                        <option value="kanopi-granroof">Granroof (Rp 950.000/m)</option>
                        <option value="kanopi-kaca">Kaca Tempered (Rp 1.450.000/m)</option>
                      </select>
                    </label>
                    <label className="field">
                      {T('Jumlah meter', 'Number of metres')}
                      <input type="number" min={1} max={500} step={0.5} value={calcM} onChange={(e) => setCalcM(Number(e.target.value))} />
                    </label>
                  </div>
                  <div>
                    <span className="soft">{T('Estimasi', 'Estimate')}</span>
                    <output>
                      {calcM > 0
                        ? rp(
                            (calcType === 'kanopi-kaca'
                              ? 1450000
                              : calcType === 'kanopi-granroof'
                              ? 950000
                              : calcType === 'kanopi-solarflat'
                              ? 850000
                              : calcType === 'kanopi-r830'
                              ? 780000
                              : 650000) * calcM
                          )
                        : '–'}
                    </output>
                    <p className="soft">
                      {T('Angka akhir ditentukan setelah survei, karena bentuk dan akses lokasi memengaruhi biaya.', 'The final figure follows the survey, since the shape and site access affect the cost.')}
                    </p>
                    <a className="pill full" href="#survei" onClick={(e) => { e.preventDefault(); navigate('survei'); }}>
                      {T('Minta survei dengan ukuran ini', 'Request a survey with this size')}
                    </a>
                  </div>
                </section>
              </div>
            </div>
            <ul className="lines can">
              {[
                { id: 'kanopi-rs', name: 'Alderon RS (Single Wall)', price: 650000, descId: 'Atap uPVC gelombang tunggal, ekonomis dan tahan karat.', descEn: 'Single-wall corrugated uPVC roof, economical and rust-proof.' },
                { id: 'kanopi-r830', name: 'Alderon R830 (Double Wall)', price: 780000, descId: 'Atap uPVC berongga ganda yang meredam panas dan suara hujan.', descEn: 'Double-wall hollow uPVC roof that reduces heat and rain noise.' },
                { id: 'kanopi-solarflat', name: 'Solarflat', price: 850000, descId: 'Atap polikarbonat solid bening atau buram, tahan benturan.', descEn: 'Solid clear or frosted polycarbonate roof, impact resistant.' },
                { id: 'kanopi-granroof', name: 'Granroof', price: 950000, descId: 'Atap modern dengan tampilan rapi dan perlindungan UV.', descEn: 'Modern roof with a neat finish and UV protection.' },
                { id: 'kanopi-kaca', name: 'Kaca Tempered', price: 1450000, descId: 'Tampilan mewah dan terang dengan kaca tempered 10mm.', descEn: 'Luxurious bright look with 10mm tempered glass.' },
              ].map((k) => (
                <li key={k.id}>
                  <img src={`/img/${k.id}.jpg`} alt={k.name} loading="lazy" />
                  <div>
                    <h3>{k.name}</h3>
                    <p>{T(k.descId, k.descEn)}</p>
                  </div>
                  <div className="r">
                    <span className="price" style={{ fontSize: 24 }}>{rp(k.price)}</span>
                    <span className="soft">{T('per meter (estimasi)', 'per metre (estimate)')}</span>
                    <a className="pill sm" href="#survei" onClick={(e) => { e.preventDefault(); navigate('survei'); }}>
                      {T('Minta survei', 'Request a survey')}
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {selectedProduct && (
          <div className="page">
            <a
              className="back"
              href={`#belanja-${selectedProduct.category}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(selectedProduct.category === 'cctv' ? 'belanja-cctv' : selectedProduct.category === 'smarthome' ? 'belanja-smarthome' : 'belanja');
              }}
            >
              {T('Kembali ke', 'Back to')} {selectedProduct.category === 'cctv' ? 'CCTV' : selectedProduct.category === 'smarthome' ? 'Smart Home' : T('Belanja', 'Shop')}
            </a>
            <div className="prod">
              <figure>
                <img src={selectedProduct.image} alt={T(selectedProduct.nameId, selectedProduct.nameEn)} />
              </figure>
              <div className="info">
                <h1>BARDI {T(selectedProduct.nameId, selectedProduct.nameEn)}</h1>
                <p>{T(selectedProduct.descId, selectedProduct.descEn)}</p>
                <p className="big">
                  {selectedProduct.price ? rp(selectedProduct.price) : T('Harga sesuai ukuran', 'Priced on request')}
                </p>
                {selectedProduct.price ? (
                  <div className="buyrow">
                    <span className="qty">
                      <button type="button" aria-label={T('Kurangi', 'Fewer')} onClick={() => setProdQty((q) => Math.max(1, q - 1))}>
                        −
                      </button>
                      <output id="n">{prodQty}</output>
                      <button type="button" aria-label={T('Tambah', 'More')} onClick={() => setProdQty((q) => Math.min(99, q + 1))}>
                        +
                      </button>
                    </span>
                    <button
                      type="button"
                      className="pill full"
                      onClick={() => {
                        addManyToCart([{ product: selectedProduct, qty: prodQty }]);
                        setProdQty(1);
                      }}
                    >
                      {T('Masukkan ke keranjang', 'Add to cart')}
                    </button>
                  </div>
                ) : (
                  <div>
                    <a className="pill sm" href="#survei" onClick={(e) => { e.preventDefault(); navigate('survei'); }}>
                      {T('Minta harga', 'Ask for a price')}
                    </a>
                  </div>
                )}
                {(() => {
                  let sp: { f?: string[][]; s?: string[][] } | null = null;
                  if (selectedProduct.specsJson) {
                    try {
                      sp = JSON.parse(selectedProduct.specsJson);
                    } catch {
                      sp = null;
                    }
                  }
                  if (!sp) return null;
                  const rows = sp.s || [];
                  const feats = sp.f || [];
                  return (
                    <>
                      {feats.length > 0 && (
                        <div>
                          <h2 className="sub">{T('Fitur', 'Features')}</h2>
                          <ul className="feat">
                            {feats.map((f, idx) => (
                              <li key={idx}>{T(f[0], f[1])}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {rows.length > 0 && (
                        <div>
                          <h2 className="sub">{T('Spesifikasi', 'Specifications')}</h2>
                          <dl className="spec">
                            {rows.slice(0, 8).map((r, idx) => (
                              <div key={idx}>
                                <dt>{T(r[0], r[1])}</dt>
                                <dd>{T(r[2], r[3])}</dd>
                              </div>
                            ))}
                          </dl>
                          {rows.length > 8 && (
                            <details className="more">
                              <summary>{T(`Lihat ${rows.length - 8} spesifikasi lainnya`, `See ${rows.length - 8} more specifications`)}</summary>
                              <dl className="spec">
                                {rows.slice(8).map((r, idx) => (
                                  <div key={idx}>
                                    <dt>{T(r[0], r[1])}</dt>
                                    <dd>{T(r[2], r[3])}</dd>
                                  </div>
                                ))}
                              </dl>
                            </details>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}
                <p className="soft" style={{ fontSize: 15 }}>
                  {T(
                    `Kirim ke seluruh Indonesia, perkiraan ${config?.shipDaysMin ?? 3} sampai ${config?.shipDaysMax ?? 5} hari.`,
                    `Delivered across Indonesia in about ${config?.shipDaysMin ?? 3} to ${config?.shipDaysMax ?? 5} days.`
                  )}{' '}
                  <a href="#retur" onClick={(e) => { e.preventDefault(); navigate('retur'); }}>
                    {T(`Retur ${config?.returnDays ?? 5} hari`, `Returns within ${config?.returnDays ?? 5} days`)}
                  </a>{' '}
                  {T(
                    'lewat Equipark, dan garansi produk 1 tahun dari brand Bardi yang klaimnya kami bantu.',
                    'through Equipark, plus a 1-year product warranty from the Bardi brand that we help you claim.'
                  )}
                </p>
              </div>
            </div>
            <div className="head" style={{ marginTop: 'clamp(48px,6vw,96px)' }}>
              <div>
                <h2>{T('Lihat juga', 'See also')}</h2>
              </div>
            </div>
            <div className="grid four">
              {products
                .filter((x) => x.category === selectedProduct.category && x.id !== selectedProduct.id)
                .slice(0, 4)
                .map(renderCard)}
            </div>
          </div>
        )}

        {route === 'desain-ruangan' && (
          <div className="page">
            <div className="head">
              <div>
                <h1>{T('Desain ruangan dengan AI', 'AI room design')}</h1>
                <p className="soft">
                  {T(
                    'Unggah satu foto. Produk smart home BARDI ditandai langsung di ruangan Anda, sesuai budget.',
                    'Upload one photo. BARDI smart home products are pinned right in your room, within your budget.'
                  )}
                </p>
              </div>
            </div>
            <RoomPlanner lang={lang} products={products} aiEndpoint={config?.aiEndpoint} onAddMany={addManyToCart} onNavigate={navigate} mode="full" />
          </div>
        )}

        {route === 'survei' && (
          <div className="page">
            <div className="form">
              <div>
                <h1>{T('Minta survei atau harga', 'Request a survey or price')}</h1>
                <p className="soft" style={{ marginTop: 16 }}>
                  {T('Ceritakan kebutuhan Anda. Kami periksa lokasi, lalu memberi penawaran. Survei kanopi gratis di wilayah Jabodetabek.', 'Tell us what you need. We check the site, then send a quote. Canopy surveys are free within Greater Jakarta.')}
                </p>
                <img src="/img/gate-pagi.jpg" alt="" />
              </div>
              <form id="survey" onSubmit={handleSurvey}>
                <label className="field">
                  {T('Nama', 'Name')}
                  <input type="text" required value={surveyForm.name} onChange={(e) => setSurveyForm({ ...surveyForm, name: e.target.value })} />
                </label>
                <label className="field">
                  {T('Nomor telepon atau WhatsApp', 'Phone or WhatsApp number')}
                  <input type="tel" required value={surveyForm.phone} onChange={(e) => setSurveyForm({ ...surveyForm, phone: e.target.value })} />
                </label>
                <label className="field">
                  {T('Lokasi (kota dan kecamatan)', 'Location (city and district)')}
                  <input type="text" required value={surveyForm.place} onChange={(e) => setSurveyForm({ ...surveyForm, place: e.target.value })} />
                </label>
                <label className="field">
                  {T('Catatan (opsional)', 'Notes (optional)')}
                  <textarea value={surveyForm.note} onChange={(e) => setSurveyForm({ ...surveyForm, note: e.target.value })} />
                </label>
                <button type="submit" className="pill full">{T('Kirim permintaan survei', 'Send survey request')}</button>
                {surveySent && <p className="soft">{T('Permintaan Anda sudah tercatat.', 'Your request has been recorded.')}</p>}
              </form>
            </div>
          </div>
        )}

        {route === 'retur' && (
          <div className="page doc">
            <h1>{returPage ? T(returPage.titleId, returPage.titleEn) : T('Kebijakan Pengembalian', 'Refund Policy')}</h1>
            <p className="soft" style={{ marginTop: 18 }}>
              {returPage ? T(returPage.bodyId, returPage.bodyEn) : ''}
            </p>
          </div>
        )}
      </main>

      <footer id="foot">
        <div>
          <img src="/img/logo.png" alt="Equipark" width={720} height={190} />
          <address>
            {config?.company ?? 'PT Reuni Teknologi Indonesia'}
            <br />
            {config?.address}
          </address>
        </div>
        <div>
          <h3>{T('Belanja', 'Shop')}</h3>
          <ul>
            <li><a href="#belanja" onClick={(e) => { e.preventDefault(); navigate('belanja'); }}>{T('Semua produk', 'All products')}</a></li>
            <li><a href="#belanja-cctv" onClick={(e) => { e.preventDefault(); navigate('belanja-cctv'); }}>CCTV</a></li>
            <li><a href="#belanja-smarthome" onClick={(e) => { e.preventDefault(); navigate('belanja-smarthome'); }}>BARDI Smart Home</a></li>
          </ul>
        </div>
        <div>
          <h3>{T('Layanan', 'Services')}</h3>
          <ul>
            <li><a href="#access-control" onClick={(e) => { e.preventDefault(); navigate('access-control'); }}>Access Control</a></li>
            <li><a href="#kanopi" onClick={(e) => { e.preventDefault(); navigate('kanopi'); }}>{T('Kanopi & Solarflat', 'Canopy & Solarflat')}</a></li>
            <li><a href="#survei" onClick={(e) => { e.preventDefault(); navigate('survei'); }}>{T('Minta survei', 'Request a survey')}</a></li>
          </ul>
        </div>
        <div>
          <h3>{T('Bantuan', 'Help')}</h3>
          <ul>
            <li><a href={`mailto:${config?.email ?? 'info@reuniontech.id'}`}>{config?.email ?? 'info@reuniontech.id'}</a></li>
            <li><a href="#retur" onClick={(e) => { e.preventDefault(); navigate('retur'); }}>{T('Kebijakan Pengembalian', 'Refund Policy')}</a></li>
            <li><a href="/admin">Backoffice Admin</a></li>
          </ul>
        </div>
        <p className="end">© 2026 {config?.company ?? 'PT Reuni Teknologi Indonesia'}</p>
      </footer>

      <div id="cart" hidden={!cartOpen} onClick={(e) => { if (e.target === e.currentTarget) setCartOpen(false); }}>
        <div className="draw" role="dialog" aria-modal="true" aria-label={T('Keranjang', 'Cart')}>
          <div className="h">
            <h2>{T('Keranjang', 'Cart')}</h2>
            <button type="button" className="icon" aria-label={T('Tutup keranjang', 'Close cart')} onClick={() => setCartOpen(false)}>✕</button>
          </div>

          <div className="m">
            {cart.length === 0 ? (
              <p className="soft">{T('Keranjang masih kosong.', 'Your cart is empty.')}</p>
            ) : (
              <ul>
                {cart.map((c) => (
                  <li key={c.product.id}>
                    <img src={c.product.image} alt="" width={76} height={76} />
                    <div className="t">
                      <a href={`#p-${c.product.slug}`} onClick={(e) => { e.preventDefault(); setCartOpen(false); navigate(`p-${c.product.slug}`); }}>
                        {T(c.product.nameId, c.product.nameEn)}
                      </a>
                    </div>
                    <button type="button" className="rm" onClick={() => updateQty(c.product.id, -c.qty)}>
                      {T('Hapus', 'Remove')}
                    </button>
                    <span className="price">{c.product.price ? rp(c.product.price * c.qty) : '-'}</span>
                    <div className="qty">
                      <button type="button" aria-label={T('Kurangi', 'Decrease')} onClick={() => updateQty(c.product.id, -1)}>−</button>
                      <output>{c.qty}</output>
                      <button type="button" aria-label={T('Tambah', 'Increase')} onClick={() => updateQty(c.product.id, 1)}>+</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {processedOrder && (
              <div className="note" style={{ display: 'grid', gap: 10, marginTop: 12 }}>
                <strong>{T(`Pesanan #EQP-${processedOrder.id} Sudah Diproses`, `Order #EQP-${processedOrder.id} Processed`)}</strong>
                <span>{T('Status:', 'Status:')} <b>{T('Sudah diproses', 'Processed')}</b></span>
                <span>Total: <b>{rp(processedOrder.total)}</b></span>
                <a
                  className="pill buy"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://wa.me/6287808191743?text=${encodeURIComponent(
                    T(
                      `Halo Admin Equipark, saya ingin verifikasi / reminder pesanan #EQP-${processedOrder.id} (Total: ${rp(processedOrder.total)}). Bukti transfer sudah saya upload.`,
                      `Hello Equipark Admin, I would like to verify / remind order #EQP-${processedOrder.id} (Total: ${rp(processedOrder.total)}). I have uploaded the transfer receipt.`
                    )
                  )}`}
                >
                  {T('Verifikasi / Reminder Admin via WhatsApp', 'Verify / Remind Admin via WhatsApp')}
                </a>
                <button type="button" className="pill sm" onClick={() => setProcessedOrder(null)}>
                  {T('Selesai', 'Done')}
                </button>
              </div>
            )}

            {activeOrder && (
              <div className="note" style={{ display: 'grid', gap: 10, marginTop: 12 }}>
                <strong>{T(`Pesanan #EQP-${activeOrder.id}`, `Order #EQP-${activeOrder.id}`)}</strong>
                <span>{T('Metode:', 'Method:')} <b>{activeOrder.method.toUpperCase()}</b></span>
                <span>Total: <b>{rp(activeOrder.total)}</b></span>
                <span>
                  {activeOrder.method === 'manual_transfer'
                    ? T(
                        'Rekening: BCA 1234567890 a.n. PT Reuni Teknologi Indonesia.',
                        'Account: BCA 1234567890 (PT Reuni Teknologi Indonesia).'
                      )
                    : T(
                        'Tim kami akan mengirimkan tautan/kode pembayaran ke WhatsApp Anda.',
                        'Our team will send the payment link/code to your WhatsApp.'
                      )}
                </span>
                {activeOrder.method === 'manual_transfer' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <label className="pill sm" style={{ cursor: 'pointer', justifySelf: 'start' }}>
                      {receiptPreview ? T('Ganti foto bukti transfer', 'Change receipt photo') : T('Upload / Foto bukti transfer', 'Upload / Photo receipt')}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const dataUrl = String(reader.result);
                            setReceiptPreview(dataUrl);
                            try {
                              localStorage.setItem('equipark-pending-receipt', dataUrl);
                            } catch {
                              // ignore
                            }
                            showToast(T('Bukti transfer berhasil dilampirkan!', 'Transfer receipt attached!'));
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                    {receiptPreview && (
                      <img src={receiptPreview} alt="Bukti transfer" style={{ maxHeight: 160, borderRadius: 8, objectFit: 'contain' }} />
                    )}
                  </div>
                )}
                <button
                  type="button"
                  className="pill buy"
                  onClick={async () => {
                    if (activeOrder && receiptPreview) {
                      await fetch('/api/orders', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: activeOrder.id, receiptImage: receiptPreview }),
                      }).catch(() => {});
                    }
                    setActiveOrder(null);
                    setReceiptPreview(null);
                    showToast(T('Pesanan & bukti transfer sedang diproses!', 'Order & receipt are being processed!'));
                  }}
                >
                  {T('Proses', 'Process')}
                </button>
              </div>
            )}

            {orderList.filter((o) => o.id !== activeOrder?.id).length > 0 && (
              <details className="more" style={{ marginTop: 12 }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                  {T('Tracking pesanan', 'Order tracking')} ({orderList.filter((o) => o.id !== activeOrder?.id).length})
                </summary>
                <div style={{ display: 'grid', gap: 12, marginTop: 10 }}>
                  {orderList
                    .filter((o) => o.id !== activeOrder?.id)
                    .map((ord) => (
                      <div key={ord.id} className="note" style={{ display: 'grid', gap: 10 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '115px 1fr', gap: '8px 10px', alignItems: 'center' }}>
                    <span className="soft">{T('Kode Pesanan', 'Order Code')} :</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <b
                        style={{
                          color: '#38BDF8',
                          background: 'rgba(56, 189, 248, 0.14)',
                          padding: '2px 8px',
                          borderRadius: 6,
                          letterSpacing: 0.4,
                        }}
                      >
                        #EQP-{ord.id}
                      </b>
                      <button
                        type="button"
                        aria-label={T('Salin kode pesanan', 'Copy order code')}
                        title={T('Salin kode pesanan', 'Copy order code')}
                        style={{
                          background: 'none',
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: 6,
                          padding: 4,
                          display: 'inline-grid',
                          placeItems: 'center',
                          color: '#AEB9C7',
                        }}
                        onClick={() => {
                          navigator.clipboard?.writeText(`#EQP-${ord.id}`);
                          showToast(T('Kode pesanan disalin!', 'Order code copied!'));
                        }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                      </button>
                    </span>

                    <span className="soft">{T('Status', 'Status')} :</span>
                    <span>
                      {(() => {
                        const st = (ord.status || 'pending').toLowerCase();
                        const cfg =
                          st === 'completed'
                            ? { icon: '✓', bg: 'rgba(52, 211, 153, 0.16)', color: '#34D399', border: '#34D399' }
                            : st === 'shipped'
                            ? { icon: '🚚', bg: 'rgba(129, 140, 248, 0.16)', color: '#818CF8', border: '#818CF8' }
                            : st === 'paid'
                            ? { icon: '💳', bg: 'rgba(56, 189, 248, 0.16)', color: '#38BDF8', border: '#38BDF8' }
                            : { icon: '⏳', bg: 'rgba(251, 191, 36, 0.16)', color: '#FBBF24', border: '#FBBF24' };
                        return (
                          <b
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '2px 10px',
                              borderRadius: 99,
                              fontSize: 12,
                              background: cfg.bg,
                              color: cfg.color,
                              border: `1px solid ${cfg.border}`,
                            }}
                          >
                            <span>{cfg.icon}</span>
                            {st.toUpperCase()}
                          </b>
                        );
                      })()}
                    </span>

                    <span className="soft">Total :</span>
                    <b>{rp(ord.total)}</b>
                  </div>
                  {ord.items && ord.items.length > 0 && (
                    <div style={{ display: 'grid', gap: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                      {ord.items.map((it, idx) => {
                        const prodObj = products.find((p) => p.id === it.productId);
                        const prodImg = prodObj?.image || '/img/p/53.jpg';
                        return (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <img
                              src={prodImg}
                              alt=""
                              onClick={() => {
                                let specs: [string, string][] = [];
                                if (prodObj?.specsJson) {
                                  try {
                                    const parsed = JSON.parse(prodObj.specsJson);
                                    specs = (parsed.s || []).slice(0, 6).map((r: string[]) => [T(r[0], r[1]), T(r[2], r[3])]);
                                  } catch {
                                    specs = [];
                                  }
                                }
                                setZoomItem({
                                  img: prodImg,
                                  name: it.name,
                                  qty: it.qty,
                                  unitPrice: it.unitPrice,
                                  desc: prodObj ? T(prodObj.descId, prodObj.descEn) : '',
                                  specs,
                                });
                              }}
                              title={T('Klik untuk memperbesar', 'Click to zoom')}
                              style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6, flexShrink: 0, cursor: 'zoom-in' }}
                            />
                            <div style={{ flex: 1, fontSize: 13 }}>
                              <div>{it.qty} × {it.name}</div>
                              <div className="soft">{rp(it.unitPrice * it.qty)}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <a
                    className="pill sm"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                    href={`https://wa.me/6287808191743?text=${encodeURIComponent(
                      (() => {
                        const st = (ord.status || 'pending').toLowerCase();
                        const statusDesc =
                          st === 'completed'
                            ? T('sudah berstatus COMPLETED', 'has status COMPLETED')
                            : st === 'shipped'
                            ? T('sedang berstatus SHIPPED (dalam pengiriman)', 'has status SHIPPED (on the way)')
                            : st === 'paid'
                            ? T('sudah berstatus PAID (terverifikasi)', 'has status PAID (verified)')
                            : T('berstatus PENDING (menunggu verifikasi)', 'has status PENDING (awaiting verification)');
                        return T(
                          `Halo Admin Equipark, saya ingin konfirmasi pesanan #EQP-${ord.id} (Total: ${rp(ord.total)}) yang saat ini ${statusDesc}.`,
                          `Hello Equipark Admin, I would like to confirm order #EQP-${ord.id} (Total: ${rp(ord.total)}) which currently ${statusDesc}.`
                        );
                      })()
                    )}`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#25D366" aria-hidden="true">
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.02c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.59-.36.79-.36.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.82 2.03.9 2.18.07.15.12.32.02.51-.1.19-.15.32-.3.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.29.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.29.4-.24.67-.15.27.1 1.72.81 2.02.96.3.15.49.22.57.34.07.12.07.7-.17 1.38z" />
                    </svg>
                    {T('Konfirmasi Pesanan via WhatsApp', 'Confirm Order via WhatsApp')}
                  </a>
                      </div>
                    ))}
                </div>
              </details>
            )}

            {showCheckout && (
              <form id="checkout-form" onSubmit={handleCheckout} style={{ display: 'grid', gap: 12, marginTop: 16 }}>
                <label className="field">
                  {T('Nama', 'Name')}
                  <input type="text" required value={orderForm.name} onChange={(e) => setOrderForm({ ...orderForm, name: e.target.value })} />
                </label>
                <label className="field">
                  {T('Nomor WhatsApp', 'WhatsApp Number')}
                  <input type="tel" required value={orderForm.phone} onChange={(e) => setOrderForm({ ...orderForm, phone: e.target.value })} />
                </label>
                <label className="field">
                  {T('Alamat', 'Address')}
                  <textarea required value={orderForm.address} onChange={(e) => setOrderForm({ ...orderForm, address: e.target.value })} />
                </label>
                <label className="field">
                  {T('Metode Pembayaran', 'Payment Method')}
                  <select value={orderForm.paymentMethod} onChange={(e) => setOrderForm({ ...orderForm, paymentMethod: e.target.value })}>
                    <option value="manual_transfer">{T('Transfer Manual (BCA / Mandiri)', 'Manual Transfer (BCA / Mandiri)')}</option>
                    <option value="qris">QRIS</option>
                    <option value="virtual_account">Virtual Account (BCA / Mandiri / BNI / BRI)</option>
                    <option value="gopay">GoPay</option>
                    <option value="shopeepay">ShopeePay</option>
                    <option value="dana">DANA</option>
                    <option value="ovo">OVO</option>
                  </select>
                </label>
                {orderForm.paymentMethod === 'manual_transfer' && (
                  <p className="soft" style={{ fontSize: 13 }}>
                    {T(
                      'Rekening tujuan: BCA 1234567890 a.n. PT Reuni Teknologi Indonesia.',
                      'Bank account: BCA 1234567890 (PT Reuni Teknologi Indonesia).'
                    )}
                  </p>
                )}
                <button type="submit" className="pill buy">{T('Kirim pesanan', 'Place order')}</button>
              </form>
            )}
          </div>

          {cart.length > 0 && !showCheckout && (
            <div className="f">
              <div className="bud">
                <span>Subtotal</span>
                <b>{rp(cartTotal)}</b>
              </div>
              <p className="soft" style={{ fontSize: 14 }}>
                {T('Ongkos kirim dikonfirmasi sebelum pembayaran.', 'Shipping is confirmed before payment.')}
              </p>
              <button type="button" className="pill buy" onClick={() => setShowCheckout(true)}>
                Checkout
              </button>
            </div>
          )}
        </div>
      </div>

      <div id="toast" className={toast ? 'on' : ''} role="status" aria-live="polite">
        {toast}
      </div>

      {zoomItem && (
        <div
          onClick={() => setZoomItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(6, 10, 16, 0.88)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            cursor: 'zoom-out',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#162030',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 16,
              padding: 20,
              maxWidth: 460,
              width: '100%',
              display: 'grid',
              gap: 12,
              cursor: 'default',
            }}
          >
            <img
              src={zoomItem.img}
              alt={zoomItem.name}
              style={{ width: '100%', maxHeight: '55vh', objectFit: 'contain', borderRadius: 10 }}
            />
            <strong style={{ fontSize: 18 }}>{zoomItem.name}</strong>
            {zoomItem.desc && <p className="soft" style={{ fontSize: 14 }}>{zoomItem.desc}</p>}
            {zoomItem.specs && zoomItem.specs.length > 0 && (
              <div style={{ display: 'grid', gap: 6, fontSize: 13, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 8 }}>
                {zoomItem.specs.map(([k, v], i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <span className="soft">{k}</span>
                    <span style={{ textAlign: 'right' }}>{v}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
              <span>{zoomItem.qty} × {rp(zoomItem.unitPrice)}</span>
              <b>{rp(zoomItem.unitPrice * zoomItem.qty)}</b>
            </div>
            <button type="button" className="pill sm" onClick={() => setZoomItem(null)}>
              {T('Tutup', 'Close')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
