import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const products = await prisma.product.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] });
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const product = await prisma.product.create({
    data: {
      slug: body.slug,
      category: body.category,
      nameId: body.nameId,
      nameEn: body.nameEn || body.nameId,
      descId: body.descId ?? '',
      descEn: body.descEn ?? '',
      price: body.price === null || body.price === '' ? null : Number(body.price),
      image: body.image || '/img/p/53.jpg',
      specsJson: body.specsJson ?? '',
      isActive: body.isActive ?? true,
      sortOrder: Number(body.sortOrder ?? 0),
    },
  });
  return NextResponse.json(product, { status: 201 });
}
