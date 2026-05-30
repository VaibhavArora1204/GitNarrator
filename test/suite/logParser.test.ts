import { parseLogOutput, summarizeForPrompt } from '../../src/git/logParser';
import * as assert from 'assert';

suite('LogParser', () => {
  test('parses standard log output', () => {
    const raw = 'abc123|Alice|2024-01-15 10:00:00 +0000|feat: add login\ndef456|Bob|2024-01-14 09:00:00 +0000|fix: typo in readme';
    const result = parseLogOutput(raw);
    assert.strictEqual(result.totalCount, 2);
    assert.deepStrictEqual(result.authors, ['Alice', 'Bob']);
    assert.strictEqual(result.commits[0].subject, 'feat: add login');
  });

  test('handles empty input', () => {
    const result = parseLogOutput('');
    assert.strictEqual(result.totalCount, 0);
    assert.strictEqual(result.dateRange, null);
  });

  test('summarizeForPrompt includes all commits', () => {
    const raw = 'abc123|Alice|2024-01-15 10:00:00 +0000|feat: add login';
    const log = parseLogOutput(raw);
    const summary = summarizeForPrompt(log);
    assert.ok(summary.includes('Alice'));
    assert.ok(summary.includes('feat: add login'));
  });
});
