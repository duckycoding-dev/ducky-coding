const COPY_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

const CHECK_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

const FEEDBACK_TIMEOUT_MS = 2000;
const FADE_OUT_MS = 180;

interface CopyFeedbackTimers {
  hideTimer?: number;
  clearTextTimer?: number;
}

const resetTimers = new WeakMap<HTMLButtonElement, CopyFeedbackTimers>();
let lastStatusMessage = '';
let listenersRegistered = false;

function clearButtonTimers(button: HTMLButtonElement): void {
  const existing = resetTimers.get(button);
  if (!existing) return;
  if (existing.hideTimer !== undefined) {
    window.clearTimeout(existing.hideTimer);
  }
  if (existing.clearTextTimer !== undefined) {
    window.clearTimeout(existing.clearTextTimer);
  }
  resetTimers.delete(button);
}

function reportCopyOutcome(button: HTMLButtonElement, ok: boolean): void {
  const tip = button.nextElementSibling;
  if (!(tip instanceof HTMLElement)) return;

  clearButtonTimers(button);

  let message = ok ? 'Copied' : 'Copy failed';
  // VoiceOver skips identical consecutive messages in the same live region;
  // appending a zero-width space forces re-announcement without shifting width.
  if (message === lastStatusMessage) {
    message += '\u200B';
  }
  lastStatusMessage = message;

  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  tip.textContent = '';

  window.requestAnimationFrame(() => {
    tip.textContent = message;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  });

  const timers: CopyFeedbackTimers = {};
  timers.hideTimer = window.setTimeout(() => {
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    timers.clearTextTimer = window.setTimeout(() => {
      tip.textContent = '';
      resetTimers.delete(button);
    }, FADE_OUT_MS);
  }, FEEDBACK_TIMEOUT_MS);

  resetTimers.set(button, timers);
}

async function copyTargetText(
  button: HTMLButtonElement,
  target: HTMLElement,
): Promise<void> {
  const text = target.innerText.trim();
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    reportCopyOutcome(button, true);
  } catch {
    reportCopyOutcome(button, false);
  }
}

function registerCopyCommandListener(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  if ('CommandEvent' in window) {
    document.addEventListener(
      'command',
      (event: Event) => {
        const commandEvent = event as Event & {
          command?: string;
          source?: Element | null;
        };
        if (
          commandEvent.command === '--copy' &&
          commandEvent.source instanceof HTMLButtonElement &&
          event.target instanceof HTMLElement
        ) {
          void copyTargetText(commandEvent.source, event.target);
        }
      },
      true,
    );
    return;
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    const origin = event.target;
    if (!(origin instanceof Element)) return;
    const button = origin.closest('button[command="--copy"]');
    if (!(button instanceof HTMLButtonElement)) return;
    const targetId = button.getAttribute('commandfor');
    if (!targetId) return;
    const target = document.getElementById(targetId);
    if (target) {
      void copyTargetText(button, target);
    }
  });
}

function enhanceCodeBlocks(): void {
  const preBlocks = document.querySelectorAll<HTMLPreElement>(
    '.markdown-content pre',
  );
  if (preBlocks.length === 0) return;

  registerCopyCommandListener();

  preBlocks.forEach((pre, index) => {
    if (pre.parentElement?.classList.contains('code-block-copyable')) return;

    const codeTarget = pre.querySelector<HTMLElement>('code') ?? pre;
    if (!codeTarget.id) {
      codeTarget.id = `code-block-${index + 1}`;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block-copyable';
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    const control = document.createElement('span');
    control.className = 'code-copy-control';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy-button';
    button.setAttribute('command', '--copy');
    button.setAttribute('commandfor', codeTarget.id);
    button.setAttribute('aria-label', `Copy code block ${index + 1}`);

    const copyIcon = document.createElement('span');
    copyIcon.className = 'code-copy-icon code-copy-icon--copy';
    copyIcon.innerHTML = COPY_ICON_SVG;

    const checkIcon = document.createElement('span');
    checkIcon.className = 'code-copy-icon code-copy-icon--check';
    checkIcon.innerHTML = CHECK_ICON_SVG;

    button.append(copyIcon, checkIcon);

    const tip = document.createElement('span');
    tip.className = 'code-copy-tip';
    tip.setAttribute('role', 'status');

    control.append(button, tip);
    wrapper.appendChild(control);
  });
}

function enhanceHeadingAnchors(): void {
  const headings = document.querySelectorAll<HTMLHeadingElement>(
    '.markdown-content h2[id], .markdown-content h3[id], .markdown-content h4[id]',
  );

  headings.forEach((heading) => {
    if (heading.querySelector('.heading-anchor')) return;
    const text = heading.textContent?.trim() ?? '';
    const link = document.createElement('a');
    link.href = `#${heading.id}`;
    link.className = 'heading-anchor';
    link.setAttribute('aria-label', `Permalink to section: ${text}`);
    link.textContent = '#';
    heading.appendChild(link);
  });
}

export function initPostReading(): void {
  enhanceCodeBlocks();
  enhanceHeadingAnchors();
}
