import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { withAuth } from '@/lib/auth';

const prisma = new PrismaClient();

// --- GET A SINGLE NOTE BY ID ---
export const GET = withAuth(async (request, payload, context) => {
  const { tenantId } = payload;
  const { id } = context.params;

  const note = await prisma.note.findFirst({
    where: {
      id: id,
      tenantId: tenantId,
    },

  });

  if (!note) {
    return NextResponse.json({ message: 'Note not found' }, { status: 404 });
  }

  return NextResponse.json(note);
});

// --- UPDATE A NOTE BY ID ---
export const PUT = withAuth(async (request, payload, context) => {
  const { tenantId } = payload;
  const { id } = context.params;
  const body = await request.json();
  const { title, content } = body;

  const note = await prisma.note.findFirst({
    where: { id: id, tenantId: tenantId },
  });

  if (!note) {
    return NextResponse.json({ message: 'Note not found' }, { status: 404 });
  }

  const updatedNote = await prisma.note.update({
    where: { id: id },
    data: {
      title: title || note.title,
      content: content || note.content,
    },
  });

  return NextResponse.json(updatedNote);
});

// --- DELETE A NOTE BY ID ---
export const DELETE = withAuth(async (request, payload, context) => {
  const { tenantId } = payload;
  const { id } = context.params;
  
  const note = await prisma.note.findFirst({
    where: { id: id, tenantId: tenantId },
  });

  if (!note) {
    return NextResponse.json({ message: 'Note not found' }, { status: 404 });
  }

  await prisma.note.delete({
    where: { id: id },
  });

  return NextResponse.json({ message: 'Note deleted successfully' });
});