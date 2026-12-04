import React, { useState, useCallback, useId } from "react";
import { Link2, ExternalLink, Unlink, X, AlertCircle } from "lucide-react";

export interface LinkModalPayload {
  readonly url: string;
  readonly text?: string;
  readonly target?: "_blank" | "_self";
}

interface LinkModalProps {
  readonly isOpen: boolean;
  readonly initialUrl?: string;
  readonly initialText?: string;
  readonly initialTarget?: "_blank" | "_self";
  readonly hasSelection: boolean;
  readonly isEditingExisting: boolean;
  readonly onClose: () => void;
  readonly onApply: (payload: LinkModalPayload) => void;
  readonly onRemove?: () => void;
}

export function validateSafeUrl(rawUrl: string): { readonly isValid: boolean; readonly normalizedUrl: string; readonly error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { isValid: false, normalizedUrl: "", error: "URL tujuan tautan wajib diisi." };
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    return { isValid: false, normalizedUrl: "", error: "Protokol URL tidak diizinkan demi keamanan (XSS)." };
  }

  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return { isValid: true, normalizedUrl: trimmed };
  }

  if (lower.startsWith("mailto:") || lower.startsWith("tel:")) {
    return { isValid: true, normalizedUrl: trimmed };
  }

  if (lower.startsWith("www.")) {
    return { isValid: true, normalizedUrl: `https://${trimmed}` };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return { isValid: true, normalizedUrl: `https://${trimmed}` };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { isValid: false, normalizedUrl: "", error: "Hanya protokol HTTP dan HTTPS yang diizinkan." };
    }
    return { isValid: true, normalizedUrl: trimmed };
  } catch {
    return { isValid: false, normalizedUrl: "", error: "Format URL tidak valid." };
  }
}

const LinkModalContent: React.FC<LinkModalProps> = ({
  initialUrl = "",
  initialText = "",
  initialTarget = "_self",
  hasSelection,
  isEditingExisting,
  onClose,
  onApply,
  onRemove,
}) => {
  const [url, setUrl] = useState(initialUrl);
  const [text, setText] = useState(initialText);
  const [openInNewTab, setOpenInNewTab] = useState(initialTarget === "_blank");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const urlInputId = useId();
  const textInputId = useId();
  const targetCheckId = useId();

  const handleApplyAction = useCallback(() => {
    const validation = validateSafeUrl(url);
    if (!validation.isValid) {
      setErrorMessage(validation.error || "URL tidak valid.");
      return;
    }

    const trimmedText = text.trim();
    if (!hasSelection && !trimmedText && !isEditingExisting) {
      setErrorMessage("Teks tautan wajib diisi jika tidak ada teks yang dipilih.");
      return;
    }

    onApply({
      url: validation.normalizedUrl,
      text: trimmedText || undefined,
      target: openInNewTab ? "_blank" : "_self",
    });
    onClose();
  }, [url, text, openInNewTab, hasSelection, isEditingExisting, onApply, onClose]);

  const handleDialogKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    },
    [onClose]
  );

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        handleApplyAction();
      }
    },
    [handleApplyAction]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-modal-title"
      onKeyDown={handleDialogKeyDown}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-modal-backdrop"
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl w-full max-w-md overflow-hidden text-slate-100 animate-modal-panel">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
            <Link2 className="w-4 h-4" />
            <h3 id="link-modal-title">{isEditingExisting ? "Edit Tautan (Hyperlink)" : "Sisipkan Tautan (Hyperlink)"}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Tutup modal tautan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {errorMessage && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-950/50 border border-red-800/80 text-red-200 text-xs">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {(!hasSelection || !isEditingExisting) && (
            <div>
              <label htmlFor={textInputId} className="block text-xs font-medium text-slate-300 mb-1">
                Teks Tautan {!hasSelection && <span className="text-amber-400">*</span>}
              </label>
              <input
                id={textInputId}
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Contoh: Kunjungi Laman Resmi"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                {hasSelection ? "Mengubah teks yang sedang dipilih di editor." : "Teks baru yang akan disisipkan ke editor."}
              </p>
            </div>
          )}

          <div>
            <label htmlFor={urlInputId} className="block text-xs font-medium text-slate-300 mb-1">
              URL Tujuan <span className="text-amber-400">*</span>
            </label>
            <div className="relative">
              <input
                id={urlInputId}
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="https://contoh.com atau /halaman-internal"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition"
                autoFocus
              />
              {url && validateSafeUrl(url).isValid && (
                <a
                  href={validateSafeUrl(url).normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-amber-400 transition"
                  title="Uji buka tautan di tab baru"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Gunakan tautan penuh (https://...) atau jalur internal (/halaman).</p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              id={targetCheckId}
              type="checkbox"
              checked={openInNewTab}
              onChange={(e) => setOpenInNewTab(e.target.checked)}
              className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500 focus:ring-offset-slate-900"
            />
            <label htmlFor={targetCheckId} className="text-xs text-slate-300 cursor-pointer select-none">
              Buka tautan di tab baru (target=&ldquo;_blank&rdquo;)
            </label>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            {isEditingExisting && onRemove ? (
              <button
                type="button"
                onClick={() => {
                  onRemove();
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/40 border border-red-900/60 transition"
              >
                <Unlink className="w-3.5 h-3.5" />
                Hapus Tautan
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApplyAction}
                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-amber-600 hover:bg-amber-500 text-white shadow-xs transition"
              >
                {isEditingExisting ? "Simpan Perubahan" : "Terapkan Tautan"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LinkModal: React.FC<LinkModalProps> = (props) => {
  if (!props.isOpen) {
    return null;
  }
  return <LinkModalContent {...props} />;
};
