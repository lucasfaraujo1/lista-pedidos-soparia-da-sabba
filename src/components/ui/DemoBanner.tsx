import { FlaskConical } from 'lucide-react';
import { IS_DEMO_MODE } from '@/lib/env';

export function DemoBanner() {
  if (!IS_DEMO_MODE) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-xs text-amber-900">
      <span className="inline-flex items-center gap-1.5 font-medium">
        <FlaskConical className="h-3.5 w-3.5 shrink-0" />
        Modo demonstração local (dados fictícios salvos no navegador). Configure o{' '}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
          .env.local
        </code>{' '}
        para conectar ao Supabase.
      </span>
    </div>
  );
}
