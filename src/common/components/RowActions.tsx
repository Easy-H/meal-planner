import { Edit2, Trash2 } from 'lucide-react';

interface Props {
    name: string;
    onEdit: () => void;
    onDelete: () => void;
}

export default function RowActions({ name, onEdit, onDelete }: Props) {
    return (
        <div className="row-actions">
            <button type="button" className="text-btn" aria-label={`${name} 수정`} onClick={onEdit}>
                <Edit2 aria-hidden="true" />
            </button>
            <button type="button" className="danger-btn" aria-label={`${name} 삭제`} onClick={onDelete}>
                <Trash2 aria-hidden="true" />
            </button>
        </div>
    );
}
