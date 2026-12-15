import { useState } from 'react';
import Dialog from '../../../../common/components/Dialog';
import { exportExcel, type ExportFormat } from '../../adapters/excelExport';
import type { Plan } from '../../domain/types';

interface PlanExportModalProps {
    plan: Plan;
    startDate: string;
    endDate: string;
    onClose: () => void;
}

const formats = [
    { value: 'xlsx', label: 'Excel (.xlsx)' },
    { value: 'csv', label: 'CSV (.csv)' },
] as const;

export default function PlanExportModal({ plan, startDate, endDate, onClose }: PlanExportModalProps) {
    const [format, setFormat] = useState<ExportFormat>('xlsx');
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState('');

    async function handleExport() {
        if (exporting) return;
        setExporting(true);
        setError('');
        try {
            await exportExcel(plan, startDate, endDate, format);
            onClose();
        } catch {
            setError('파일을 내보낼 수 없습니다. 다시 시도해 주세요.');
            setExporting(false);
        }
    }

    return (
        <Dialog title="식단 내보내기" showCloseButton={!exporting} onClose={() => { if (!exporting) onClose(); }}>
            <form onSubmit={event => { event.preventDefault(); void handleExport(); }}>
                <fieldset className="radio-segments" disabled={exporting}>
                    <legend className="visually-hidden">파일 형식</legend>
                    {formats.map(({ value, label }) => (
                        <label key={value}>
                            <input className="visually-hidden" type="radio" name="plan-export-format"
                                value={value} checked={format === value} onChange={() => setFormat(value)} />
                            {label}
                        </label>
                    ))}
                </fieldset>
                {error && <p role="alert">{error}</p>}
                <div className="modal-actions">
                    <button type="submit" className="primary-btn" disabled={exporting} aria-busy={exporting}>
                        {exporting ? '내보내는 중…' : '내보내기'}
                    </button>
                </div>
            </form>
        </Dialog>
    );
}
