export interface CommitEntry {
  hash: string;
  author: string;
  date: string;
  subject: string;
}

export interface ParsedLog {
  commits: CommitEntry[];
  totalCount: number;
  authors: string[];
  dateRange: { earliest: string; latest: string } | null;
}

export function parseLogOutput(raw: string): ParsedLog {
  if (!raw) { return { commits: [], totalCount: 0, authors: [], dateRange: null }; }

  const lines = raw.split('\n').filter(Boolean);
  const commits: CommitEntry[] = lines.map(line => {
    const [hash, author, date, ...subjectParts] = line.split('|');
    return { hash: hash?.trim(), author: author?.trim(), date: date?.trim(), subject: subjectParts.join('|').trim() };
  }).filter(c => c.hash && c.subject);

  const authors = [...new Set(commits.map(c => c.author))];
  const dates = commits.map(c => c.date).filter(Boolean).sort();

  return {
    commits,
    totalCount: commits.length,
    authors,
    dateRange: dates.length ? { earliest: dates[0], latest: dates[dates.length - 1] } : null
  };
}

export function summarizeForPrompt(log: ParsedLog): string {
  const lines = [
    `Total commits analyzed: ${log.totalCount}`,
    `Authors: ${log.authors.join(', ')}`,
    log.dateRange ? `Date range: ${log.dateRange.earliest} → ${log.dateRange.latest}` : '',
    '',
    '--- COMMIT HISTORY ---',
    ...log.commits.map(c => `[${c.date.slice(0, 10)}] ${c.author}: ${c.subject}`)
  ];
  return lines.join('\n');
}
