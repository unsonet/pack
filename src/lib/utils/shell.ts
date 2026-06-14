import { execSync, type ExecSyncOptions } from 'node:child_process';

export function quote(value: string): string {
  return `"${String(value).replace(/"/g, '\\"')}"`;
}

export function run(command: string, options: ExecSyncOptions = {}): void {
  console.log('$', command);
  execSync(command, {
    stdio: 'inherit',
    ...options,
  });
}