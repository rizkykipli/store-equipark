import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const updated = await prisma.product.update({
    where: { id: Number(id) },
    data: {
      slug: body.slug,
      category: body.category,
      nameId: body.nameId,
      nameEn: body.nameEn,
      descId: body.descId ?? '',
      descEn: body.descEn ?? '',
      price: body.price === null || body.price === '' ? null : Number(body.price),
      image: body.image,
      specsJson: body.specsJson ?? '',
      isActive: Boolean(body.isActive),
      sortOrder: Number(body.sortOrder ?? 0),
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  await prisma.product.delete({ where: { id: Number(id) } });
  return NextResponse.json({ ok: true });
}
