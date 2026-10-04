// Globs don't overlap: lint-staged runs them in parallel, and two tools
// writing the same file at once would clash.
const config = {
  "*.{js,mjs,cjs,ts,tsx,mts,cts}": ["eslint --fix", "prettier --write"],
  "*.{json,md,css,yml,yaml}": "prettier --write",
};

export default config;
