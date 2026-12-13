#!/usr/bin/env node
// Story 053: a change belongs to one app or to the platform. `apps/<name>/**` is the scope `<name>`, the
// shared backlog index belongs to no scope, every other path is the `platform`. The CLI reads the diff
// against a base and fails when it touches more than one scope (the PR label `scope:mixed` skips it in CI).
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/** The sorted scopes a list of changed paths touches. */
export function scopesOf(paths) {
  const scopes = new Set();
  for (const path of paths) {
    if (path === 'docs/backlog/README.md') continue;
    const match = /^apps\/([^/]+)\//.exec(path);
    scopes.add(match?.[1] ?? 'platform');
  }
  return [...scopes].sort();
}

/** `ok` when the change touches at most one scope. */
export function checkScope(paths) {
  const scopes = scopesOf(paths);
  return { ok: scopes.length <= 1, scopes };
}

function main(argv) {
  const base = argv.find((arg) => arg.startsWith('--base='))?.slice('--base='.length);
  if (base === undefined || base === '') {
    console.error('usage: node scripts/check-scope.mjs --base=<sha>');
    return 2;
  }
  const out = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { encoding: 'utf8' });
  const paths = out.split('\n').filter((line) => line !== '');
  const { ok, scopes } = checkScope(paths);
  console.log(`scopes: ${scopes.length === 0 ? '(none)' : scopes.join(', ')}`);
  if (!ok) {
    console.error(
      `This change touches more than one scope (${scopes.join(', ')}). Split it into a platform ` +
        'change and an app change, or ask hak to set the PR label scope:mixed.',
    );
    return 1;
  }
  return 0;
}

if (process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url) {
  process.exit(main(process.argv.slice(2)));
}
