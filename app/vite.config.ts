import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { editorApiPlugin } from './editor-api.mjs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), editorApiPlugin()],
  server: {
    host: "0.0.0.0",
    allowedHosts: [
      "5173-ifqsr8mbxfbcw5rvu6jb8.e2b.app",
      "5173-impc458m6m1bfhv1wuhvf.e2b.app",
    ],
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 40,
            },
            {
              name: 'vendor',
              test: /node_modules[\\/]/,
              priority: 30,
              includeDependenciesRecursively: false,
            },
            {
              name: 'catalog-tolstoy',
              test: /(?:^|[\\/])stories\.canonical\.json$/,
              priority: 20,
              includeDependenciesRecursively: false,
            },
            {
              name: 'catalog-world',
              test: /world-fables\.canonical\.json$/,
              priority: 20,
              includeDependenciesRecursively: false,
            },
            {
              name: 'catalog-global',
              test: /global-stories\.canonical\.json$/,
              priority: 20,
              includeDependenciesRecursively: false,
            },
            {
              name: 'catalog-pilots',
              test: /(demo-retellings\.canonical|experience-pilots)\.json$/,
              priority: 20,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
})
