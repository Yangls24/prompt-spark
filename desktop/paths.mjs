import path from 'node:path';
import { resolveConfigPath } from '../plugin/src/config.mjs';
process.stdout.write(path.join(path.dirname(resolveConfigPath()), 'desktop'));
