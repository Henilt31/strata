import { NextResponse } from 'next/server';
import { z } from 'zod';
import { push, setAutopush, setRemote, status } from '@/server/git';
import { fail, guard } from '../guard';

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('push') }),
  z.object({ action: z.literal('remote'), url: z.string().trim().max(300).nullable() }),
  z.object({ action: z.literal('autopush'), on: z.boolean() }),
]);
export async function POST(req: Request) {
  const no = guard(req);
  if (no) return no;
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail('Unknown request.', 400);
  try {
    if (p.data.action === 'push') await push();
    if (p.data.action === 'remote') await setRemote(p.data.url);
    if (p.data.action === 'autopush') await setAutopush(p.data.on);
    return NextResponse.json(await status());
  } catch (e) { return fail((e as Error).message, 409); }
}
