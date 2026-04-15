import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient() {
  // Append connection pool params to the URL if not already present
  let url = process.env.DATABASE_URL || '';
  if (url && !url.includes('connection_limit')) {
    const sep = url.includes('?') ? '&' : '?';
    // Keep pool small, short idle timeout so stale connections are released quickly
    url = `${url}${sep}connection_limit=10&pool_timeout=30`;
  }

  const client = new PrismaClient({
    datasourceUrl: url || undefined,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

  // Eagerly connect to warm the pool — but don't block startup
  client.$connect().catch(() => {});

  return client;
}

export const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/** Retry a Prisma operation up to `maxRetries` times on connection/timeout errors. */
export async function withPrismaRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = msg.includes('idle-session') || msg.includes('Connection') || 
                          msg.includes('connection') || msg.includes('timed out') ||
                          msg.includes('ECONNRESET') || msg.includes('P1017');
      if (isRetryable && attempt < maxRetries) {
        console.warn(`[PrismaRetry] Attempt ${attempt + 1} failed (${msg.slice(0, 80)}), retrying...`);
        await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw new Error('withPrismaRetry: unreachable');
}
