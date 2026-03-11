import convexPlugin from '@convex-dev/eslint-plugin';
import { defineConfig } from '@fullstacksjs/eslint-config';

export default defineConfig(
  {
    ignores: ['src/routeTree.gen.ts', 'convex/_generated'],
    tailwind: {
      callees: ['cn', 'cva'],
      entryPoint: './src/styles.css',
    },
    typescript: {
      projectService: {
        allowDefaultProject: ['scripts/init-auth.js'],
      },
      tsconfigRootDir: import.meta.dirname,
    },
    rules: {
      '@eslint-react/no-children-prop': 'off',
      'jsx-a11y/label-has-associated-control': [
        'error',
        { controlComponents: ['Input', 'Textarea'] },
      ],
    },
  },
  {
    files: ['**/convex/**/*.ts'],
    ...convexPlugin.configs.recommended[0],
    rules: {
      ...convexPlugin.configs.recommended[0].rules,
      'no-await-in-loop': 'off',
      'max-params': ['error', { max: 5 }],
      'no-bitwise': 'off',
    },
  },
);
