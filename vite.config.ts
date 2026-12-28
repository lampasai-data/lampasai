import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Content-Security-Policy for the built site. GitHub Pages cannot send HTTP
// headers, so it goes in a <meta> tag (which cannot carry frame-ancestors).
// Build only: the dev server injects inline scripts (React refresh) that this
// policy would block.
function contentSecurityPolicy(supabaseUrl: string, turnstile: boolean): Plugin {
  const supabase = new URL(supabaseUrl).host
  // Cloudflare Turnstile (anti-spam on the forms) loads a script and an iframe.
  const cf = turnstile ? ' https://challenges.cloudflare.com' : ''
  const policy = [
    "default-src 'self'",
    `script-src 'self'${cf}`,
    `frame-src 'self'${cf}`,
    // Inline styles: motion animates through style attributes.
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    `img-src 'self' data: blob: https://${supabase}`,
    `connect-src 'self' https://${supabase} wss://${supabase}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    // Google only allows signing in from this port: better refuse to start than
    // move to 5174 when a dev server is already running.
    server: { port: 5173, strictPort: true },
    // Read, then deleted, by scripts/prerender-routes.mjs.
    build: { manifest: true },
    plugins: [react(), tailwindcss(), contentSecurityPolicy(env.VITE_SUPABASE_URL, Boolean(env.VITE_TURNSTILE_SITE_KEY))],
  }
})
