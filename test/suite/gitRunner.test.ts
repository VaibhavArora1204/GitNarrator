import { analyzeDiffStat } from '../../src/git/diffAnalyzer';
import * as assert from 'assert';

suite('DiffAnalyzer', () => {
  test('parses standard diff stat output', () => {
    const stat = ` src/index.ts | 25 +++--
 src/utils.ts | 10 ++
 2 files changed, 30 insertions(+), 5 deletions(-)`;
    const result = analyzeDiffStat(stat);
    assert.strictEqual(result.filesChanged, 2);
    assert.strictEqual(result.insertions, 30);
    assert.strictEqual(result.deletions, 5);
    assert.ok(result.topFiles.length > 0);
  });

  test('handles empty stat', () => {
    const result = analyzeDiffStat('');
    assert.strictEqual(result.filesChanged, 0);
  });
});
