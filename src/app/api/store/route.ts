import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const config = await prisma.storeConfig.findUnique({ where: { id: 1 } });
  return NextResponse.json(config);
}

export async function PUT(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const updated = await prisma.storeConfig.update({
    where: { id: 1 },
    data: {
      email: body.email,
      company: body.company,
      address: body.address,
      shipDaysMin: Number(body.shipDaysMin),
      shipDaysMax: Number(body.shipDaysMax),
      returnDays: Number(body.returnDays),
      warrantyDays: Number(body.warrantyDays),
      policyDateId: body.policyDateId,
      policyDateEn: body.policyDateEn,
      checkoutUrl: body.checkoutUrl ?? '',
      aiEndpoint: body.aiEndpoint ?? '',
    },
  });
  return NextResponse.json(updated);
}
