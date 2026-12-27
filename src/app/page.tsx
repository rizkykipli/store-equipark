import { prisma } from '@/lib/prisma';
import StorefrontClient from '@/components/StorefrontClient';

export const instant = false;

export default async function HomePage() {
  const [config, products, pages] = await Promise.all([
    prisma.storeConfig.findUnique({ where: { id: 1 } }),
    prisma.product.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.pageContent.findMany(),
  ]);

  return <StorefrontClient config={config} products={products} pages={pages} />;
}
