import * as fs from 'node:fs';
import * as path from 'node:path';
import { execSync } from 'node:child_process';
import { BROWSER_EXECUTABLES } from '../constants';
import type { BrowserName } from '../types';

export interface ResolveBrowserOptions {
    browser?: BrowserName | string;
    browserPath?: string;
}

function normalizeMaybePath(value: string, cwd = process.cwd()): string {
    return path.isAbsolute(value) ? value : path.resolve(cwd, value);
}

function firstExisting(paths: string[]): string | null {
    for (const item of paths) {
        const resolved = normalizeMaybePath(item);
        if (fs.existsSync(resolved)) {
            return resolved;
        }
    }
    return null;
}

function lookupCommand(commandName: string): string | null {
    const isWin = process.platform === 'win32';
    const shell = isWin? 'cmd.exe' : '/bin/sh';
    const command = isWin ? `where ${commandName}` : `command -v ${commandName}`;

    try {
        const output = execSync(command, {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
            shell: shell,
        }).trim();

        if (!output) {
            return null;
        }

        const firstLine = output.split(/\r?\n/)[0]?.trim();
        return firstLine || null;
    } catch {
        return null;
    }
}

function getBrowserKeys(browser?: string): Array<keyof typeof BROWSER_EXECUTABLES> {
    const raw = String(browser || '').trim().toLowerCase();

    if (
        raw === 'chrome' ||
        raw === 'chromium' ||
        raw === 'edge' ||
        raw === 'brave' ||
        raw === 'opera'
    ) {
        return [raw];
    }

    return ['chrome', 'chromium', 'edge', 'brave', 'opera'];
}

export function resolveBrowserExecutable(options: ResolveBrowserOptions = {}): string | null {
    const browserPath = options.browserPath?.trim();
    if (browserPath) {
        const direct = normalizeMaybePath(browserPath);
        if (fs.existsSync(direct)) {
            return direct;
        }
    }

    const keys = getBrowserKeys(options.browser);

    for (const key of keys) {
        const config = BROWSER_EXECUTABLES[key];

        const envCandidates = config.env
            .map((envName) => process.env[envName])
            .filter(Boolean) as string[];

        const envExisting = firstExisting(envCandidates);
        if (envExisting) {
            return envExisting;
        }

        const directCandidates: string[] = [];
        if (process.platform === 'win32') {
            directCandidates.push(...config.windows);
        } else if (process.platform === 'darwin') {
            directCandidates.push(...config.mac);
        } else {
            directCandidates.push(...config.linux);
        }

        const directExisting = firstExisting(directCandidates);
        if (directExisting) {
            return directExisting;
        }

        for (const commandName of config.commands) {
            const found = lookupCommand(commandName);
            if (found) {
                return found;
            }
        }
    }

    return null;
}