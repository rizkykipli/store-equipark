import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  await prisma.storeConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      email: 'info@reuniontech.id',
      company: 'PT Reuni Teknologi Indonesia',
      address: 'Griya Nusantara No.66, RT 001/01, Jurang Mangu Timur, Pondok Aren, Tangerang Selatan',
      shipDaysMin: 3,
      shipDaysMax: 5,
      returnDays: 5,
      warrantyDays: 90,
      policyDateId: '26 Desember 2026',
      policyDateEn: '26 December 2026',
      checkoutUrl: '',
      aiEndpoint: '',
    },
  });

  const passwordHash = await bcrypt.hash('admin123', 10);
  await prisma.adminUser.upsert({
    where: { email: 'admin@equipark.id' },
    update: {},
    create: {
      email: 'admin@equipark.id',
      name: 'Admin Equipark',
      passwordHash,
    },
  });

  const products = [
    {
      slug: 'cam-syno',
      category: 'cctv',
      nameId: 'IP Camera Indoor PTZ Syno',
      nameEn: 'IP Camera Indoor PTZ Syno',
      descId: 'Kamera dalam ruangan yang berputar 355° dan mengikuti gerakan.',
      descEn: 'Indoor camera that turns 355° and follows movement.',
      price: 402000,
      image: '/img/p/53.jpg',
      sortOrder: 1,
    },
    {
      slug: 'cam-indoor-ptz',
      category: 'cctv',
      nameId: 'IP Camera Indoor PTZ',
      nameEn: 'IP Camera Indoor PTZ',
      descId: 'Kamera putar 5 MP dengan audio dua arah untuk ruang keluarga atau kamar anak.',
      descEn: '5 MP turning camera with two-way audio for a living room or nursery.',
      price: 869000,
      image: '/img/p/46.jpg',
      sortOrder: 2,
    },
    {
      slug: 'cam-outdoor-ptz',
      category: 'cctv',
      nameId: 'IP Camera Outdoor PTZ',
      nameEn: 'IP Camera Outdoor PTZ',
      descId: 'Kamera luar ruangan yang berputar dan mengikuti gerakan di halaman.',
      descEn: 'Outdoor camera that turns to follow movement in the yard.',
      price: 703000,
      image: '/img/p/48.jpg',
      sortOrder: 3,
    },
    {
      slug: 'doorbell',
      category: 'cctv',
      nameId: 'Wireless Doorbell with Chime',
      nameEn: 'Wireless Doorbell with Chime',
      descId: 'Bel pintu berkamera. Saat ditekan, notifikasi muncul di ponsel seperti telepon masuk.',
      descEn: 'Video doorbell. A press rings your phone like an incoming call.',
      price: 1444000,
      image: '/img/p/36.jpg',
      sortOrder: 4,
    },
    {
      slug: 'lock-z01',
      category: 'smarthome',
      nameId: 'Door Lock Z01',
      nameEn: 'Door Lock Z01',
      descId: 'Buka pintu dengan sidik jari, PIN, kartu, kunci, atau aplikasi. Mendukung e-KTP dan e-Money.',
      descEn: 'Open with a fingerprint, PIN, card, key or app. Works with e-KTP and e-Money cards.',
      price: 1116000,
      image: '/img/p/40.jpg',
      sortOrder: 5,
    },
    {
      slug: 'lock-face',
      category: 'smarthome',
      nameId: 'Door Lock with Face Recognition',
      nameEn: 'Door Lock with Face Recognition',
      descId: 'Mengenali wajah dalam 1,2 detik, plus enam cara lain membuka pintu.',
      descEn: 'Recognises a face in 1.2 seconds, plus six other ways to open.',
      price: 5240000,
      image: '/img/p/37.jpg',
      sortOrder: 6,
    },
    {
      slug: 'bulb-12',
      category: 'smarthome',
      nameId: 'Light Bulb 12W RGBWW',
      nameEn: 'Light Bulb 12W RGBWW',
      descId: 'Bohlam Wi-Fi yang lebih terang untuk ruang tamu dan kamar utama.',
      descEn: 'A brighter Wi-Fi bulb for living rooms and main bedrooms.',
      price: 166000,
      image: '/img/p/19.jpg',
      sortOrder: 7,
    },
    {
      slug: 'pir-wifi',
      category: 'smarthome',
      nameId: 'PIR Motion Sensor (WiFi)',
      nameEn: 'PIR Motion Sensor (WiFi)',
      descId: 'Sensor gerak yang terhubung langsung ke Wi-Fi.',
      descEn: 'Motion sensor that connects straight to Wi-Fi.',
      price: null,
      image: '/img/p/59.jpg',
      sortOrder: 8,
    },
    {
      slug: 'gate-1',
      category: 'access-control',
      nameId: 'Paket Access Control 1 Jalur',
      nameEn: '1-Lane Access Control Package',
      descId: 'Barrier gate, RFID, CCTV, dan dashboard akses untuk cluster satu jalur.',
      descEn: 'Barrier gate, RFID, CCTV and access dashboard for single-lane clusters.',
      price: 25000000,
      image: '/img/gate-1.jpg',
      sortOrder: 9,
    },
    {
      slug: 'kanopi-solarflat',
      category: 'kanopi',
      nameId: 'Kanopi Solarflat',
      nameEn: 'Solarflat Canopy',
      descId: 'Kanopi modern dengan atap Solarflat bening/buram dan rangka kokoh.',
      descEn: 'Modern canopy with Solarflat roof and sturdy frame.',
      price: 650000,
      image: '/img/kanopi-solarflat.jpg',
      sortOrder: 10,
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: p,
    });
  }

  const pages = [
    {
      slug: 'beranda',
      titleId: 'Dari gerbang depan sampai dapur',
      titleEn: 'From the front gate to the kitchen',
      bodyId: 'Access control, CCTV, kanopi, dan smart home BARDI untuk perumahan, apartemen, dan rumah Anda.',
      bodyEn: 'Access control, CCTV, canopies and BARDI smart home for estates, apartments and your own house.',
    },
    {
      slug: 'retur',
      titleId: 'Kebijakan Retur & Garansi',
      titleEn: 'Return & Warranty Policy',
      bodyId: 'Retur produk BARDI berlaku hingga 5 hari setelah diterima dalam kondisi segel utuh. Garansi pemasangan Access Control dan Kanopi berlaku 90 hari.',
      bodyEn: 'BARDI product returns apply within 5 days of receipt in unopened condition. Access Control and Canopy installation warranty applies for 90 days.',
    },
  ];

  for (const pg of pages) {
    await prisma.pageContent.upsert({
      where: { slug: pg.slug },
      update: {},
      create: pg,
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
