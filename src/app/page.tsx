import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decryptCookie } from '@/lib/auth';
import StorefrontClient from '@/components/StorefrontClient';

export const instant = false;

export default async function HomePage() {
  const [config, products, pages, cookieStore] = await Promise.all([
    prisma.storeConfig.findUnique({ where: { id: 1 } }),
    prisma.product.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.pageContent.findMany(),
    cookies(),
  ]);

  let initialPendingOrders: { id: number; total: number; method: string; status?: string; items?: { productId: number; name: string; qty: number; unitPrice: number }[] }[] = [];
  const rawCookie = cookieStore.get('equipark_last_order')?.value;
  const decOrder = decryptCookie<number[] | { id: number }>(rawCookie);
  const orderIds = Array.isArray(decOrder) ? decOrder : decOrder?.id ? [decOrder.id] : [];
  if (orderIds.length > 0) {
    const dbOrders = await prisma.order.findMany({
      where: { id: { in: orderIds } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, totalAmount: true, paymentMethod: true, status: true, itemsJson: true },
    });
    initialPendingOrders = dbOrders.map((dbOrder) => {
      let items: { productId: number; name: string; qty: number; unitPrice: number }[] = [];
      try {
        items = JSON.parse(dbOrder.itemsJson);
      } catch {
        items = [];
      }
      return {
        id: dbOrder.id,
        total: dbOrder.totalAmount,
        method: dbOrder.paymentMethod,
        status: dbOrder.status,
        items,
      };
    });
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

  const initialCustomer = decryptCookie<{ name: string; phone: string; address: string }>(
    cookieStore.get('equipark_customer')?.value
  );

  return <StorefrontClient config={config} products={products} pages={pages} initialPendingOrders={initialPendingOrders} initialCart={initialCart} initialCustomer={initialCustomer} />;
}
