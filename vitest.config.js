import { fileURLToPath } from 'node:url';

const three = fileURLToPath(new URL('./assets/vendor/three/', import.meta.url));

export default {
  resolve: { alias: [{ find: /^three$/, replacement: `${three}three.module.min.js` }, { find: /^three\/addons\//, replacement: `${three}addons/` }] },
  test: { exclude: ['**/node_modules/**', '.claude/**', '.superpowers/**', '.worktrees/**'] },
};
