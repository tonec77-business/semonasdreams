// Deprecated: use /api/projects/[id]/generate instead.
// The main generation pipeline at generate/route.ts now handles scene analysis
// + screenplay formatting + character voice casting in a single streaming flow.
export const dynamic = 'force-dynamic';

export async function POST() {
  return new Response(
    JSON.stringify({
      error: 'This endpoint is deprecated. Use POST /api/projects/[id]/generate instead.',
    }),
    { status: 410, headers: { 'Content-Type': 'application/json' } }
  );
}
