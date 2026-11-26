
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/session';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const barns = await prisma.barn.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(barns);
  } catch (error) {
    console.error('Failed to fetch barns:', error);
    return NextResponse.json({ error: 'Failed to fetch barns' }, { status: 500 });
  }
}
