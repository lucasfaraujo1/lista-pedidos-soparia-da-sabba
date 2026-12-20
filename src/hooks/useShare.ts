import { useCallback, useState } from 'react';

export function useShare() {
  const [copied, setCopied] = useState(false);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyText = useCallback(async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      return true;
    } catch {
      return false;
    }
  }, []);

  const shareText = useCallback(
    async (title: string, text: string): Promise<'shared' | 'copied' | 'cancelled' | 'error'> => {
      if (canNativeShare) {
        try {
          await navigator.share({ title, text });
          return 'shared';
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return 'cancelled';
          }
        }
      }
      const ok = await copyText(text);
      return ok ? 'copied' : 'error';
    },
    [canNativeShare, copyText]
  );

  return { copied, canNativeShare, copyText, shareText };
}
