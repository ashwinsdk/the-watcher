import { ReactNode } from 'react'

interface Column {
  key: string
  label: string
  render?: (value: any, row: Record<string, any>) => ReactNode
}

interface DataTableProps {
  columns: Column[]
  rows: Record<string, any>[]
  emptyMessage?: string
}

export function DataTable({ columns, rows, emptyMessage = 'NO DATA' }: DataTableProps) {
  if (rows.length === 0) {
    return (
      <div className="border-2 border-watcher-border p-8 text-center font-mono text-sm uppercase tracking-[0.1em] text-watcher-muted">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="border-2 border-watcher-border overflow-x-auto">
      <table className="w-full text-sm font-mono">
        <thead>
          <tr className="border-b-2 border-watcher-border">
            {columns.map(col => (
              <th
                key={col.key}
                className="text-left px-4 py-3 text-xs font-bold uppercase tracking-[0.1em] text-watcher-muted"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={idx}
              className="border-b border-watcher-border last:border-b-0 hover:bg-watcher-raised transition-colors"
            >
              {columns.map(col => (
                <td key={col.key} className="px-4 py-3 text-white">
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
