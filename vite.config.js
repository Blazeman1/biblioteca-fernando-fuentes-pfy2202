import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import istanbul from 'vite-plugin-istanbul';

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Modo "cobertura" (npm run start:e2e): Istanbul instrumenta el código de
    // src/ para que Cypress mida qué líneas recorren las pruebas E2E. El
    // backend simulado (src/mocks) y las pruebas no cuentan: se mide el frontend.
    mode === 'cobertura' &&
      istanbul({
        include: ['src/**/*.{js,jsx}'],
        exclude: ['node_modules', 'src/**/*.test.{js,jsx}', 'src/mocks/**'],
        extension: ['.js', '.jsx'],
        requireEnv: false,
      }),
  ].filter(Boolean),
  // En modo cobertura no hay recarga en caliente (HMR): así React Refresh no
  // agrega código propio a cada componente que contaría como "no cubierto".
  server: mode === 'cobertura' ? { hmr: false } : {},
  build: {
    // JavaScript que entienden Chrome/Edge 87+, Firefox 78+ y Safari 14+.
    target: ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14'],
    // Librerías en archivos aparte: cambian poco y el navegador las mantiene en caché.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/](@apollo|graphql|rxjs|@wry|optimism|zen-observable|tslib)[\\/]/.test(id)) return 'apollo';
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler|@reduxjs|redux|immer)[\\/]/.test(id)) {
            return 'react';
          }
          return undefined;
        },
      },
    },
  },
}));
