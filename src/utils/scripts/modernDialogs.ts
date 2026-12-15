/**
 * Progressive-enhancement helpers for native `<dialog>` features:
 * 1. Invoker Commands (`commandfor` / `command`) — lazy-loads `invokers-polyfill`
 *    only on browsers lacking native support.
 * 2. Light-dismiss (`<dialog closedby="any">`) — attaches a pointerdown/up
 *    outside-bounds fallback only when `HTMLDialogElement.prototype.closedBy`
 *    is unavailable (e.g. Safari).
 */
export function initModernDialogs(): void {
  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    void import('invokers-polyfill');
  }

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e: PointerEvent, dialog: HTMLDialogElement): boolean => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    document
      .querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]')
      .forEach((dialog) => {
        let pressedOutside = false;

        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = isOutside(e, dialog);
        });

        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && isOutside(e, dialog)) {
            dialog.close();
          }
          pressedOutside = false;
        });
      });
  }
}
