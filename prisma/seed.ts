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
