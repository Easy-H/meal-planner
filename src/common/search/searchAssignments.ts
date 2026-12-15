type Score = readonly number[];

export function compareScores(left: Score, right: Score) {
    for (const [index, value] of left.entries()) {
        if (value !== right[index]) return value - right[index];
    }
    return 0;
}

type CandidateSource<Assignment> = { iterator: Iterator<Assignment> } | { error: string };
type Evaluation<Metadata> = { violations: readonly string[]; score: Score; metadata?: Metadata };
type Best<Assignment, Metadata> = { assignments: Assignment[]; score: Score; metadata?: Metadata };

type Options<Step, Assignment, Metadata> = {
    steps: readonly Step[];
    candidates: (step: Step, chosen: readonly Assignment[]) => CandidateSource<Assignment>;
    evaluate: (chosen: readonly Assignment[], complete: boolean) => Evaluation<Metadata>;
    maxAttempts: number;
    maxFailureReasons: number;
    isOptimal: (score: Score) => boolean;
};

type SearchResult<Assignment, Metadata> = {
    attempts: number;
    best?: Best<Assignment, Metadata>;
    failures: string[];
} & ({ reason: 'optimal' | 'exhausted' | 'limit' } | { reason: 'inputError'; error: string });

export function searchAssignments<Step, Assignment, Metadata>(
    options: Options<Step, Assignment, Metadata>
): SearchResult<Assignment, Metadata> {
    const { steps, candidates, evaluate, maxAttempts, maxFailureReasons, isOptimal } = options;
    const chosen: Assignment[] = [];
    const iterators: Iterator<Assignment>[] = [];
    const failures = new Set<string>();
    let best: Best<Assignment, Metadata> | undefined;
    let attempts = 0;

    const record = ({ violations, score, metadata }: Evaluation<Metadata>, complete: boolean) => {
        for (const reason of violations) {
            if (failures.size >= maxFailureReasons) break;
            failures.add(reason);
        }
        if (violations.length || !complete) return false;
        if (!best || compareScores(score, best.score) < 0) {
            best = { assignments: [...chosen], score: [...score], metadata };
        }
        return isOptimal(score);
    };
    const finish = (reason: 'optimal' | 'exhausted' | 'limit') =>
        ({ reason, attempts, best, failures: [...failures] });

    // The empty assignment requires evaluation but consumes no candidate attempts.
    if (!steps.length) return finish(record(evaluate(chosen, true), true) ? 'optimal' : 'exhausted');

    while (attempts < maxAttempts) {
        const depth = chosen.length;
        if (!iterators[depth]) {
            const source = candidates(steps[depth], chosen);
            if ('error' in source) {
                return { reason: 'inputError', error: source.error, attempts, best, failures: [...failures] };
            }
            iterators[depth] = source.iterator;
        }

        const next = iterators[depth].next();
        if (next.done) {
            iterators.pop();
            if (depth === 0) return finish('exhausted');
            chosen.pop();
            continue;
        }

        attempts++;
        chosen.push(next.value);
        const complete = chosen.length === steps.length;
        const evaluation = evaluate(chosen, complete);
        if (record(evaluation, complete)) return finish('optimal');
        if (complete || evaluation.violations.length) chosen.pop();
    }
    return finish('limit');
}
