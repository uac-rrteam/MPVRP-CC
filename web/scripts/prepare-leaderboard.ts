import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { rankTeams, type PublicLeaderboard } from '../src/leaderboard';

const source = JSON.parse(await readFile(resolve('../leaderboard/runs.json'), 'utf8')) as PublicLeaderboard;
const ranked = rankTeams(source.runs);
const rows = (teams: typeof ranked.complete) => teams.map(team => ({
  ...team,
  gap: team.best.meanGap === null ? '—' : `${team.best.meanGap.toFixed(3)}%`,
  acceptedDate: team.best.acceptedAt.slice(0, 10),
}));
await writeFile(resolve('src/_data/leaderboard.json'), JSON.stringify({
  scoringVersion: source.scoringVersion,
  complete: rows(ranked.complete),
  partial: rows(ranked.partial),
}, null, 2) + '\n');
