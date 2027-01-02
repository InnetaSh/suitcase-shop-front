import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.resolve(__dirname, 'src'),
  envDir: __dirname,
  publicDir: path.resolve(__dirname, 'src/public'),
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'src/index.html'),
        about: path.resolve(__dirname, 'src/html/about.html'),
        admin: path.resolve(__dirname, 'src/html/admin.html'),
        cart: path.resolve(__dirname, 'src/html/cart.html'),
        catalog: path.resolve(__dirname, 'src/html/catalog.html'),
        contact: path.resolve(__dirname, 'src/html/contact.html'),
        product: path.resolve(__dirname, 'src/html/product.html'),
        account: path.resolve(__dirname, 'src/html/account.html'),
      },
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
