import * as fs from 'node:fs';
import { execSync } from 'node:child_process';
import { quote, run } from '../utils/shell';

export async function packZip(stageDir: string, outputPath: string): Promise<void> {
    const isWin = process.platform === 'win32';
    const shell = isWin? 'cmd.exe' : '/bin/sh';
    if (isWin) {
        const psScript = [
            `$src = ${quote(stageDir)}`,
            `$dest = ${quote(outputPath)}`,
            `if (Test-Path $dest) { Remove-Item $dest -Force }`,
            `Set-Location -LiteralPath $src`,
            `Compress-Archive -Path * -DestinationPath $dest -Force`,
        ].join('; ');

        run(`powershell -NoProfile -NonInteractive -Command ${quote(psScript)}`);
        return;
    }

    try {
        execSync('zip -v', { stdio: 'ignore' });
    } catch {
        throw new Error('`zip` not found on PATH.');
    }

    const cmd = `cd ${quote(stageDir)} && zip -r ${quote(outputPath)} .`;
    run(cmd, { shell: shell });
}