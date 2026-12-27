// esbuild options shared by `npm run build`, `npm run dev` and the bundle smoke test, so all three
// produce the bundle that runs in production.

// Nest loads these only when a feature that needs them is used (microservices, websockets, validation
// pipes, mapped types). The API uses none, so they stay out of the bundle.
const optionalNestPackages = [
  '@nestjs/microservices',
  '@nestjs/websockets',
  '@nestjs/platform-fastify',
  '@nestjs/mapped-types',
  'class-transformer',
  'class-validator',
];

// CommonJS dependencies (Express, pg) call require() on Node built-ins, which fails inside an ES
// module bundle ("Dynamic require is not supported"). This gives those calls a require().
const requireBanner = [
  "import { createRequire as __createRequire } from 'node:module';",
  'const require = __createRequire(import.meta.url);',
].join('\n');

export function bundleOptions({ entryPoints, outdir }) {
  return {
    entryPoints,
    outdir,
    outExtension: { '.js': '.mjs' },
    bundle: true,
    platform: 'node',
    target: 'node24',
    format: 'esm',
    sourcemap: true,
    legalComments: 'none',
    // Errors are named by their class. Without this, bundling renames colliding classes (DatabaseError2).
    keepNames: true,
    external: optionalNestPackages,
    banner: { js: requireBanner },
    logLevel: 'info',
  };
}
