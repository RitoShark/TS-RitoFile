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
    'no-unused-vars': 'error',
    'prefer-const': 'error'
  },
  env: {
    node: true,
    es2020: true
  }
};