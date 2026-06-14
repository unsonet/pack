import { execSync } from 'node:child_process';
import { quote, run } from '../utils/shell';

export async function packTarGz(stageDir: string, outputPath: string): Promise<void> {
    const isWin = process.platform === 'win32';
    const shell = isWin? 'cmd.exe' : '/bin/sh';
  try {
    execSync('tar --version', { stdio: 'ignore' });
  } catch {
    throw new Error('`tar` not found on PATH.');
  }

  const cmd = `cd ${quote(stageDir)} && tar -czf ${quote(outputPath)} .`;
  run(cmd, { shell: shell });
}