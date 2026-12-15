const sizes = {
    timetable: [[6, 3], [10, 6], [15, 10]],
    shifts: [[21, 8], [84, 30], [336, 100]],
    tasks: [[20, 5], [100, 20], [500, 80]]
};

function seededRandom(seed) {
    return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
}

function shuffle(values, random) {
    for (let index = values.length - 1; index > 0; index--) {
        const other = Math.floor(random() * (index + 1));
        [values[index], values[other]] = [values[other], values[index]];
    }
    return values;
}

export function makeFixture(kind, scale, scenario, seed, order = 'baseline') {
    const [count, width] = sizes[kind][scale];
    const random = seededRandom(seed);
    const dense = scenario !== 'easy';
    const impossible = scenario === 'infeasible';
    const groupSize = kind === 'shifts' ? 3 : 4;
    const timeOptions = kind === 'tasks' ? (dense ? 3 : 2) : 1;
    const steps = Array.from({ length: count }, (_, index) => {
        const group = Math.floor(index / groupSize);
        const baseTime = group * timeOptions;
        const preferredResource = index % groupSize;
        const predecessors = kind === 'tasks' && group > 0
            ? Array.from({ length: dense ? groupSize : 1 }, (_, offset) => (group - 1) * groupSize + offset)
            : [];
        let pool = Array.from({ length: width * timeOptions }, (_, option) => {
            if (kind === 'timetable') {
                const time = option === 0 ? index : dense ? (index + option) % count : index + option * count;
                return { resource: 0, time, preferred: option === 0 };
            }
            const resource = option % width;
            const time = baseTime + Math.floor(option / width);
            return { resource, time, preferred: resource === preferredResource && time === baseTime };
        });
        if (dense && kind !== 'timetable') {
            const qualifiedCount = Math.min(width, kind === 'shifts' ? 3 : 5);
            pool = pool.filter(({ resource }) => resource < qualifiedCount);
        }
        if (impossible && index < 2) {
            pool = [{ resource: 0, time: 0, preferred: true }];
        } else {
            shuffle(pool, random);
            if (!dense || order === 'preferred') pool.sort((a, b) => Number(b.preferred) - Number(a.preferred));
        }
        return { pool, predecessors };
    });

    return {
        count, width, timeOptions,
        precedenceEdges: steps.reduce((total, step) => total + step.predecessors.length, 0),
        steps,
        candidates: step => ({ iterator: step.pool.values() }),
        evaluate(chosen, complete) {
            const last = chosen.length - 1;
            const candidate = chosen[last];
            const conflicts = chosen.some(({ resource, time }, index) =>
                index < last && resource === candidate.resource && time === candidate.time);
            const outOfOrder = steps[last].predecessors.some(index => chosen[index].time >= candidate.time);
            return {
                violations: conflicts || outOfOrder ? ['conflict'] : [],
                score: complete ? [chosen.reduce((sum, item) => sum + Number(!item.preferred), 0)] : []
            };
        }
    };
}

export const kinds = Object.keys(sizes);
export const scenarios = ['easy', 'dense', 'infeasible'];
