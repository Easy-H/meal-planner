interface Props {
    empty: boolean;
    itemName: string;
    onAdd?: () => void;
    onReset: () => void;
}

export default function ListEmptyState({ empty, itemName, onAdd, onReset }: Props) {
    const action = empty ? onAdd : onReset;

    return (
        <div className="list-empty">
            <p role="status">{empty ? `등록된 ${itemName} 항목이 없습니다.` : '검색 조건에 맞는 항목이 없습니다.'}</p>
            {action && (
                <button type="button" className="secondary-btn" onClick={action}>
                    {empty ? `${itemName} 추가` : '검색 초기화'}
                </button>
            )}
        </div>
    );
}
