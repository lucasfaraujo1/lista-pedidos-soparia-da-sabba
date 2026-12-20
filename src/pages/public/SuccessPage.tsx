import { Link, useLocation } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  CopyCheck,
  Plus,
  Share2,
} from 'lucide-react';
import { DemoBanner } from '@/components/ui/DemoBanner';
import { useShare } from '@/hooks/useShare';
import { formatDateTime } from '@/lib/formatters';
import type { CriarSolicitacaoRecibo } from '@/types/domain';

interface LocationState {
  receipt?: CriarSolicitacaoRecibo;
  whatsappText?: string;
  copiedAutomatically?: boolean;
}

export function SuccessPage() {
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? {};
  const receipt = state.receipt;
  const whatsappText = state.whatsappText ?? '';
  const copiedAutomatically = state.copiedAutomatically ?? false;

  const { copied, canNativeShare, copyText, shareText } = useShare();

  const handleCopyAgain = async () => {
    if (!whatsappText) return;
    await copyText(whatsappText);
  };

  const handleShare = async () => {
    if (!whatsappText) return;
    await shareText('Solicitação de compras', whatsappText);
  };

  return (
    <div className="min-h-screen bg-[#fafaf7]">
      <DemoBanner />

      <main className="mx-auto flex min-h-[85vh] max-w-lg flex-col items-center justify-center px-4 py-8">
        <div className="w-full rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            {copiedAutomatically ? (
              <CopyCheck className="h-9 w-9" />
            ) : (
              <CheckCircle2 className="h-9 w-9" />
            )}
          </div>

          <h1 className="mt-4 text-2xl font-bold text-stone-900">
            {copiedAutomatically
              ? 'Enviado e copiado!'
              : 'Solicitação enviada!'}
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            {copiedAutomatically
              ? 'Basta abrir o WhatsApp no privado e colar a mensagem pronta.'
              : 'O pedido foi salvo no sistema. Toque no botão abaixo para copiar e colar no WhatsApp.'}
          </p>

          {receipt && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="rounded-lg bg-brand-700 px-2.5 py-1 font-mono font-bold text-white">
                {receipt.codigo}
              </span>
              <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-medium text-stone-700">
                {receipt.responsavelNome} • {receipt.categoriaNome}
              </span>
              <span className="text-stone-500">
                {formatDateTime(receipt.criadoEm)}
              </span>
            </div>
          )}

          {whatsappText && (
            <div className="mt-5 text-left">
              <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                Mensagem pronta para o WhatsApp:
              </p>
              <pre className="max-h-60 overflow-y-auto rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 font-sans text-xs leading-relaxed whitespace-pre-wrap text-stone-800">
                {whatsappText}
              </pre>

              <div className="mt-3 grid gap-2">
                <button
                  type="button"
                  onClick={handleCopyAgain}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold text-white transition ${
                    copied || copiedAutomatically
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-brand-700 hover:bg-brand-800'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copiado novamente!
                    </>
                  ) : copiedAutomatically ? (
                    <>
                      <CopyCheck className="h-4 w-4" />
                      Enviado e copiado (copiar de novo)
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copiar mensagem para WhatsApp
                    </>
                  )}
                </button>

                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-600 bg-white px-5 py-3 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50"
                  >
                    <Share2 className="h-4 w-4" />
                    Abrir compartilhamento do celular
                  </button>
                )}
              </div>
            </div>
          )}

          <Link
            to="/"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
          >
            <Plus className="h-4 w-4" />
            Fazer nova solicitação
          </Link>
        </div>
      </main>
    </div>
  );
}
