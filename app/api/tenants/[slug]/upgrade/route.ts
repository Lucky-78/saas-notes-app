import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { withAuth } from '@/lib/auth';

const prisma = new PrismaClient();

// --- UPGRADE A TENANT TO PRO (POST) ---
export const POST = withAuth(async (request, payload, { params }: { params: { slug: string } }) => {
  const { tenantId, role } = payload;
  const { slug } = params;

  // 1. Security Check: Ensure the user is an ADMIN
  if (role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden: Only admins can upgrade plans.' }, { status: 403 });
  }
  
  // 2. Security Check: Ensure the admin belongs to the tenant they are trying to upgrade
  const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, slug: slug },
  });

  if (!tenant) {
      return NextResponse.json({ message: 'Forbidden: You can only upgrade your own tenant.' }, { status: 403 });
  }

  // 3. Update the tenant's plan to PRO
  const updatedTenant = await prisma.tenant.update({
    where: {
      id: tenantId,
    },
    data: {
      plan: 'PRO',
    },
  });

  return NextResponse.json(updatedTenant);
});