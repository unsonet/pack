export type PackExtension = 'zip' | 'tar.gz' | 'crx';

export type BrowserName = 'chrome' | 'chromium' | 'edge' | 'brave' | 'opera';

export interface PackOptions {
  input: string | string[];
  output?: string;
  ext?: PackExtension;
  name?: string;
  force?: boolean;
  cwd?: string;
  ignore?: string | null;
  browser?: BrowserName | string;
  browserPath?: string;
  startSymbols?: string;
  endSymbols?: string;
}

export interface PackResult {
  outputPath: string;
  filename: string;
  extension: PackExtension;
  createdAt: string;
  inputPaths: string[];
  browserPath?: string;
}

export interface ResolvedProjectInfo {
  projectName: string;
  version: string;
  isExtension: boolean;
}

export interface StageResult {
  rootDir: string;
  payloadDir: string;
  cleanup: () => Promise<void>;
}