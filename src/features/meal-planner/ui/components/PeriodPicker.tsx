import { useState } from 'react';
import DatePicker from 'react-datepicker';
import { dateKey, localDate } from '../../domain/dates';
import 'react-datepicker/dist/react-datepicker.css';

interface Props {
    id: string;
    label: string;
    startDate: string;
    endDate: string | null;
    onCommit: (start: string, end: string) => void;
}

export default function PeriodPicker({ id, label, startDate, endDate, onCommit }: Props) {
    const [draftStart, setDraftStart] = useState<Date | null>(null);
    return (
        <div className="form-group period-picker">
            <label className="visually-hidden" htmlFor={id}>{label}</label>
            <DatePicker id={id} selectsRange startDate={draftStart ?? (endDate ? localDate(startDate) : null)}
                endDate={draftStart || !endDate ? null : localDate(endDate)}
                ariaDescribedBy={draftStart ? id + '-hint' : undefined}
                onCalendarClose={() => setDraftStart(null)}
                onChange={([start, end]) => {
                    if (start && end && start <= end) {
                        onCommit(dateKey(start), dateKey(end));
                        setDraftStart(null);
                    } else {
                        setDraftStart(start);
                    }
                }}
                placeholderText="시작일과 종료일 선택" dateFormat="yyyy-MM-dd" className="range-picker" />
            {draftStart && <p id={id + '-hint'} role="status">종료일을 선택하세요. 달력을 닫으면 선택을 취소합니다.</p>}
        </div>
    );
}
