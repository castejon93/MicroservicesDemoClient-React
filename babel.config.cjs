// babel.config.cjs
// Babel transforms your source files before Jest runs them.
// Must be .cjs because package.json has "type": "module".

module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        // target the current Node.js version running Jest
        targets: { node: 'current' },
        // Transform ESM (import/export) → CommonJS (require/module.exports)
        // This is the key setting that makes Jest work with ESM projects
        modules: 'commonjs',
      },
    ],
    [
      '@babel/preset-react',
      {
        // 'automatic' runtime means you don't need "import React" in every JSX file
        // (matches React 17+ behavior)
        runtime: 'automatic',
      },
    ],
  ],
};