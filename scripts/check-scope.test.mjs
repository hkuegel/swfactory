import { describe, expect, it } from 'vitest';
import { checkScope, scopesOf } from './check-scope.mjs';

// Story 053 AC2: hand-written path lists and hand expectations.
describe('story 053 AC2: one scope per change', () => {
  it('AC2: one app plus the backlog index is one scope', () => {
    const paths = ['apps/minesweeper/src/a.ts', 'docs/backlog/README.md'];
    expect(checkScope(paths)).toEqual({ ok: true, scopes: ['minesweeper'] });
  });

  it('AC2: an app plus the root CHANGELOG.md fails and names both scopes', () => {
    const paths = ['apps/minesweeper/src/a.ts', 'CHANGELOG.md'];
    expect(checkScope(paths)).toEqual({ ok: false, scopes: ['minesweeper', 'platform'] });
  });

  it('AC2: two apps fail', () => {
    const paths = ['apps/minesweeper/src/a.ts', 'apps/poker/src/b.ts'];
    expect(checkScope(paths)).toEqual({ ok: false, scopes: ['minesweeper', 'poker'] });
  });

  it('AC2: platform only is fine', () => {
    const paths = ['scripts/x.mjs', 'packages/platform/src/y.ts', 'CHANGELOG.md'];
    expect(checkScope(paths)).toEqual({ ok: true, scopes: ['platform'] });
  });

  it('AC2: an empty diff is fine', () => {
    expect(checkScope([])).toEqual({ ok: true, scopes: [] });
    expect(scopesOf(['docs/backlog/README.md'])).toEqual([]);
  });
});
