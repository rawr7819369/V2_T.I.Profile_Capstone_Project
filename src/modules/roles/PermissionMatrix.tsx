import { useMemo, type ReactNode } from 'react'
import { type ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import PermissionBadge from '../../components/roles/PermissionBadge'
import type { PermissionDefinition, RoleRecord } from '../../pages/super-admin/RolesPermissions'

interface PermissionMatrixProps {
  roles: RoleRecord[]
  permissionDefinitions: PermissionDefinition[]
  rolePermissions: Record<string, Record<string, boolean>>
}

export default function PermissionMatrix({ roles, permissionDefinitions, rolePermissions }: PermissionMatrixProps) {
  const columns = useMemo<ColumnDef<PermissionDefinition>[]>(() => {
    const roleColumns: ColumnDef<PermissionDefinition>[] = roles.map((role) => ({
      id: role.id,
      header: role.name,
      cell: ({ row }) => <PermissionBadge enabled={rolePermissions[role.id]?.[row.original.key] ?? false} />, 
    }))

    return [
      {
        id: 'permission',
        header: 'Permission',
        cell: ({ row }) => (
          <div className="min-w-[190px]">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{row.original.label}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{row.original.description}</div>
          </div>
        ),
      },
      ...roleColumns,
    ]
  }, [roles, rolePermissions])

  const table = useReactTable({
    data: permissionDefinitions,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Permission Matrix</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">A mock-ready matrix for fixed institutional roles.</p>
        </div>
        <div className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">UI only</div>
      </div>

      <div className="mt-4 hidden overflow-hidden rounded-[24px] border border-slate-200/80 lg:block dark:border-slate-800">
        <table className="min-w-full divide-y divide-slate-200 text-left dark:divide-slate-800">
          <thead className="bg-slate-50/80 dark:bg-slate-800/70">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.26em] text-slate-500 dark:text-slate-400">
                    {header.isPlaceholder ? null : header.column.columnDef.header?.toString()}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="bg-white/60 transition hover:bg-slate-50/70 dark:bg-slate-900/50 dark:hover:bg-slate-800/60">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3">
                    {renderCell(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 grid gap-3 lg:hidden">
        {permissionDefinitions.map((permission) => (
          <div key={permission.key} className="rounded-[20px] border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{permission.label}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{permission.description}</div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {roles.map((role) => (
                <div key={role.id} className="rounded-2xl border border-slate-200 bg-white/80 p-2 text-center text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-900/70 dark:text-slate-200">
                  <div className="mb-1 text-[10px] uppercase tracking-[0.24em] text-slate-400">{role.name.split(' ')[0]}</div>
                  <PermissionBadge enabled={rolePermissions[role.id]?.[permission.key] ?? false} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function renderCell(cell: ColumnDef<PermissionDefinition>['cell'], context: unknown): ReactNode {
  if (typeof cell === 'function') {
    return cell(context as never)
  }
  return cell ?? null
}

