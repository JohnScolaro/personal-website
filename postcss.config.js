const path = require('path');

module.exports = {
  plugins: {
    '@tailwindcss/postcss': {},
    [path.resolve(process.cwd(), 'scripts/postcss-typography-layer.cjs')]: {},
  },
}
