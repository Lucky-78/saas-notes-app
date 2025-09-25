import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { withAuth } from '@/lib/auth';

const prisma = new PrismaClient();

// --- CREATE A NEW NOTE (POST) ---
export const POST = withAuth(async (request, payload, context) => {
  const { userId, tenantId } = payload;
  const body = await request.json();
  const { title, content } = body;

  if (!title) {
    return NextResponse.json({ message: 'Title is required' }, { status: 400 });
  }

  // --- Subscription Limit Check ---
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });

  if (tenant?.plan === 'FREE') {
    const noteCount = await prisma.note.count({ where: { tenantId: tenantId } });
    if (noteCount >= 3) {
      return NextResponse.json(
        { message: 'Free plan limit of 3 notes reached. Please upgrade.' },
        { status: 403 }
      );
    }
  }
  // --- End of Subscription Check ---

  const newNote = await prisma.note.create({
    data: {
      title,
      content,
      authorId: userId,
      tenantId: tenantId,
    },
  });

  return NextResponse.json(newNote, { status: 201 });
});


// --- GET ALL NOTES FOR A TENANT (GET) ---
export const GET = withAuth(async (request, payload, context) => {
  const { tenantId } = payload;

  const notes = await prisma.note.findMany({
    where: {
      tenantId: tenantId,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return NextResponse.json(notes);
});