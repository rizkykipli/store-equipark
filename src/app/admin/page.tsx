import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import AdminLogin from '@/components/AdminLogin';
import AdminDashboard from '@/components/AdminDashboard';

export const instant = false;

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    return <AdminLogin />;
  }

  const [config, products, pages, orders, surveys] = await Promise.all([
    prisma.storeConfig.findUnique({ where: { id: 1 } }),
    prisma.product.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.pageContent.findMany({ orderBy: { id: 'asc' } }),
    prisma.order.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.surveyRequest.findMany({ orderBy: { createdAt: 'desc' } }),
  ]);

  return (
    <AdminDashboard
      user={session}
      initialConfig={config}
      initialProducts={products}
      initialPages={pages}
      initialOrders={orders}
      initialSurveys={surveys}
    />
  );
}
