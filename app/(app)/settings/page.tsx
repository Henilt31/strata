import type { Metadata } from 'next';
import { loadState } from '@/server/ledger';
import { dataDir, status } from '@/server/git';
import { GitPanel, SettingsForm } from '@/components/SettingsForm';
import { Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Settings' };
export default async function SettingsPage() {
  const [{ state }, git] = await Promise.all([loadState(), status()]);
  return <Page title="Settings"><div className="max-w-2xl space-y-11"><SettingsForm initial={state.settings} zones={['UTC', ...Intl.supportedValuesOf('timeZone')]} /><GitPanel initial={git} dir={dataDir()} /></div></Page>;
}
