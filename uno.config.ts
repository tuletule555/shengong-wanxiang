import { defineConfig, presetWind3 } from 'unocss';

export default defineConfig({
  presets: [presetWind3()],
  theme: {
    containers: {
      sm: '640px',
      md: '768px',
      lg: '1024px'
    },
    fontFamily: {
      serif: '"Songti SC", "Noto Serif SC", "STSong", Georgia, serif',
      sans: '"PingFang SC", "Inter", -apple-system, BlinkMacSystemFont, sans-serif'
    }
  },
  safelist: [
    'grid-cols-1',
    'grid-cols-2',
    'grid-cols-3',
    'grid-cols-4',
    'md:grid-cols-2',
    'md:grid-cols-3',
    'md:grid-cols-4',
    'sm:grid-cols-2',
    'sm:grid-cols-3',
    'ring-2',
    'ring-[#F5DC9F]',
    'text-rose-600',
    'text-emerald-400',
    'text-emerald-700',
    'text-amber-300',
    'text-amber-700',
    'text-rose-300',
    'text-rose-700'
  ]
});
