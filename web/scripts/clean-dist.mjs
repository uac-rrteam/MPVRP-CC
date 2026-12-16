import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';

// dist contains only generated site output.
await rm(resolve(import.meta.dirname, '../dist'), { recursive: true, force: true });
