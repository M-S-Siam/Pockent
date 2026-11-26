import { Card } from '../components/ui/Card';

interface PlaceholderPageProps {
  title: string;
  description: string;
  phase: string;
}

export function PlaceholderPage({ title, description, phase }: PlaceholderPageProps) {
  return (
    <div className="space-y-4">
      <div>
        <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-full bg-slate-200 text-slate-700 mb-2">
          {phase}
        </span>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        <p className="text-sm text-slate-600">{description}</p>
      </div>
      <Card className="p-8 text-center text-sm text-slate-500">
        This module is scheduled for {phase} and will connect directly to your Supabase ledger.
      </Card>
    </div>
  );
}
