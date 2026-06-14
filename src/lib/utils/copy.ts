import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { IgnoreMatcher } from '@unsonet/ignore-patterns';

export async function copyPathRecursive(
  sourcePath: string,
  targetPath: string,
  ignoreMatcher?: IgnoreMatcher | null,
): Promise<void> {
  const stat = await fs.lstat(sourcePath);
  const isDirectory = stat.isDirectory();

  if (ignoreMatcher && ignoreMatcher.test(sourcePath, isDirectory)) {
    return;
  }

  if (stat.isSymbolicLink()) {
    const linkTarget = await fs.readlink(sourcePath);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.symlink(linkTarget, targetPath);
    return;
  }

  if (isDirectory) {
    await fs.mkdir(targetPath, { recursive: true });

    const entries = await fs.readdir(sourcePath, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const src = path.join(sourcePath, entry.name);
      const dst = path.join(targetPath, entry.name);
      await copyPathRecursive(src, dst, ignoreMatcher);
    }

    return;
  }

  if (stat.isFile()) {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.copyFile(sourcePath, targetPath);
  }
}