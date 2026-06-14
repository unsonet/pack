import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { quote, run } from '../utils/shell';

export async function packCrx(
    payloadDir: string,
    outputPath: string,
    browserPath: string,
): Promise<void> {
    const stageRoot = path.dirname(payloadDir);
    const generatedCrx = path.join(stageRoot, `${path.basename(payloadDir)}.crx`);
    const isWin = process.platform === 'win32';
    const shell = isWin ? 'cmd.exe' : '/bin/sh';

    if (isWin) {
        const cmd = `"${browserPath}" --pack-extension=${payloadDir}`;
        run(cmd);
    } else {
        run(`${quote(browserPath)} --pack-extension=${quote(payloadDir)}`, { shell: shell });
    }

    const exists = await fs.stat(generatedCrx).then(() => true).catch(() => false);
    if (!exists) {
        throw new Error(`Browser did not produce ${generatedCrx}. CRX packaging failed.`);
    }

    await fs.rm(outputPath, { force: true }).catch(() => { });
    await fs.rename(generatedCrx, outputPath);
}