export interface DiffSignals {
  filesChanged: number;
  insertions: number;
  deletions: number;
  topFiles: string[];      // most-changed files
  newFiles: string[];
  deletedFiles: string[];
  rawStat: string;
}

export function analyzeDiffStat(statOutput: string): DiffSignals {
  const lines = statOutput.split('\n').filter(Boolean);
  const summary = lines[lines.length - 1] ?? '';

  const filesMatch = summary.match(/(\d+) files? changed/);
  const insertMatch = summary.match(/(\d+) insertions?/);
  const deletMatch = summary.match(/(\d+) deletions?/);

  const fileLines = lines.slice(0, -1);
  const newFiles = fileLines.filter(l => l.includes('| 0') || l.match(/\|\s+\d+\s+\+/)).map(l => l.split('|')[0].trim()).slice(0, 10);
  const deletedFiles = fileLines.filter(l => l.match(/\|\s+\d+\s+-/)).map(l => l.split('|')[0].trim()).slice(0, 10);

  // Top changed files = most +/- activity
  const topFiles = fileLines
    .map(l => ({ file: l.split('|')[0].trim(), count: parseInt(l.match(/(\d+)/)?.[1] ?? '0') }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map(f => f.file);

  return {
    filesChanged: parseInt(filesMatch?.[1] ?? '0'),
    insertions: parseInt(insertMatch?.[1] ?? '0'),
    deletions: parseInt(deletMatch?.[1] ?? '0'),
    topFiles,
    newFiles,
    deletedFiles,
    rawStat: statOutput.slice(0, 2000) // cap at 2k chars
  };
}
