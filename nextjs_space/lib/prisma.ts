import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient() {
  // Append connection pool params to the URL if not already present
  let url = process.env.DATABASE_URL || '';
  if (url && !url.includes('connection_limit')) {
    const sep = url.includes('?') ? '&' : '?';
    url = `${url}${sep}connection_limit=10&pool_timeout=30`;
  }

  return new PrismaClient({
    datasourceUrl: url || undefined,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
}

export const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
