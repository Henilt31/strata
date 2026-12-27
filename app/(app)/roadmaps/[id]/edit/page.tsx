import { notFound } from 'next/navigation';
import { loadState } from '@/server/ledger';
import { Editor } from '@/components/Editor';
import { Page } from '@/components/ui';

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const r = (await loadState()).state.roadmaps.find((x) => x.id === id);
  if (!r) notFound();
  return <Page title={`Edit ${r.doc.title}`}><Editor id={r.id} before={r.source} /></Page>;
}
