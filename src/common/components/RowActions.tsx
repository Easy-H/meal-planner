import { Edit2, Trash2 } from 'lucide-react';
import IconButton from './IconButton';

interface Props {
    name: string;
    onEdit: () => void;
    onDelete: () => void;
}

export default function RowActions({ name, onEdit, onDelete }: Props) {
    return (
        <div className="row-actions">
            <IconButton label={`${name} 수정`} onClick={onEdit}>
                <Edit2 aria-hidden="true" />
            </IconButton>
            <IconButton label={`${name} 삭제`} onClick={onDelete}>
                <Trash2 aria-hidden="true" />
            </IconButton>
        </div>
    );
}
