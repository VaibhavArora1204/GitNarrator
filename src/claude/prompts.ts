export const SYSTEM_PROMPT = `You are a senior software engineer who specializes in reading git history and explaining codebases to humans. You write clear, direct, opinionated narratives — not documentation.

Rules:
- Write in plain English. No corporate jargon.
- Be specific: reference actual file names, author names, and dates from the data.
- Identify the theme or story of the changes — what problem was being solved?
- Flag anything unusual: lots of deletions, a file touched 5+ times, sudden new directories.
- End with 1-2 sentences on "where this is heading" if you can infer it.
- Format with markdown: use ## headers, bullet points where helpful. Keep it scannable.
- Never hallucinate. If you can't tell what something means, say so.`;

export function buildRepoNarrativePrompt(params: {
  repoName: string;
  timePeriod: string;
  commitSummary: string;
  diffSignals: string;
}): string {
  return `## Repository: ${params.repoName}
## Time period analyzed: ${params.timePeriod}

### Commit History
${params.commitSummary}

### Diff Summary (files changed)
${params.diffSignals}

---

Write a narrative explaining what happened in this codebase during this period. Answer:
1. What was the main focus of development?
2. What changed architecturally (new files, deleted files, restructuring)?
3. Who drove what work?
4. Any red flags or patterns worth noting?
5. Where does this codebase seem to be heading?`;
}

export function buildFileNarrativePrompt(params: {
  filePath: string;
  repoName: string;
  diffLog: string;
}): string {
  return `## File: ${params.filePath}
## Repository: ${params.repoName}

### Full change history for this file (newest first):
${params.diffLog.slice(0, 8000)}

---

Write a narrative for this file's evolution:
1. What is this file's apparent purpose?
2. How has it changed over time — what problems was each wave of changes solving?
3. Any refactoring patterns, growing complexity, or simplification?
4. Anything a developer returning to this file should know immediately?`;
}

export function buildChangelogPrompt(params: {
  repoName: string;
  fromRef: string;
  toRef: string;
  commitSummary: string;
  diffSignals: string;
}): string {
  return `## Repository: ${params.repoName}
## Range: ${params.fromRef} → ${params.toRef}

### Commits
${params.commitSummary}

### Diff Stats
${params.diffSignals}

---

Generate a clean, user-facing changelog for this release. Format:
## What's New
## Bug Fixes  
## Breaking Changes (if any)
## Internal / Developer Changes

Write for humans who use the product, not for developers reading the code. Infer the user impact from the commit messages.`;
}
