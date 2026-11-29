import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * The site's public address, for link previews (og:image must be an absolute URL).
 * SITE_URL wins if set; otherwise Netlify's URL or Vercel's production domain, which those hosts set during builds.
 * Locally it is empty, so the tags fall back to relative paths.
 */
function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const raw = process.env.SITE_URL || process.env.URL || (vercel ? `https://${vercel}` : '')
  return raw.replace(/\/+$/, '')
}

function linkPreviewUrls(): Plugin {
  return { name: 'link-preview-urls', transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl()) }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), linkPreviewUrls()],
  build: {
    rolldownOptions: {
      output: {
        // Separate long-lived vendor chunks so app updates don't invalidate them.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            {
              name: 'charts',
              test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|decimal\.js-light|es-toolkit|eventemitter3|react-redux|@reduxjs|immer|reselect|use-sync-external-store|tiny-invariant|clsx)[\\/]/,
            },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Show console output so the acceptance test's match-rate report is printed on every run.
    silent: false,
  },
})
