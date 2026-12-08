#!/usr/bin/env node
/*
  One command for the bench page: data, then figures (they read the data at page load), then videos.

    npm run figures                                  full quality
    npm run figures -- --preview                     15 fps, DPR 1
    npm run figures -- --eval /path/to/v2-eval        read the eval from another folder
    npm run figures -- --no-video                    data only
*/
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const pass = (names) => args.flatMap((a, i) => names.includes(a) ? [a, ...(args[i + 1] && !args[i + 1].startsWith('--') ? [args[i + 1]] : [])] : []);
const run = (file, a) => execFileSync(process.execPath, [path.join(here, file), ...a], { stdio: 'inherit' });

run('build-data.mjs', pass(['--eval']));
if (!args.includes('--no-video')) run('render-videos.mjs', [...(args.includes('--preview') ? ['--preview'] : []), ...pass(['--only'])]);
