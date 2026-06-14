import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { ResolvedProjectInfo } from '../types';

async function existsAndStat(targetPath: string): Promise<{ exists: boolean; isFile: boolean }> {
  try {
    const stat = await fs.stat(targetPath);
    return {
      exists: true,
      isFile: stat.isFile(),
    };
  } catch {
    return {
      exists: false,
      isFile: false,
    };
  }
}

export async function findUpFile(startDir: string, fileName: string): Promise<string | null> {
  let current = path.resolve(startDir);

  while (true) {
    const candidate = path.join(current, fileName);
    const info = await existsAndStat(candidate);

    if (info.exists && info.isFile) {
      return candidate;
    }

    const parent = path.dirname(current);
    if (parent === current) {
      return null;
    }

    current = parent;
  }
}

export async function readJsonIfExists(filePath: string): Promise<any | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function resolveProjectInfo(
  inputPaths: string[],
  cwd: string,
): Promise<ResolvedProjectInfo> {
  const firstInput = path.resolve(inputPaths[0]);
  let searchStart = firstInput;

  try {
    const stat = await fs.stat(firstInput);
    if (!stat.isDirectory()) {
      searchStart = path.dirname(firstInput);
    }
  } catch {
    searchStart = path.dirname(firstInput);
  }

  const packageJsonPath = await findUpFile(searchStart, 'package.json');
  if (packageJsonPath) {
    const pj = await readJsonIfExists(packageJsonPath);
    if (pj && typeof pj === 'object') {
      return {
        projectName: typeof pj.name === 'string' ? pj.name.split('/').pop() || path.basename(firstInput) : path.basename(firstInput),
        version: typeof pj.version === 'string' ? pj.version : 'local',
        isExtension: false,
      };
    }
  }

  const manifestJsonPath = await findUpFile(searchStart, 'manifest.json');
  if (manifestJsonPath) {
    const manifest = await readJsonIfExists(manifestJsonPath);
    if (manifest && typeof manifest === 'object') {
      return {
        projectName: inputPaths.length > 1 ? 'bundle' : path.basename(firstInput),
        version: typeof manifest.version === 'string' ? manifest.version : 'local',
        isExtension: true,
      };
    }
  }

  const rootPackage = path.resolve(cwd, 'package.json');
  const rootJson = await readJsonIfExists(rootPackage);
  if (rootJson && typeof rootJson === 'object') {
    return {
      projectName: inputPaths.length > 1 ? 'bundle' : path.basename(firstInput),
      version: typeof rootJson.version === 'string' ? rootJson.version : 'local',
      isExtension: false,
    };
  }

  return {
    projectName: inputPaths.length > 1 ? 'bundle' : path.basename(firstInput),
    version: 'local',
    isExtension: false,
  };
}