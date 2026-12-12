export default {
  base: '/',
  build: { outDir: 'dist' },
  optimizeDeps: { exclude: ['three'] }
}
// Windows restricted workspace: npm run dev -- --config scripts/vite-local.mjs --configLoader native
