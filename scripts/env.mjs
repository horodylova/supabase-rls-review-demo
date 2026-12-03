import { execSync } from 'node:child_process';

export function loadEnv() {
  const raw = execSync('npx supabase status -o env', { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  const vars = {};
  for (const line of raw.split('\n')) {
    const match = line.match(/^([A-Z_]+)="?(.*?)"?$/);
    if (match) vars[match[1]] = match[2];
  }
  if (!vars.API_URL || !vars.ANON_KEY || !vars.SERVICE_ROLE_KEY) {
    throw new Error('Local Supabase is not running. Run: npx supabase start');
  }
  return {
    url: vars.API_URL,
    anonKey: vars.ANON_KEY,
    serviceKey: vars.SERVICE_ROLE_KEY,
  };
}

export const PASSWORD = 'Demo-password-2026';

export const USERS = {
  rivera: { email: 'parent.rivera@example.test', app_metadata: {} },
  okafor: { email: 'parent.okafor@example.test', app_metadata: {} },
  office: { email: 'office@example.test', app_metadata: { role: 'staff' } },
  nurse: { email: 'nurse@example.test', app_metadata: { role: 'health_viewer' } },
};
