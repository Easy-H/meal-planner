import { spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { searchAssignments } from '../src/common/search/searchAssignments.ts';
import { kinds, makeFixture, scenarios } from './search-benchmark-fixtures.mjs';

const runs = 12;
const seed = 20261215;
const maxAttempts = 25_000;

function percentile(values, fraction) {
    const sorted = values.toSorted((a, b) => a - b);
    return sorted[Math.ceil(sorted.length * fraction) - 1] ?? null;
}

function measure(kind, scale, scenario, order) {
    const observations = [];
    const { count, width, timeOptions, precedenceEdges } = makeFixture(kind, scale, scenario, seed, order);
    for (let index = -1; index < runs; index++) {
        const fixture = makeFixture(kind, scale, scenario, seed + Math.max(index, 0), order);
        let first;
        const start = performance.now();
        const result = searchAssignments({
            ...fixture, maxAttempts, maxFailureReasons: 1,
            isOptimal: ([score]) => score === 0,
            evaluate(chosen, complete) {
                const evaluation = fixture.evaluate(chosen, complete);
                if (first === undefined && complete && !evaluation.violations.length) {
                    first = performance.now() - start;
                }
                return evaluation;
            }
        });
        const elapsed = performance.now() - start;
        if (index >= 0) {
            observations.push({ elapsed, first, score: result.best?.score[0], attempts: result.attempts, reason: result.reason });
        }
    }
    const found = observations.filter(entry => entry.first !== undefined);
    return {
        kind, scale, scenario, order, count, width, timeOptions, precedenceEdges,
        firstMs: percentile(found.map(entry => entry.first), 0.5),
        medianMs: percentile(observations.map(entry => entry.elapsed), 0.5),
        p95Ms: percentile(observations.map(entry => entry.elapsed), 0.95),
        medianAttempts: percentile(observations.map(entry => entry.attempts), 0.5),
        found: found.length,
        bestScores: found.map(entry => entry.score),
        limited: observations.filter(entry => entry.reason === 'limit').length,
        peakRssKiB: process.resourceUsage().maxRSS
    };
}

if (process.argv[2] === '--case') {
    const [, , , kind, scale, scenario, order] = process.argv;
    console.log(JSON.stringify(measure(kind, Number(scale), scenario, order)));
} else {
    const order = process.argv.includes('--preferred') ? 'preferred' : 'baseline';
    console.log(JSON.stringify({ order, node: process.version, platform: process.platform, arch: process.arch, runs, seed, maxAttempts }));
    for (const kind of kinds) {
        for (const scale of [0, 1, 2]) {
            for (const scenario of scenarios) {
                const result = spawnSync(process.execPath, [process.argv[1], '--case', kind, String(scale), scenario, order],
                    { encoding: 'utf8' });
                if (result.status !== 0) throw new Error(result.stderr || String(result.error));
                process.stdout.write(result.stdout);
            }
        }
    }
}
