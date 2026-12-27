import Link from 'next/link';
export default function NotFound() {
  return <div className="p-8 space-y-4"><h1>Nothing at this depth</h1><p className="text-muted">The page or roadmap does not exist.</p><Link className="btn" href="/">Go to today</Link></div>;
}
