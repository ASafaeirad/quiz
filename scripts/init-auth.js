#! /usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const envFile = path.join(import.meta.dirname, '..', '.env.local');

if (!fs.existsSync(envFile)) {
  console.warn('[InitAuth] No .env.local file found.');
  process.exit(0);
}

process.loadEnvFile(envFile);

const runOnceWorkflow = process.argv.includes('--once');

if (runOnceWorkflow && process.env.SETUP_SCRIPT_RAN !== undefined) {
  process.exit(0);
}

const deploymentName = process.env.CONVEX_DEPLOYMENT.split(':').slice(-1)[0];

const variables = JSON.stringify({
  help:
    'This template includes prebuilt sign-in via GitHub OAuth and ' +
    'magic links via Resend. ' +
    'This command can help you configure the credentials for these services ' +
    'via additional Convex environment variables.',
  providers: [
    {
      name: 'GitHub OAuth',
      help:
        'Create a GitHub OAuth App, follow the instruction here: ' +
        'https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app\n\n' +
        `When you're asked for a callback URL use:\n\n` +
        `  https://${deploymentName}.convex.site/api/auth/callback/github`,
      variables: [
        {
          name: 'AUTH_GITHUB_ID',
          description: 'the Client ID of your GitHub OAuth App',
        },
        {
          name: 'AUTH_GITHUB_SECRET',
          description: 'the generated client secret',
        },
      ],
    },
    {
      name: 'Resend',
      help: 'Sign up for Resend at https://resend.com/signup. Then create an API Key.',
      variables: [
        {
          name: 'AUTH_RESEND_KEY',
          description: 'the API Key',
        },
      ],
    },
  ],
  success: "You're all set.",
});

console.error(
  'You chose Convex Auth as the auth solution. ' +
    'This command will walk you through setting up ' +
    'the required Convex environment variables',
);

const result = spawnSync(
  'npx',
  ['@convex-dev/auth', '--variables', variables, '--skip-git-check'],
  { stdio: 'inherit' },
);

if (runOnceWorkflow) {
  fs.writeFileSync('.env.local', `\nSETUP_SCRIPT_RAN=1\n`, { flag: 'a' });
}

process.exit(result.status);
