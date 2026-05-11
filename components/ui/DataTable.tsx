import Link from 'next/link'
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
  rowHref?: (row: Record<string, any>) => string | null
}

export function DataTable({
  columns,
  rows,
  emptyMessage = 'NO DATA',
  rowHref
}: DataTableProps) {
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
            {rowHref && <th className="w-12" />}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            const href = rowHref ? rowHref(row) : null
            return (
              <tr
                key={idx}
                className={`border-b border-watcher-border last:border-b-0 transition-colors ${
                  href
                    ? 'hover:bg-watcher-raised cursor-pointer group'
                    : 'hover:bg-watcher-raised'
                }`}
              >
                {columns.map(col => (
                  <td key={col.key} className="px-4 py-3 text-white">
                    {href ? (
                      <Link href={href} className="block">
                        {col.render
                          ? col.render(row[col.key], row)
                          : String(row[col.key] ?? '')}
                      </Link>
                    ) : col.render ? (
                      col.render(row[col.key], row)
                    ) : (
                      String(row[col.key] ?? '')
                    )}
                  </td>
                ))}
                {href && (
                  <td className="px-4 py-3 text-watcher-muted group-hover:text-white">
                    <Link href={href} className="block text-right">
                      &rarr;
                    </Link>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
