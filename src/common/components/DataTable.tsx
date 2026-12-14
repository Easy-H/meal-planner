import type { ReactNode } from 'react';

export type Column<T> = {
    header: string;
    render: (item: T) => ReactNode;
    numeric?: boolean;
    sticky?: boolean;
    mobileDetail?: boolean;
};

type DataTableProps<T> = {
    label: string;
    mobileDetailsLabel?: string;
    data: T[];
    columns: Column<T>[];
    rowKey: (item: T) => string | number;
};

export function DataTable<T>({ label, data, columns, rowKey, mobileDetailsLabel }: DataTableProps<T>) {
    return (
        <>
            <div className={`table-container${mobileDetailsLabel ? ' dictionary-table' : ''}`} role="region" aria-label={label} tabIndex={0}>
                <table className="cost-table">
                    <thead>
                        <tr>
                            {columns.map(({ header, numeric, sticky }) => (
                                <th key={header} scope="col" className={numeric ? 'numeric' : sticky ? 'sticky-col' : undefined}>
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(item => (
                            <tr key={rowKey(item)}>
                                {columns.map(({ header, render, numeric, sticky }) => (
                                    <td key={header} className={numeric ? 'numeric' : sticky ? 'sticky-col' : undefined}>
                                        {render(item)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {mobileDetailsLabel && (
                <ul className="dictionary-list" aria-label={label}>
                    {data.map(item => (
                        <li key={rowKey(item)}>
                            {columns.filter(column => !column.mobileDetail).map(column => (
                                <div key={column.header} className={column.sticky ? 'dictionary-name' : undefined}>
                                    {column.numeric && <span>{column.header} </span>}
                                    {column.render(item)}
                                </div>
                            ))}
                            <details>
                                <summary>{mobileDetailsLabel}</summary>
                                {columns.filter(column => column.mobileDetail).map(column => (
                                    <div key={column.header}>{column.numeric && <span>{column.header} </span>}{column.render(item)}</div>
                                ))}
                            </details>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
