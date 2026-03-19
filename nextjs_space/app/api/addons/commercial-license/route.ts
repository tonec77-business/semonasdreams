import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET - Check commercial license status for a project
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    if (!projectId) {
      return NextResponse.json({ error: 'projectId required' }, { status: 400 });
    }

    const purchase = await prisma.addOnPurchase.findFirst({
      where: {
        userId: user.id,
        addonType: 'commercial_license',
        projectId,
        status: 'active',
      },
    });

    if (!purchase) {
      return NextResponse.json({ hasLicense: false });
    }

    // Generate license info
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId: user.id },
      select: { title: true, bookId: true, book: { select: { title: true, author: true } } },
    });

    return NextResponse.json({
      hasLicense: true,
      license: {
        purchaseId: purchase.id,
        purchasedAt: purchase.createdAt,
        projectTitle: project?.title || 'Unknown',
        bookTitle: project?.book?.title || 'Unknown',
        bookAuthor: project?.book?.author || 'Unknown',
        licensee: user.name || user.email,
        type: 'Commercial Use License',
        rights: 'Full commercial usage rights including distribution, monetization, public performance, and derivative works.',
      },
    });
  } catch (error: any) {
    console.error('Commercial license check error:', error);
    return NextResponse.json({ error: 'Failed to check license' }, { status: 500 });
  }
}
