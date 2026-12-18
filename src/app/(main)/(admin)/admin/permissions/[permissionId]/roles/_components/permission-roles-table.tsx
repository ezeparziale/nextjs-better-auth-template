"use client"

import { useCallback, useMemo, useState } from "react"
import { KeyIcon, MinusIcon } from "lucide-react"
import { authClient } from "@/lib/auth/auth-client"
import { Role } from "@/lib/auth/rbac-plugin"
import { Button } from "@/components/ui/button"
import {
  TableDefault,
  useServerDataTable,
  type TableDefaultInitialParams,
  type TableFetchFn,
} from "@/components/table-default"
import { getColumns } from "./columns"
import RemoveRolesDialog from "./remove-roles-dialog"

type ListPermissionRolesQuery = Omit<
  NonNullable<Parameters<typeof authClient.rbac.getPermissionRoles>[0]>["query"],
  "permissionId"
>

const DEFAULT_COLUMN_VISIBILITY = {
  name: true,
  key: true,
  isActive: true,
  createdAt: false,
  updatedAt: false,
  createdBy: false,
  updatedBy: false,
}

const SORTABLE_COLUMNS = [
  "name",
  "key",
  "isActive",
  "createdAt",
  "updatedAt",
  "createdBy",
  "updatedBy",
]

export default function PermissionRolesTable({
  initialParams,
  permissionId,
  isSystem = false,
}: {
  initialParams: TableDefaultInitialParams
  permissionId: string
  isSystem?: boolean
}) {
  const [isRemoveRolesOpen, setIsRemoveRolesOpen] = useState(false)

  const columns = useMemo(
    () => getColumns(permissionId, isSystem),
    [permissionId, isSystem],
  )

  const fetchData = useCallback<TableFetchFn<Role>>(
    async ({ pageIndex, pageSize, sorting, search }) => {
      const queryParams: ListPermissionRolesQuery = {
        limit: pageSize,
        offset: pageIndex * pageSize,
      }

      if (search) {
        queryParams.search = search
      }

      if (sorting.length > 0) {
        queryParams.sortBy = sorting[0].id as ListPermissionRolesQuery["sortBy"]
        queryParams.sortDirection = sorting[0].desc ? "desc" : "asc"
      }

      const { data, error } = await authClient.rbac.getPermissionRoles({
        query: {
          ...queryParams,
          permissionId,
        },
      })

      if (error) {
        throw error
      }

      return {
        rows: data.data.roles || [],
        total: data.total || 0,
      }
    },
    [permissionId],
  )

  const {
    table,
    loading,
    error,
    retry,
    searchInput,
    handleClearSearch,
    handleSearchChange,
  } = useServerDataTable<Role>({
    columns,
    fetchData,
    getRowId: (row) => row.id,
    initialParams,
    defaultColumnVisibility: DEFAULT_COLUMN_VISIBILITY,
    sortableColumns: SORTABLE_COLUMNS,
    enableSelection: !isSystem,
    getRowCanSelect: (role) => !role.isSystem,
    defaultSorting: [],
  })

  const selectedRoleIds = table.getSelectedRowModel().rows.map((row) => row.original.id)

  return (
    <>
      <TableDefault<Role>
        table={table}
        loading={loading}
        error={error}
        onRetry={retry}
        searchInput={searchInput}
        onSearchChange={handleSearchChange}
        onClearSearch={handleClearSearch}
        searchPlaceholder="Search name or key…"
        enableSelection={!isSystem}
        selectedActions={
          !isSystem ? (
            <Button
              size="sm"
              type="button"
              variant="destructive"
              disabled={selectedRoleIds.length === 0}
              onClick={() => setIsRemoveRolesOpen(true)}
            >
              <MinusIcon />
              Remove
            </Button>
          ) : undefined
        }
        emptyState={{ entityLabel: "roles", icon: KeyIcon }}
      />
      {!isSystem && (
        <RemoveRolesDialog
          permissionId={permissionId}
          roleIds={selectedRoleIds}
          isOpen={isRemoveRolesOpen}
          setIsOpen={setIsRemoveRolesOpen}
          onCompleted={() => table.resetRowSelection()}
        />
      )}
    </>
  )
}
