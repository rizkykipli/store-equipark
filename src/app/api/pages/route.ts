import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const pages = await prisma.pageContent.findMany({ orderBy: { id: 'asc' } });
  return NextResponse.json(pages);
}

export async function PUT(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const updated = await prisma.pageContent.update({
    where: { id: Number(body.id) },
    data: {
      titleId: body.titleId,
      titleEn: body.titleEn,
      bodyId: body.bodyId,
      bodyEn: body.bodyEn,
    },
  });
  return NextResponse.json(updated);
}
