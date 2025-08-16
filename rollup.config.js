import typescript from '@rollup/plugin-typescript';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

const isProduction = process.env.NODE_ENV === 'production';

const external = [
  ...Object.keys(pkg.dependencies || {}),
  ...Object.keys(pkg.peerDependencies || {}),
  'fs', 'path', 'util', 'crypto', 'zlib'
];

// For CommonJS, we want to bundle internal modules but keep Node.js built-ins external
const externalCjs = [
  'fs', 'path', 'util', 'crypto', 'zlib'
];

const commonPlugins = [
  typescript({
    sourceMap: !isProduction,
    inlineSources: !isProduction,
    removeComments: isProduction
  })
];

const commonOutput = {
  sourcemap: !isProduction,
  exports: 'named',
  interop: 'auto'
};

export default [
  // CommonJS build
  {
    input: 'src/index.ts',
    output: {
      ...commonOutput,
      file: 'dist/cjs/index.cjs',
      format: 'cjs'
    },
    plugins: [
      typescript({
        tsconfig: './tsconfig.cjs.json',
        sourceMap: !isProduction,
        inlineSources: !isProduction,
        removeComments: isProduction
      })
    ],
    external: externalCjs,
    onwarn(warning, warn) {
      if (warning.code === 'CIRCULAR_DEPENDENCY') return;
      warn(warning);
    }
  },
  // ES Module build
  {
    input: 'src/index.ts',
    output: {
      ...commonOutput,
      file: 'dist/esm/index.js',
      format: 'es'
    },
    plugins: [
      typescript({
        tsconfig: './tsconfig.esm.json',
        sourceMap: !isProduction,
        inlineSources: !isProduction,
        removeComments: isProduction
      })
    ],
    external,
    onwarn(warning, warn) {
      if (warning.code === 'CIRCULAR_DEPENDENCY') return;
      warn(warning);
    }
  }
];