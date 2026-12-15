import Dialog from '../../../common/components/Dialog';

interface Props {
    error: string;
    onSave: () => void;
    onDiscard: () => void;
    onStay: () => void;
}

export default function InventoryLeaveDialog({ error, onSave, onDiscard, onStay }: Props) {
    return (
        <Dialog title="저장하지 않은 식재료 변경사항" showCloseButton={false} onClose={onStay}>
            <p>다른 화면으로 이동하기 전에 변경사항을 저장할 수 있습니다.</p>
            {error && <p role="alert">{error}</p>}
            <div className="modal-actions">
                <button type="button" className="secondary-btn" onClick={onStay}>계속 편집</button>
                <button type="button" className="danger-btn" onClick={onDiscard}>변경 버리고 이동</button>
                <button type="button" className="primary-btn" onClick={onSave}>저장 후 이동</button>
            </div>
        </Dialog>
    );
}
