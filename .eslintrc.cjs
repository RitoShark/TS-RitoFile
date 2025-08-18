module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module'
  },
  plugins: ['@typescript-eslint'],
  extends: [
    'eslint:recommended'
  ],
  rules: {
    // Disable unused vars for library development - many exports are for API completeness
    'no-unused-vars': 'off',
    'prefer-const': 'error',
    'no-undef': 'off' // TypeScript handles this
  },
  env: {
    node: true,
    es2020: true
  }
};