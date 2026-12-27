import type { Metadata } from 'next';
import { Editor } from '@/components/Editor';
import { Page } from '@/components/ui';
export const metadata: Metadata = { title: 'New roadmap' };
export default function New() { return <Page title="New roadmap"><Editor before="" /></Page>; }
