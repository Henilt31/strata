import { readLedger } from '@/server/ledger';
import { guard } from '../guard';

export async function GET(req: Request) {
  const no = guard(req, false);
  if (no) return no;
  const { events } = await readLedger();
  return new Response(events.map((e) => JSON.stringify(e)).join('\n') + '\n', {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'content-disposition': 'attachment; filename="strata-ledger.jsonl"', 'cache-control': 'no-store' },
  });
}
