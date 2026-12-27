import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { allowed, COOKIE, passphrase } from '@/server/auth';
import { loadState } from '@/server/ledger';
import { dueMemories } from '@/engine/schedule';
import { Provider } from '@/components/Provider';
import { Shell } from '@/components/Shell';
import { Patterns } from '@/components/Patterns';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!allowed((await headers()).get('host'), (await cookies()).get(COOKIE)?.value)) redirect('/login');
  const { state, today } = await loadState();
  return (
    <Provider>
      <Patterns />
      <Shell due={dueMemories(state, today).length} locked={!!passphrase()}>{children}</Shell>
    </Provider>
  );
}
