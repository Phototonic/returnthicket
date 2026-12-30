import { bindings, defineConfig, triggers } from 'cf/config';
import * as entrypoint from './server/worker.mjs' with { type: 'cf-worker' };

// "npm run dev" uses a database that only exists on your own computer, and this is what it goes by.
const LOCAL = '00000000-0000-4000-8000-000000000000';

export default defineConfig(({ mode }) => {
  const local = mode == 'development';
  return {
    worker: {
      name: 'return-thicket',
      domains: ['returnthicket.com'],
      entrypoint,
      compatibilityDate: '2026-12-28',
      // The database can't leave the EU, so the server runs near it, in Frankfurt.
      placement: { region: 'aws:eu-central-1' },
      env: {
        DB: bindings.d1({ name: 'return-thicket', id: local ? LOCAL : undefined }),
        // What emails get scrambled with. The real one is only ever in Cloudflare's settings.
        EMAIL_KEY: local ? bindings.text('not a secret') : bindings.secret(),
        // Roughly how often everybody can ask for something in a minute, and how often they can plant something.
        LIMIT: bindings.rateLimit({ namespace: '7001', simple: { limit: 60, period: 60 } }),
        PLANTING: bindings.rateLimit({ namespace: '7002', simple: { limit: 12, period: 60 } }),
      },
      // Everything else is just files, which Cloudflare hands out for free. Wrong addresses get 404.html.
      assets: { runWorkerFirst: ['/api/*'], notFoundHandling: '404-page' },
      triggers: [triggers.scheduled({ schedule: '23 4 * * *' })],
      // Only what goes wrong is logged, and nothing about who was visiting.
      observability: { logs: { enabled: true, invocationLogs: false } },
    },
  };
});
