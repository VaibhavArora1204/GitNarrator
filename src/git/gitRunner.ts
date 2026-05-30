import { execFile } from 'child_process';
import { promisify } from 'util';
import * as vscode from 'vscode';

const execFileAsync = promisify(execFile);

export function getRepoRoot(): string {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    throw new Error('No workspace folder open');
  }
  return folders[0].uri.fsPath;
}

export async function runGit(args: string[], cwd?: string): Promise<string> {
  const repoRoot = cwd ?? getRepoRoot();
  try {
    const { stdout } = await execFileAsync('git', args, { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 });
    return stdout.trim();
  } catch (err: any) {
    throw new Error(`git ${args[0]} failed: ${err.message}`);
  }
}

export async function getCurrentHead(): Promise<string> {
  return runGit(['rev-parse', 'HEAD']);
}

export async function getLog(since: string, maxCount: number): Promise<string> {
  // Format: hash|author|date|subject
  return runGit([
    'log',
    `--since=${since}`,
    `--max-count=${maxCount}`,
    '--format=%H|%an|%ai|%s',
    '--no-merges'
  ]);
}

export async function getDiffStat(since: string): Promise<string> {
  return runGit(['diff', `HEAD@{${since}}`, 'HEAD', '--stat', '--no-color']);
}

export async function getFileDiffLog(filePath: string, maxCount: number = 20): Promise<string> {
  return runGit([
    'log',
    `-${maxCount}`,
    '--follow',
    '-p',
    '--format=### Commit: %H%nAuthor: %an%nDate: %ai%nMessage: %s%n',
    '--',
    filePath
  ]);
}

export async function getCommitRange(from: string, to: string): Promise<string> {
  return runGit([
    'log',
    `${from}..${to}`,
    '--format=%H|%an|%ai|%s',
    '--no-merges'
  ]);
}

export async function getDiffStatRange(from: string, to: string): Promise<string> {
  return runGit(['diff', `${from}..${to}`, '--stat', '--no-color']);
}
