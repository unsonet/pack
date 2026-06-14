import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { createIgnoreMatcher } from '@unsonet/ignore-patterns';
import { ALLOWED_EXTENSIONS } from './constants';
import type { PackExtension, PackOptions, PackResult } from './types';
import { resolveProjectInfo } from './utils/project-info';
import { resolveBrowserExecutable } from './utils/browser';
import { stageInputs } from './utils/stage';
import { packZip } from './packer/zip';
import { packTarGz } from './packer/tar-gz';
import { packCrx } from './packer/crx';
import { sanitizeFilename, templating } from '@unsonet/js-utils';

function normalizeInputList(input: string | string[]): string[] {
  const values = Array.isArray(input) ? input : [input];

  return values
    .flatMap((item) => String(item).split(/[,;\n]/g))
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => path.resolve(item));
}

function isNullLike(value: unknown): boolean {
  return value === null || value === undefined || value === 'null';
}

function resolveOutputDirectory(inputPaths: string[], output?: string): string {
  if (output) {
    return path.resolve(output);
  }

  if (inputPaths.length === 1) {
    const stat = fs.stat(inputPaths[0]).catch(() => null as any);
    return path.dirname(inputPaths[0]);
  }

  return process.cwd();
}

function resolveFinalExtension(ext?: PackExtension): PackExtension {
  const value = String(ext || 'zip').toLowerCase() as PackExtension;
  if (!ALLOWED_EXTENSIONS.includes(value as any)) {
    throw new Error(`Unknown extension '${ext}'. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
  }
  return value;
}

export class Pack {
  constructor(public readonly options: PackOptions) { }

  async run(): Promise<PackResult> {
    const cwd = path.resolve(this.options.cwd || process.cwd());
    const inputPaths = normalizeInputList(this.options.input);

    if (!inputPaths.length) {
      throw new Error('You must provide at least one input path.');
    }

    for (const inputPath of inputPaths) {
      const stat = await fs.stat(inputPath).catch(() => null);
      if (!stat) {
        throw new Error(`Input path not found: ${inputPath}`);
      }
    }

    const extension = resolveFinalExtension(this.options.ext);
    const projectInfo = await resolveProjectInfo(inputPaths, cwd);

    const isBundle = inputPaths.length > 1;
    const projectName = isBundle ? 'bundle' : projectInfo.projectName;
    const version = projectInfo.version || 'local';

    const ignoreMatcher = await createIgnoreMatcher({
      ignore: isNullLike(this.options.ignore) ? null : this.options.ignore,
      cwd,
    });

    const stage = await stageInputs(inputPaths, ignoreMatcher);

    const outputDir = this.options.output
      ? path.resolve(this.options.output)
      : (inputPaths.length === 1 ? path.dirname(inputPaths[0]) : cwd);

    await fs.mkdir(outputDir, { recursive: true });

    const vars: Record<string, string> = {
      name: projectName,
      version,
      'version-kebab': String(version).replace(/\./g, '-'),
      'version-snake': String(version).replace(/\./g, '_'),
      folder: projectName,
      timestamp: new Date().toISOString().replace(/[:.]/g, '-'),
    };

    const defaultPattern = isBundle ? '{{name}}-{{timestamp}}' : '{{name}}-{{version}}';
    const namePattern = this.options.name || defaultPattern;

    const startSymbols = this.options.startSymbols || '{{';
    const endSymbols = this.options.endSymbols || '}}';

    let baseName = templating({
      startSymbols,
      endSymbols,
      text: namePattern,
      insideTags: true,
      callbackFn: (token: string) => {
        const key = token
          .slice(startSymbols.length, token.length - endSymbols.length)
          .trim()
          .toLowerCase();

        if (Object.prototype.hasOwnProperty.call(vars, key)) {
          return vars[key];
        }

        return token;
      },
    });

    baseName = sanitizeFilename(baseName);

    baseName = sanitizeFilename(baseName);

    const filename = extension === 'tar.gz'
      ? `${baseName}.tar.gz`
      : `${baseName}.${extension}`;

    const outputPath = path.join(outputDir, filename);

    if (await fs.stat(outputPath).then(() => true).catch(() => false)) {
      if (!this.options.force) {
        await stage.cleanup();
        throw new Error(`Output file already exists: ${outputPath}. Use --force to overwrite.`);
      }

      await fs.rm(outputPath, { force: true }).catch(() => { });
    }

    try {
      let browserPath: string | null | undefined;

      if (extension === 'crx') {
        browserPath = resolveBrowserExecutable({
          browser: this.options.browser,
          browserPath: this.options.browserPath,
        });

        if (!browserPath) {
          throw new Error(
            'Browser executable not found. Set --browserPath or use one of: chrome, chromium, edge, brave, opera.',
          );
        }

        if (!projectInfo.isExtension && inputPaths.length === 1) {
          const manifestInside = await fs.stat(path.join(inputPaths[0], 'manifest.json')).then(() => true).catch(() => false);
          if (!manifestInside) {
            throw new Error('CRX packaging is allowed only for browser extensions (manifest.json not found).');
          }
        }

        await packCrx(stage.payloadDir, outputPath, browserPath);
      } else if (extension === 'zip') {
        await packZip(stage.payloadDir, outputPath);
      } else if (extension === 'tar.gz') {
        await packTarGz(stage.payloadDir, outputPath);
      } else {
        throw new Error(`Unsupported extension: ${extension}`);
      }

      return {
        outputPath,
        filename,
        extension,
        createdAt: new Date().toISOString(),
        inputPaths,
        browserPath: browserPath || undefined,
      };
    } finally {
      await stage.cleanup();
    }
  }
}

export async function pack(options: PackOptions): Promise<PackResult> {
  return new Pack(options).run();
}