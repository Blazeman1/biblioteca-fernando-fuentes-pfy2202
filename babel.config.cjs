// Babel solo lo usa JEST (Vite compila con esbuild y no lee este archivo).
// Jest ejecuta las pruebas en Node con módulos CommonJS: Babel traduce los
// import/export, el JSX y el import.meta.env de Vite.
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  plugins: ['./jest/babel-import-meta-env.cjs'],
};
