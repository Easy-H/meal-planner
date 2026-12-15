import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export function ConditionList({ scrollable, children }: { scrollable: boolean; children: ReactNode }) {
    const viewport = useRef<HTMLDivElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const [edges, setEdges] = useState({ above: false, below: false });

    useLayoutEffect(() => {
        if (!scrollable || !viewport.current || !list.current) return;
        const element = viewport.current;

        function updateEdges() {
            const remaining = element.scrollHeight - element.clientHeight - element.scrollTop;
            setEdges({ above: element.scrollTop > 1, below: remaining > 1 });
        }

        const observer = new ResizeObserver(updateEdges);
        observer.observe(element);
        observer.observe(list.current);
        element.addEventListener('scroll', updateEdges, { passive: true });
        updateEdges();

        return () => {
            observer.disconnect();
            element.removeEventListener('scroll', updateEdges);
        };
    }, [scrollable]);

    return (
        <div className="planner-condition-scroll"
            data-scrollable={scrollable || undefined}
            data-above={scrollable && edges.above || undefined}
            data-below={scrollable && edges.below || undefined}>
            <div className="planner-condition-viewport" ref={viewport} tabIndex={scrollable ? 0 : undefined}
                role={scrollable ? 'region' : undefined} aria-label={scrollable ? '조건 목록' : undefined}>
                <ul className="planner-condition-list" role="list" ref={list}>{children}</ul>
            </div>
        </div>
    );
}
