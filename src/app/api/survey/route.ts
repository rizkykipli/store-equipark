import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const surveys = await prisma.surveyRequest.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json(surveys);
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.name || !body.phone || !body.address) {
    return NextResponse.json({ error: 'Nama, telepon, dan alamat wajib diisi' }, { status: 400 });
  }
  const created = await prisma.surveyRequest.create({
    data: {
      name: body.name,
      phone: body.phone,
      email: body.email ?? '',
      address: body.address,
      notes: body.notes ?? '',
    },
  });
  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const updated = await prisma.surveyRequest.update({
    where: { id: Number(body.id) },
    data: { status: body.status },
  });
  return NextResponse.json(updated);
}
