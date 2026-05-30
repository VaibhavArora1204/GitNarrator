import * as vscode from 'vscode';
import * as path from 'path';
import { getCommitRange, getDiffStatRange, getRepoRoot } from '../git/gitRunner';
import { parseLogOutput, summarizeForPrompt } from '../git/logParser';
import { analyzeDiffStat } from '../git/diffAnalyzer';
import { buildChangelogPrompt } from '../claude/prompts';
import { streamNarrative } from '../claude/client';
import { NarratorPanel } from '../ui/NarratorPanel';

export async function narratePR(context: vscode.ExtensionContext) {
  const from = await vscode.window.showInputBox({ prompt: 'From ref (branch, tag, or commit hash)', placeHolder: 'main' });
  if (!from) return;
  const to = await vscode.window.showInputBox({ prompt: 'To ref', placeHolder: 'HEAD' });
  if (!to) return;

  const panel = NarratorPanel.createOrShow(context.extensionUri);

  try {
    panel.startStreaming(`Analyzing ${from}..${to}...`);
    const [logRaw, statRaw] = await Promise.all([
      getCommitRange(from, to),
      getDiffStatRange(from, to)
    ]);
    const parsed = parseLogOutput(logRaw);
    const signals = analyzeDiffStat(statRaw);
    const repoName = path.basename(getRepoRoot());

    const prompt = buildChangelogPrompt({
      repoName,
      fromRef: from,
      toRef: to,
      commitSummary: summarizeForPrompt(parsed),
      diffSignals: `${signals.filesChanged} files changed, +${signals.insertions}/-${signals.deletions}\nTop files: ${signals.topFiles.join(', ')}`
    });

    await streamNarrative(context, panel, prompt, `Range: ${from} → ${to}`);
  } catch (err: any) {
    panel.showError(err.message);
  }
}
