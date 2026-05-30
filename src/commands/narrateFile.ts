import * as vscode from 'vscode';
import * as path from 'path';
import { getFileDiffLog, getRepoRoot } from '../git/gitRunner';
import { buildFileNarrativePrompt } from '../claude/prompts';
import { streamNarrative } from '../claude/client';
import { NarratorPanel } from '../ui/NarratorPanel';

export async function narrateFile(context: vscode.ExtensionContext) {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage('GitNarrator: Open a file first.');
    return;
  }

  const filePath = editor.document.uri.fsPath;
  const repoRoot = getRepoRoot();
  const relPath = path.relative(repoRoot, filePath);
  const panel = NarratorPanel.createOrShow(context.extensionUri);

  try {
    panel.startStreaming(`Loading history for ${relPath}...`);
    const diffLog = await getFileDiffLog(relPath, 20);
    const prompt = buildFileNarrativePrompt({
      filePath: relPath,
      repoName: path.basename(repoRoot),
      diffLog
    });
    await streamNarrative(context, panel, prompt, `File History — ${relPath}`);
  } catch (err: any) {
    panel.showError(err.message);
  }
}
