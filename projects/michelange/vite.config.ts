import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/portfolio-3d/michelange/',
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        strictExecutionOrder: true,
        codeSplitting: {
          groups: [{
            name: 'vendor',
            test: /node_modules[\\/]/,
            minSize: 40_000,
            maxSize: 240_000,
            entriesAware: true,
            entriesAwareMergeThreshold: 0,
          }],
        },
      },
    },
  },
})
