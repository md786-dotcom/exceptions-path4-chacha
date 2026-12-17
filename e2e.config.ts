import { web } from '@e2e-dev/web';
import type { E2EConfig } from 'e2e';

process.loadEnvFile('.env.local');

export default {
  targets: [
    {
      engine: web(),
      app: {
        url: 'http://127.0.0.1:0',
        command: {
          executable: 'node',
          args: ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '{port}'],
          log: '.e2e/logs/app.log',
          env: {
            NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
            NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
          },
        },
      },
    },
  ],
  credentials: {
    staff: {
      username: process.env.STAFF_EMAIL ?? '',
      password: process.env.STAFF_PASSWORD ?? '',
    },
  },
  video: 'on',
} satisfies E2EConfig;
