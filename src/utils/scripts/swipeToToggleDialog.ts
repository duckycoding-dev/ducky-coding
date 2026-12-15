import { closeNav, isNavOpen, openNav } from './navDialog';

export function initSwipeNavigation(): void {
  let touchStartX = 0;
  let touchStartY = 0;
  const minSwipeDistance = 100;

  const handleTouchStart = (event: TouchEvent): void => {
    const touch = event.changedTouches[0];
    if (!touch) return;
    touchStartX = touch.screenX;
    touchStartY = touch.screenY;
  };

  const handleTouchEnd = (event: TouchEvent): void => {
    const touch = event.changedTouches[0];
    if (!touch) return;

    const deltaX = touch.screenX - touchStartX;
    const deltaY = touch.screenY - touchStartY;

    // Only trigger on clearly horizontal swipes, never diagonal/vertical scrolling
    if (
      Math.abs(deltaX) < minSwipeDistance ||
      Math.abs(deltaX) <= Math.abs(deltaY)
    ) {
      return;
    }

    if (deltaX > 0 && !isNavOpen()) {
      openNav();
    } else if (deltaX < 0 && isNavOpen()) {
      closeNav();
    }
  };

  document.addEventListener('touchstart', handleTouchStart, { passive: true });
  document.addEventListener('touchend', handleTouchEnd, { passive: true });
}
