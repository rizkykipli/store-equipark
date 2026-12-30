import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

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

  const products = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'prisma/products-data.json'), 'utf8')
  );
  const specsMap = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'src/lib/specs-data.json'), 'utf8')
  );

  for (const p of products) {
    const specsJson = specsMap[p.slug] ? JSON.stringify(specsMap[p.slug]) : '';
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: { specsJson },
      create: { ...p, specsJson },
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
      slug: 'access-control',
      titleId: 'Access Control',
      titleEn: 'Access Control',
      bodyId: 'Penghuni cukup tap kartu RFID. Pengelola melihat siapa yang masuk dan keluar dari satu dashboard, di PC pos maupun ponsel.',
      bodyEn: 'Residents tap an RFID card. Managers see who comes and goes on one dashboard, on the guard post PC or a phone.',
    },
    {
      slug: 'kanopi',
      titleId: 'Kanopi & Solarflat',
      titleEn: 'Canopy & Solarflat',
      bodyId: 'Lima pilihan atap, sudah termasuk rangka dan finishing. Harga adalah estimasi dan bisa menyesuaikan merek serta aksesori.',
      bodyEn: 'Five roof types, with frame and finishing included. Prices are estimates and can change with brand and accessories.',
    },
    {
      slug: 'desain-ruangan',
      titleId: 'Desain ruangan dengan AI',
      titleEn: 'AI room design',
      bodyId: 'Unggah satu foto. Produk smart home BARDI ditandai langsung di ruangan Anda, sesuai budget.',
      bodyEn: 'Upload one photo. BARDI smart home products are pinned right in your room, within your budget.',
    },
    {
      slug: 'retur',
      titleId: 'Kebijakan Retur & Garansi',
      titleEn: 'Return & Warranty Policy',
      bodyId: 'Retur produk BARDI berlaku hingga 5 hari setelah diterima dalam kondisi segel utuh. Garansi pemasangan Access Control dan Kanopi berlaku 90 hari.',
      bodyEn: 'BARDI product returns apply within 5 days of receipt in unopened condition. Access Control and Canopy installation warranty applies for 90 days.',
    },
    {
      slug: 'privasi',
      titleId: 'Kebijakan Privasi',
      titleEn: 'Privacy Policy',
      bodyId: 'Equipark hanya menggunakan data Anda untuk memproses pesanan, survei lokasi, dan rekomendasi desain ruangan AI tanpa menyimpan foto pribadi Anda.',
      bodyEn: 'Equipark only uses your data to process orders, site surveys, and AI room design recommendations without storing your personal photos.',
    },
    {
      slug: 'syarat',
      titleId: 'Syarat dan Ketentuan',
      titleEn: 'Terms and Conditions',
      bodyId: 'Harga estimasi kanopi dan access control dapat menyesuaikan kondisi lapangan setelah survei lokasi.',
      bodyEn: 'Estimated canopy and access control prices may be adjusted based on site conditions after the survey.',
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
