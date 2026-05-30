import * as vscode from 'vscode';
import * as path from 'path';
import { getLog, getDiffStat, getCurrentHead, getRepoRoot } from '../git/gitRunner';
import { parseLogOutput, summarizeForPrompt } from '../git/logParser';
import { analyzeDiffStat } from '../git/diffAnalyzer';
import { buildRepoNarrativePrompt } from '../claude/prompts';
import { streamNarrative } from '../claude/client';
import { NarratorPanel } from '../ui/NarratorPanel';
import { CacheManager } from '../storage/cache';

export async function narrateRepo(context: vscode.ExtensionContext) {
  const config = vscode.workspace.getConfiguration('gitnarrator');
  const timePeriod = config.get<string>('defaultTimePeriod', '2 weeks');
  const maxCommits = config.get<number>('maxCommits', 100);

  const panel = NarratorPanel.createOrShow(context.extensionUri);

  try {
    const head = await getCurrentHead();
    const cacheKey = `repo-${head}-${timePeriod}`;
    const cached = await CacheManager.get(context, cacheKey);
    if (cached) {
      panel.startStreaming(`Repo Narrative (cached) — last ${timePeriod}`);
      panel.appendChunk(cached);
      panel.finishStreaming();
      return;
    }

    panel.startStreaming(`Analyzing last ${timePeriod}...`);

    const [logRaw, statRaw] = await Promise.all([
      getLog(timePeriod, maxCommits),
      getDiffStat(timePeriod)
    ]);

    const parsed = parseLogOutput(logRaw);
    const signals = analyzeDiffStat(statRaw);
    const repoName = path.basename(getRepoRoot());

    const prompt = buildRepoNarrativePrompt({
      repoName,
      timePeriod,
      commitSummary: summarizeForPrompt(parsed),
      diffSignals: `${signals.filesChanged} files changed, +${signals.insertions}/-${signals.deletions} lines\nMost changed: ${signals.topFiles.join(', ')}`
    });

    // Stream and cache
    let fullText = '';
    const origAppend = panel.appendChunk.bind(panel);
    panel.appendChunk = (text: string) => { fullText += text; origAppend(text); };

    await streamNarrative(context, panel, prompt, `Repo Narrative — last ${timePeriod}`);

    panel.appendChunk = origAppend; // restore
    if (config.get<boolean>('enableCache', true)) {
      await CacheManager.set(context, cacheKey, fullText);
    }

  } catch (err: any) {
    panel.showError(err.message);
  }
}
