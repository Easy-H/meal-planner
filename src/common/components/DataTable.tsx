import React from 'react';

export type Column<T> = {
    header: string;
    render: (item: T) => React.ReactNode;
    headerStyle?: React.CSSProperties;
    cellStyle?: React.CSSProperties;
    headerClassName?: string;
    cellClassName?: string;
}

type DataTableProps<T> = {
    data: T[];
    columns: Column<T>[];
    className?: string;
    emptyMessage?: string;
    rowKey: (item: T) => string | number;
}

export function DataTable<T>({ 
    data, 
    columns, 
    className = "cost-table", 
    emptyMessage = "데이터가 없습니다.", 
    rowKey 
}: DataTableProps<T>) {
    return (
        <table className={className}>
            <thead>
                <tr>
                    {columns.map((col, idx) => (
                        <th key={idx} style={col.headerStyle} className={col.headerClassName}>
                            {col.header}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {data.length > 0 ? (
                    data.map((item) => (
                        <tr key={rowKey(item)}>
                            {columns.map((col, idx) => (
                                <td key={idx} style={col.cellStyle} className={col.cellClassName}>
                                    {col.render(item)}
                                </td>
                            ))}
                        </tr>
                    ))
                ) : (
                    <tr>
                        <td colSpan={columns.length} style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                            {emptyMessage}
                        </td>
                    </tr>
                )}
            </tbody>
        </table>
    );
}