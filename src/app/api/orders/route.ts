import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json(orders);
}

export async function POST(req: Request) {
  const body = await req.json();
  const items: { productId: number; qty: number }[] = body.items ?? [];
  if (!body.customerName || !body.customerPhone || !body.address || items.length === 0) {
    return NextResponse.json({ error: 'Data pemesanan tidak lengkap' }, { status: 400 });
  }

  // Recalculate total on server from database prices
  const dbProducts = await prisma.product.findMany({
    where: { id: { in: items.map((i) => Number(i.productId)) } },
  });
  const priceMap = new Map(dbProducts.map((p) => [p.id, p]));

  let totalAmount = 0;
  const resolvedItems = items.map((item) => {
    const prod = priceMap.get(Number(item.productId));
    const unitPrice = prod?.price ?? 0;
    const qty = Math.max(1, Number(item.qty));
    totalAmount += unitPrice * qty;
    return {
      productId: item.productId,
      name: prod?.nameId ?? 'Produk',
      qty,
      unitPrice,
    };
  });

  const order = await prisma.order.create({
    data: {
      customerName: body.customerName,
      customerEmail: body.customerEmail ?? '',
      customerPhone: body.customerPhone,
      address: body.address,
      itemsJson: JSON.stringify(resolvedItems),
      totalAmount,
    },
  });

  const res = NextResponse.json(order, { status: 201 });
  res.cookies.set(
    'equipark_last_order',
    JSON.stringify({ id: order.id, total: order.totalAmount, method: body.paymentMethod || 'manual_transfer' }),
    { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 }
  );
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete('equipark_last_order');
  return res;
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const updated = await prisma.order.update({
    where: { id: Number(body.id) },
    data: { status: body.status },
  });
  return NextResponse.json(updated);
}
