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
    const safeHeight = window.visualViewport?.height;
    const height = Math.max(window.innerHeight, safeHeight ?? 0);
    document.documentElement.style.setProperty('--standalone-height', `${height}px`);
  }

  document.addEventListener('fullscreenchange', updateDisplayMode);
  window.addEventListener('resize', updateDisplayMode);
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
