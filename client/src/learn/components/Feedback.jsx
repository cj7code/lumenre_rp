
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import Icon from './Icon';

const ToastCtx = createContext(null);
const ConfirmCtx = createContext(null);

const TONE = {
  success: { icon: 'checkCircle', cls: 'text-good' },
  error: { icon: 'xCircle', cls: 'text-bad' },
  info: { icon: 'info', cls: 'text-info' },
};

const ANIMATION_DURATION = 180;

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [dialogVisible, setDialogVisible] = useState(false);

  const closingRef = useRef(false);
  const closeTimerRef = useRef(null);
  const idRef = useRef(0);

  // --------------------------------------------------
  // TOAST NOTIFICATIONS
  // --------------------------------------------------

  const push = useCallback((tone, message) => {
    const id = ++idRef.current;

    setToasts((t) => [...t.slice(-3), { id, tone, message }]);

    window.setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      tone === 'error' ? 6000 : 3800
    );
  }, []);

  const toast = useRef({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    info: (m) => push('info', m),
  }).current;

  // --------------------------------------------------
  // OPEN CONFIRMATION DIALOG
  // --------------------------------------------------

  const confirm = useCallback((opts) => {
    return new Promise((resolve) => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      closingRef.current = false;

      setDialog({ ...opts, resolve });
      setDialogVisible(false);
    });
  }, []);

  // Start entrance animation after mounting.
  useEffect(() => {
    if (!dialog) return undefined;

    const frame = window.requestAnimationFrame(() => {
      setDialogVisible(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [dialog]);

  // --------------------------------------------------
  // CLOSE CONFIRMATION DIALOG
  // --------------------------------------------------

  const close = useCallback((result) => {
    if (!dialog || closingRef.current) return;

    closingRef.current = true;

    // Start exit animation.
    setDialogVisible(false);

    // Remove the dialogue only after animation finishes.
    closeTimerRef.current = window.setTimeout(() => {
      dialog.resolve(result);

      setDialog(null);

      closeTimerRef.current = null;
      closingRef.current = false;
    }, ANIMATION_DURATION);

  }, [dialog]);

  // Clean up timers.
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // --------------------------------------------------
  // KEYBOARD SUPPORT
  // --------------------------------------------------

  useEffect(() => {
    if (!dialog || closingRef.current) return undefined;

    const onKey = (e) => {
      if (e.key === 'Escape') {
        close(false);
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, close]);

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={confirm}>
        {children}

        {/* Toast notifications */}
        <div
          className="fixed z-[80] bottom-20 lg:bottom-6 inset-x-0 px-4 flex flex-col items-center gap-2 pointer-events-none"
          aria-live="polite"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto animate-pop flex items-start gap-3 max-w-md w-full sm:w-auto bg-raised border border-line shadow-pop rounded-2xl px-4 py-3"
            >
              <Icon
                name={TONE[t.tone].icon}
                size={20}
                className={`${TONE[t.tone].cls} mt-px shrink-0`}
              />

              <p className="text-sm text-ink">{t.message}</p>
            </div>
          ))}
        </div>

        {/* Confirmation dialog */}
        {dialog && (
          <div
            className={`fixed inset-0 z-[90] grid place-items-center p-4
              transition-opacity duration-[180ms] ease-out
              ${dialogVisible
                ? 'opacity-100'
                : 'opacity-0 pointer-events-none'
              }`}
            style={{
              willChange: 'opacity',
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
          >
            {/* Simple backdrop - no expensive blur */}
            <div
              className={`absolute inset-0
                transition-opacity duration-[180ms] ease-out
                ${dialogVisible ? 'opacity-100' : 'opacity-0'}`}
              style={{
                background: 'rgb(var(--scrim) / .55)',
              }}
              onClick={() => close(false)}
            />

            {/* Animated dialog */}
            <div
              className={`relative w-full max-w-sm bg-raised border border-line rounded-3xl shadow-pop p-6
                transition-[opacity,transform] duration-[180ms] ease-out
                ${dialogVisible
                  ? 'opacity-100 scale-100 translate-y-0'
                  : 'opacity-0 scale-[.97] translate-y-2'
                }`}
              style={{
                willChange: 'transform, opacity',
                transformOrigin: 'center center',
              }}
            >
              <span
                className={`grid place-items-center w-11 h-11 rounded-2xl mb-4 ${
                  dialog.danger
                    ? 'bg-bad-soft text-bad'
                    : 'bg-brand-soft text-brand-strong'
                }`}
              >
                <Icon
                  name={dialog.danger ? 'alert' : 'info'}
                  size={22}
                />
              </span>

              <h3
                id="confirm-title"
                className="font-display text-lg font-semibold text-ink"
              >
                {dialog.title || 'Are you sure?'}
              </h3>

              {dialog.body && (
                <p className="text-sm text-muted mt-1.5 leading-relaxed">
                  {dialog.body}
                </p>
              )}

              <div className="flex gap-2 mt-6">
                <button
                  className="btn-secondary flex-1"
                  onClick={() => close(false)}
                  disabled={closingRef.current}
                >
                  {dialog.cancelLabel || 'Cancel'}
                </button>

                <button
                  autoFocus
                  className={`${
                    dialog.danger ? 'btn-danger' : 'btn-primary'
                  } flex-1`}
                  onClick={() => close(true)}
                  disabled={closingRef.current}
                >
                  {dialog.confirmLabel || 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        )}
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
export const useConfirm = () => useContext(ConfirmCtx);
