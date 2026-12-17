import { readonly, ref } from 'vue';

interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

const installPrompt = ref<InstallPromptEvent | null>(null);
const fullscreenAvailable = ref(false);
const inFullscreen = ref(false);
const installed = ref(false);

export function initializeDisplayMode() {
  const appModes = ['fullscreen', 'standalone'].map((mode) => window.matchMedia(`(display-mode: ${mode})`));
  const legacyStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;

  function updateDisplayMode() {
    inFullscreen.value = Boolean(document.fullscreenElement);
    installed.value = legacyStandalone || appModes.some((query) => query.matches) && !inFullscreen.value;
    fullscreenAvailable.value = Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
    document.documentElement.classList.toggle('is-immersive', installed.value || inFullscreen.value);
    // 部分 iPhone 主屏应用恢复时，视口会暂时少报一段状态栏高度。
    // 只在独立竖屏且宽度匹配整屏时补足，分屏、软键盘和网页不套用屏幕尺寸。
    const viewport = Math.max(window.innerHeight, window.visualViewport?.height ?? 0);
    const screen = window.screen;
    const gap = screen.height - viewport;
    const fill = legacyStandalone && Math.abs(screen.width - window.innerWidth) <= 1 &&
      screen.height > screen.width && gap > 0 && gap <= 110;
    document.documentElement.style.setProperty('--screen-extension', (fill ? gap : 0) + 'px');
    document.documentElement.style.setProperty('--standalone-height', (fill ? screen.height : viewport) + 'px');
  }

  document.addEventListener('fullscreenchange', updateDisplayMode);
  window.addEventListener('resize', updateDisplayMode);
  window.addEventListener('pageshow', updateDisplayMode);
  window.addEventListener('orientationchange', () => requestAnimationFrame(updateDisplayMode));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateDisplayMode();
  });
  window.visualViewport?.addEventListener('resize', updateDisplayMode);
  for (const query of appModes) query.addEventListener('change', updateDisplayMode);
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt.value = event as InstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => { installPrompt.value = null; });
  updateDisplayMode();
}

export async function installGame() {
  const event = installPrompt.value;
  if (!event) return;
  installPrompt.value = null;
  await event.prompt();
}

export async function toggleFullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}

export const gameDisplay = {
  installPrompt: readonly(installPrompt),
  fullscreenAvailable: readonly(fullscreenAvailable),
  inFullscreen: readonly(inFullscreen),
  installed: readonly(installed)
};
