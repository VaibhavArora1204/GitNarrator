import { buildRepoNarrativePrompt, buildFileNarrativePrompt, buildChangelogPrompt, SYSTEM_PROMPT } from '../../src/claude/prompts';
import * as assert from 'assert';

suite('Prompts', () => {
  test('SYSTEM_PROMPT is non-empty', () => {
    assert.ok(SYSTEM_PROMPT.length > 100);
  });

  test('buildRepoNarrativePrompt includes repo name', () => {
    const result = buildRepoNarrativePrompt({
      repoName: 'my-app',
      timePeriod: '2 weeks',
      commitSummary: 'some commits',
      diffSignals: '10 files changed'
    });
    assert.ok(result.includes('my-app'));
    assert.ok(result.includes('2 weeks'));
  });

  test('buildFileNarrativePrompt truncates long diffs', () => {
    const longDiff = 'x'.repeat(10000);
    const result = buildFileNarrativePrompt({
      filePath: 'src/index.ts',
      repoName: 'my-app',
      diffLog: longDiff
    });
    assert.ok(result.length < longDiff.length);
  });

  test('buildChangelogPrompt includes range', () => {
    const result = buildChangelogPrompt({
      repoName: 'my-app',
      fromRef: 'v1.0',
      toRef: 'v2.0',
      commitSummary: 'commits',
      diffSignals: 'stats'
    });
    assert.ok(result.includes('v1.0'));
    assert.ok(result.includes('v2.0'));
  });
});
