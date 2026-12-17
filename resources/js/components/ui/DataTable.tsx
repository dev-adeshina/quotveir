import type { ReactNode } from 'react';

export interface TableColumn<T> {
    key: string;
    label: string;
    render: (row: T) => ReactNode;
    className?: string;
}

export function DataTable<T extends { id: string }>({
    columns,
    rows,
    emptyMessage = 'Nothing here yet.',
}: {
    columns: TableColumn<T>[];
    rows: T[];
    emptyMessage?: string;
}) {
    if (rows.length === 0) {
        return (
            <div className="rounded-md border border-dashed border-border-strong bg-surface-hover px-5 py-10 text-center text-sm text-text-muted">
                {emptyMessage}
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-md border border-border-default bg-surface">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead className="bg-surface-subtle">
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                scope="col"
                                className="border-b border-border-default px-4 py-3 text-xs font-semibold tracking-wide text-text-secondary uppercase"
                            >
                                {column.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr
                            key={row.id}
                            className="border-b border-border-default last:border-0 hover:bg-surface-hover"
                        >
                            {columns.map((column) => (
                                <td
                                    key={column.key}
                                    className="px-4 py-3 align-middle text-text-secondary"
                                >
                                    {column.render(row)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
