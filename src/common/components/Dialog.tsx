import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
    title: string;
    className?: string;
    showCloseButton?: boolean;
    onClose: () => void;
    children: ReactNode;
}

export default function Dialog({ title, className = '', showCloseButton = true, onClose, children }: DialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useLayoutEffect(() => {
        const dialog = dialogRef.current!;
        const trigger = document.activeElement;
        dialog.showModal();
        return () => {
            dialog.close();
            queueMicrotask(() => {
                if (document.querySelector('dialog[open]')) return;
                if (trigger instanceof HTMLElement && trigger !== document.body && trigger.isConnected && trigger.getClientRects().length) {
                    trigger.focus();
                } else {
                    document.querySelector<HTMLElement>('[data-dialog-return]')?.focus();
                }
            });
        };
    }, []);

    function wrapTab(event: KeyboardEvent<HTMLDialogElement>) {
        if (event.key !== 'Tab' || event.defaultPrevented) return;
        const stops = [...event.currentTarget.querySelectorAll<HTMLElement>(
            'button, input:not([type="hidden"]), select, textarea, a[href], [tabindex]'
        )].filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length);
        const first = stops[0];
        const last = stops.at(-1);
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    }

    return (
        <dialog ref={dialogRef} className={`modal-content ${className}`} aria-labelledby={titleId}
            onKeyDown={wrapTab} onCancel={event => { event.preventDefault(); onClose(); }}>
            <header className="dialog-heading">
                <h2 id={titleId}>{title}</h2>
                {showCloseButton && (
                    <button type="button" className="text-btn" aria-label="닫기" onClick={onClose}><X aria-hidden="true" /></button>
                )}
            </header>
            <div className="dialog-body">{children}</div>
        </dialog>
    );
}
