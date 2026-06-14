import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import type { IgnoreMatcher } from '@unsonet/ignore-patterns';
import { copyPathRecursive } from './copy';
import type { StageResult } from '../types';
import { sanitizeFilename } from '@unsonet/js-utils';


function uniqueTopLevelName(name: string, usedNames: Set<string>): string {
  const base = sanitizeFilename(name || 'item');
  let candidate = base;
  let counter = 2;

  while (usedNames.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  usedNames.add(candidate);
  return candidate;
}

export async function stageInputs(
  inputPaths: string[],
  ignoreMatcher: IgnoreMatcher | null,
): Promise<StageResult> {
  const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'unsonet-pack-'));
  const payloadDir = path.join(rootDir, 'payload');

  await fs.mkdir(payloadDir, { recursive: true });

  try {
    const usedNames = new Set<string>();

    if (inputPaths.length === 1) {
      const sourcePath = inputPaths[0];
      const stat = await fs.stat(sourcePath);

      if (stat.isDirectory()) {
        const entries = await fs.readdir(sourcePath, { withFileTypes: true });
        entries.sort((a, b) => a.name.localeCompare(b.name));

        for (const entry of entries) {
          const src = path.join(sourcePath, entry.name);
          const dst = path.join(payloadDir, entry.name);
          await copyPathRecursive(src, dst, ignoreMatcher);
        }
      } else {
        const dst = path.join(payloadDir, path.basename(sourcePath));
        await copyPathRecursive(sourcePath, dst, ignoreMatcher);
      }

      return {
        rootDir,
        payloadDir,
        cleanup: async () => {
          await fs.rm(rootDir, { recursive: true, force: true }).catch(() => {});
        },
      };
    }

    for (const sourcePath of inputPaths) {
      const stat = await fs.stat(sourcePath);
      const baseName = uniqueTopLevelName(path.basename(sourcePath), usedNames);
      const dst = path.join(payloadDir, baseName);

      if (stat.isDirectory()) {
        await copyPathRecursive(sourcePath, dst, ignoreMatcher);
      } else {
        await copyPathRecursive(sourcePath, dst, ignoreMatcher);
      }
    }

    return {
      rootDir,
      payloadDir,
      cleanup: async () => {
        await fs.rm(rootDir, { recursive: true, force: true }).catch(() => {});
      },
    };
  } catch (err) {
    await fs.rm(rootDir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }
}