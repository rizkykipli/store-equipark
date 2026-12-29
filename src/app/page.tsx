import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import StorefrontClient from '@/components/StorefrontClient';

export const instant = false;

export default async function HomePage() {
  const [config, products, pages, cookieStore] = await Promise.all([
    prisma.storeConfig.findUnique({ where: { id: 1 } }),
    prisma.product.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.pageContent.findMany(),
    cookies(),
  ]);

  let initialPendingOrder: { id: number; total: number; method: string } | null = null;
  const rawCookie = cookieStore.get('equipark_last_order')?.value;
  if (rawCookie) {
    try {
      initialPendingOrder = JSON.parse(rawCookie);
    } catch {
      initialPendingOrder = null;
    }
  }

  let initialCart: { product: (typeof products)[number]; qty: number }[] = [];
  const rawCartCookie = cookieStore.get('equipark_cart')?.value;
  if (rawCartCookie) {
    try {
      const parsed: { id: number; qty: number }[] = JSON.parse(decodeURIComponent(rawCartCookie));
      const prodMap = new Map(products.map((p) => [p.id, p]));
      initialCart = parsed
        .map((c) => {
          const prod = prodMap.get(c.id);
          return prod && c.qty > 0 ? { product: prod, qty: c.qty } : null;
        })
        .filter(Boolean) as { product: (typeof products)[number]; qty: number }[];
    } catch {
      initialCart = [];
    }
  }

  return <StorefrontClient config={config} products={products} pages={pages} initialPendingOrder={initialPendingOrder} initialCart={initialCart} />;
}
