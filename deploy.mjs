/** Publishes dist/ to GitHub Pages: one commit on the gh-pages branch, the working files stay untouched. */
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = import.meta.dirname;
const INDEX = join(ROOT, '.git', 'index-pages');
const git = (...args) => execFileSync('git', args, {
  cwd: ROOT, encoding: 'utf8', env: { ...process.env, GIT_INDEX_FILE: INDEX },
}).trim();

// Tells GitHub to serve the files as they are. Added after the build, so the offline list skips it.
writeFileSync(join(ROOT, 'dist', '.nojekyll'), '');
rmSync(INDEX, { force: true });
try {
  git('--work-tree=dist', 'add', '--all', '--force', '.');
  const tree = git('write-tree');
  const parent = git('ls-remote', 'origin', 'refs/heads/gh-pages').split(/\s/)[0];
  if (parent) git('fetch', '--quiet', 'origin', 'gh-pages');
  const source = git('rev-parse', '--short', 'HEAD');
  const commit = git('commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', `Publish ${source}`);
  git('push', '--quiet', 'origin', `${commit}:refs/heads/gh-pages`);
  console.log(`Published ${source}`);
} finally {
  rmSync(INDEX, { force: true });
}
