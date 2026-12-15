import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchAssignments } from '../src/common/search/searchAssignments.ts';

const run = (options) => searchAssignments({
    steps: [0],
    candidates: () => ({ iterator: [3, 1, 0].values() }),
    evaluate: ([value]) => ({ violations: [], score: [value], metadata: String(value) }),
    maxAttempts: 3,
    maxFailureReasons: 2,
    isOptimal: ([value]) => value === 0,
    ...options
});

test('prefers an optimal result on the final attempt and otherwise returns the best at the limit', () => {
    const optimal = run();
    assert.equal(optimal.reason, 'optimal');
    assert.equal(optimal.attempts, 3);
    assert.deepEqual(optimal.best, { assignments: [0], score: [0], metadata: '0' });
    const limited = run({ maxAttempts: 2 });
    assert.equal(limited.reason, 'limit');
    assert.deepEqual(limited.best, { assignments: [1], score: [1], metadata: '1' });
});

test('distinguishes exhaustion, a limit without a result, and a fatal input error', () => {
    const evaluate = () => ({ violations: ['a', 'a', 'b', 'c'], score: [] });
    const exhausted = run({ evaluate, maxAttempts: 4 });
    assert.equal(exhausted.reason, 'exhausted');
    assert.equal(exhausted.best, undefined);
    assert.deepEqual(exhausted.failures, ['a', 'b']);
    assert.equal(run({ evaluate }).reason, 'limit');
    const invalid = run({ candidates: () => ({ error: 'missing source' }) });
    assert.equal(invalid.reason, 'inputError');
    assert.equal(invalid.error, 'missing source');
    assert.equal(invalid.attempts, 0);
});

test('evaluates the empty assignment without consuming an attempt', () => {
    const result = run({ steps: [], maxAttempts: 0, evaluate(chosen, complete) {
        assert.deepEqual(chosen, []);
        assert.equal(complete, true);
        return { violations: [], score: [0] };
    } });
    assert.equal(result.reason, 'optimal');
    assert.equal(result.attempts, 0);
    assert.deepEqual(result.best.assignments, []);
});

test('backtracks to a different section when a later course has no compatible section', () => {
    const result = run({
        steps: [[9, 10], [9]],
        candidates: (sections, chosen) => ({ iterator: sections.filter(hour => !chosen.includes(hour)).values() }),
        evaluate: () => ({ violations: [], score: [0] })
    });
    assert.equal(result.reason, 'optimal');
    assert.equal(result.attempts, 3);
    assert.deepEqual(result.best.assignments, [10, 9]);
});

test('balances skill while meeting team size and required roles', () => {
    const people = [
        { lead: true, skill: 5 }, { lead: true, skill: 3 },
        { lead: false, skill: 1 }, { lead: false, skill: 3 }
    ];
    const result = run({
        steps: people,
        candidates: () => ({ iterator: [0, 1].values() }),
        maxAttempts: 100,
        evaluate(chosen, complete) {
            const teams = [0, 1].map(team => people.filter((_, index) => chosen[index] === team));
            const invalid = teams.some(team => team.length > 2 ||
                (team.length === 2 && !team.some(person => person.lead)));
            const skills = teams.map(team => team.reduce((sum, person) => sum + person.skill, 0));
            return { violations: invalid ? ['team requirements'] : [],
                score: complete ? [Math.abs(skills[0] - skills[1])] : [] };
        }
    });
    assert.equal(result.reason, 'optimal');
    assert.deepEqual(result.best.assignments, [0, 1, 0, 1]);
});

test('matches full enumeration on seeded small scheduling inputs', async () => {
    const { kinds, scenarios, makeFixture } = await import('../scripts/search-benchmark-fixtures.mjs');
    for (const kind of kinds) {
        for (const scenario of scenarios) {
            const fixture = makeFixture(kind, 0, scenario, 20261215);
            const steps = fixture.steps.slice(0, 5);
            let expected = Infinity;
            function enumerate(chosen) {
                if (chosen.length < steps.length) {
                    for (const candidate of steps[chosen.length].pool) enumerate([...chosen, candidate]);
                    return;
                }
                const valid = chosen.every((candidate, index) => {
                    const predecessors = steps[index].predecessors;
                    return predecessors.every(other => chosen[other].time < candidate.time) &&
                        chosen.slice(0, index).every(other =>
                            other.time !== candidate.time || other.resource !== candidate.resource);
                });
                if (valid) expected = Math.min(expected, chosen.filter(candidate => !candidate.preferred).length);
            }
            enumerate([]);
            const result = run({ ...fixture, steps, maxAttempts: 1_000_000 });
            assert.equal(result.best?.score[0] ?? Infinity, expected, kind + ' ' + scenario);
        }
    }
});
