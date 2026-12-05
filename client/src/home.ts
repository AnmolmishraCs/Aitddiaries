import { applyCopy, t } from './copy';

applyCopy();

const fullscreenButton = document.getElementById('fullscreen-btn') as HTMLButtonElement;
const status = document.getElementById('status') as HTMLElement;

type OrientationLock = { lock?: (orientation: string) => Promise<void> };

async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen();
    // Landscape lock only works in fullscreen on supporting browsers (Android Chrome). Failure is fine.
    await (screen.orientation as unknown as OrientationLock)
      .lock?.('landscape')
      .catch(() => undefined);
  } catch {
    status.textContent = t('home.fullscreen_unsupported');
  }
}

fullscreenButton.addEventListener('click', () => {
  void toggleFullscreen();
});
