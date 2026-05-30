import * as vscode from 'vscode';
import * as path from 'path';
import { getLog, getDiffStat, getRepoRoot } from '../git/gitRunner';
import { parseLogOutput, summarizeForPrompt } from '../git/logParser';
import { analyzeDiffStat } from '../git/diffAnalyzer';
import { buildChangelogPrompt } from '../claude/prompts';
import { streamNarrative } from '../claude/client';
import { NarratorPanel } from '../ui/NarratorPanel';

export async function generateChangelog(context: vscode.ExtensionContext) {
  const since = await vscode.window.showInputBox({
    prompt: 'Generate changelog since (tag, branch, or date)',
    placeHolder: 'v1.0.0 or "2 weeks ago"'
  });
  if (!since) return;

  const panel = NarratorPanel.createOrShow(context.extensionUri);

  try {
    panel.startStreaming(`Building changelog since ${since}...`);
    const [logRaw, statRaw] = await Promise.all([
      getLog(since, 200),
      getDiffStat(since)
    ]);
    const parsed = parseLogOutput(logRaw);
    const signals = analyzeDiffStat(statRaw);
    const repoName = path.basename(getRepoRoot());

    const prompt = buildChangelogPrompt({
      repoName,
      fromRef: since,
      toRef: 'HEAD',
      commitSummary: summarizeForPrompt(parsed),
      diffSignals: `${signals.filesChanged} files changed, +${signals.insertions}/-${signals.deletions}\nTop files: ${signals.topFiles.join(', ')}`
    });

    await streamNarrative(context, panel, prompt, `Changelog since ${since}`);
  } catch (err: any) {
    panel.showError(err.message);
  }
}
