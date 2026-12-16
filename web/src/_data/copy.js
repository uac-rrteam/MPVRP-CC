import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = name => readFileSync(resolve('src/_includes/copy', `${name}.md`), 'utf8');

export default {
  intro: read('intro'),
  leaderboard: read('leaderboard'),
  team: read('team'),
};
