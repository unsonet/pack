#!/usr/bin/env node

import {
  parseArgs,
} from '@unsonet/nodejs-utils';

import {
  pack,
} from '../lib/pack';

function normalizeCliList(value: unknown): string[] {
  if (value === undefined || value === null || value === false) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.flatMap(normalizeCliList);
  }

  return String(value)
    .split(/[,;\n]/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

async function main(): Promise<void> {
  const args: any = parseArgs(process.argv);

  const inputPaths = [
    ...normalizeCliList(args.input || args.i),
  ];

  if (!inputPaths.length) {
    throw new Error('You must provide at least one input path.');
  }

  const result = await pack({
    input: inputPaths,
    output: args.output || args.o || args.out,
    ext: args.ext || args.e,
    name: args.name || args.n,
    ignore:
      args.ignore === 'null'
        ? null
        : args.ignore,
    cwd: args.cwd,
    browser: args.browser,
    browserPath: args.browserPath,
    startSymbols:
      args.startSymbols ||
      args.start,
    endSymbols:
      args.endSymbols ||
      args.end,
    force: Boolean(
      args.force ||
      args.f,
    ),
  });

  console.log(
    JSON.stringify(result, null, 2),
  );
}

main().catch((err) => {
  console.error(
    'Error:',
    err?.message || err,
  );

  process.exit(1);
});