export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    middlewareMode: false,
    proxy: {
      "/api": {
        target: "https://cxsearch-backend-c4d5cdbqhygrb4f2.centralindia-01.azurewebsites.net",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
  // Add this for proper SPA routing in production
  preview: {
    port: 4173,
  },
});