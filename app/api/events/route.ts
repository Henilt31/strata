import { NextResponse } from 'next/server';
import { commandSchema } from '@/engine/events';
import { record, Refused } from '@/server/ledger';
import { fail, guard } from '../guard';

export async function POST(req: Request) {
  const no = guard(req);
  if (no) return no;
  const parsed = commandSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const i = parsed.error.issues[0]!;
    return fail(`${i.path.join(' ') || 'Entry'}: ${i.message}`, 400);
  }
  try {
    const { event, hash, gitError } = await record(parsed.data);
    return NextResponse.json({ id: event.id, hash, gitError, roadmap: 'roadmap' in event ? event.roadmap : undefined });
  } catch (e) {
    if (e instanceof Refused) return fail(e.message, 409);
    console.error(e);
    return fail(`Could not write to the ledger: ${(e as Error).message}`, 500);
  }
}
