import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const phpUrl = env.VITE_NOVA_DEV_PROXY === 'true' && env.NOVA_LOCAL_DASHBOARD_URL
    ? new URL(env.NOVA_LOCAL_DASHBOARD_URL) : null;

  return {
    base: './',
    server: {
      proxy: phpUrl ? {
        '/nova-api': {
          target: phpUrl.origin,
          changeOrigin: true,
          rewrite: path => path.replace(/^\/nova-api/, phpUrl.pathname.replace(/\/+$/, '')),
          configure(proxy) {
            proxy.on('proxyReq', (outgoing, incoming) => {
              const origin = incoming.headers.origin;
              const localFrontend = /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;
              const localBackend = ['localhost', '127.0.0.1', '[::1]'].includes(phpUrl.hostname);
              // The browser calls Vite on its own origin. Apache verifies the forwarded origin.
              if (localBackend && localFrontend.test(origin ?? '') && origin === 'http://' + incoming.headers.host) {
                outgoing.setHeader('Origin', phpUrl.origin);
              }
            });
          },
          cookieDomainRewrite: '',
          cookiePathRewrite: '/',
        },
      } : undefined,
    },
    build: {
      rollupOptions: {
        input: ['index.html', 'frontend/abdelrahmen.html', 'frontend/shahd.html', 'frontend/auth.html']
          .map(path => fileURLToPath(new URL(path, import.meta.url))),
      },
    },
  };
});
