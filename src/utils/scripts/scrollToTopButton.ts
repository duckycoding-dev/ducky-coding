export function initScrollToTopButton(
  buttonId: string,
  targetSelector?: string,
): void {
  const button = document.getElementById(buttonId);
  if (!button) return;

  const setVisible = (visible: boolean): void => {
    button.tabIndex = visible ? 0 : -1;
    button.classList.toggle('opacity-100', visible);
    button.classList.toggle('pointer-events-auto', visible);
    button.classList.toggle('opacity-0', !visible);
    button.classList.toggle('pointer-events-none', !visible);
  };

  setVisible(false);

  const observedElement =
    targetSelector &&
    targetSelector.startsWith('#') &&
    targetSelector.length > 1
      ? document.querySelector(targetSelector)
      : null;

  if (observedElement) {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        // Show the button only once the target has scrolled above the viewport
        setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );

    observer.observe(observedElement);
    return;
  }

  // Fallback when no target element exists: observe a 100vh top sentinel
  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.cssText =
    'position:absolute;top:0;left:0;width:1px;height:100vh;pointer-events:none;';
  document.body.prepend(sentinel);

  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      setVisible(!entry.isIntersecting);
    },
    { threshold: 0 },
  );

  observer.observe(sentinel);
}
