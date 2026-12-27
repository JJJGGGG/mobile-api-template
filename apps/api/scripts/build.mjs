import { build } from 'esbuild';
import { bundleOptions } from './bundle.mjs';

await build(bundleOptions({ entryPoints: { main: 'src/main.ts' }, outdir: 'dist' }));
