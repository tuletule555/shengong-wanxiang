import { createApp } from 'vue';
import { createPinia } from 'pinia';
import 'virtual:uno.css';
import './styles/theme.css';
import App from './App.vue';
import { initializeDisplayMode } from './services/displayMode';
import { initPersistence } from './services/persistence';

initializeDisplayMode();
void initPersistence().finally(() => {
  const app = createApp(App);
  app.use(createPinia());
  app.mount('#app');
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const worker = new URL(import.meta.env.BASE_URL + 'sw.js', document.baseURI);
  void navigator.serviceWorker.register(worker).catch((error) => {
    console.warn('游戏离线缓存注册失败', error);
  });
}
