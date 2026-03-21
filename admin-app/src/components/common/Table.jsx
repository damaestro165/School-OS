import {
  Table as ShadcnTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';

export default function Table({
  columns,
  data,
  onRowClick,
  loading = false,
  emptyMessage = 'No data available',
}) {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <ShadcnTable>
        <TableHeader className="bg-slate-50">
          <TableRow>
            {columns.map((col, i) => (
              <TableHead key={i} className="text-xs font-semibold uppercase text-muted-foreground whitespace-nowrap py-3">
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center py-12">
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              </TableCell>
            </TableRow>
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center py-12 text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            data.map((row, ri) => (
              <TableRow
                key={ri}
                onClick={() => onRowClick && onRowClick(row)}
                className={`${onRowClick ? 'cursor-pointer hover:bg-slate-50' : ''}`}
              >
                {columns.map((col, ci) => (
                  <TableCell key={ci} className="py-3 align-middle text-sm text-slate-600">
                    {col.cell ? col.cell(row) : row[col.accessor]}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </ShadcnTable>
    </div>
  );
}
