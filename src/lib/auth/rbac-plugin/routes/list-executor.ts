import type { DBAdapter, Where } from "better-auth"
import { buildFilterWhere, type FilterFieldConfig } from "../../shared/filters"
import { getPaginationParams } from "../utils"

type ListAdapter = Pick<DBAdapter, "findMany" | "count">

type SearchConfig = { kind: "value" } | { kind: "terms"; fields: readonly string[] }

interface RbacListConfig {
  model: string
  query?: Record<string, unknown>
  baseWhere?: Where[]
  conditions?: (query: Record<string, unknown>) => Where[]
  search?: SearchConfig
  filters?: Record<string, FilterFieldConfig>
  paginationConfig: {
    defaultLimit: number
    maxLimit: number
    defaultOffset: number
    maxOffset: number
  }
  paginationMode?: "full" | "limitOnly"
  sort?: { defaultField?: string; always?: boolean }
  select?: string[]
}

function toPaginationInput(value: unknown): number | string | undefined {
  return typeof value === "number" || typeof value === "string" ? value : undefined
}

function buildWhere(
  config: Pick<RbacListConfig, "baseWhere" | "conditions" | "search" | "filters">,
  query: Record<string, unknown>,
): Where[] | undefined {
  const where: Where[] = [...(config.baseWhere ?? [])]

  if (config.conditions) {
    where.push(...config.conditions(query))
  }

  if (config.search?.kind === "value") {
    const searchValue = query.searchValue

    if (typeof searchValue === "string" && searchValue) {
      const field = typeof query.searchField === "string" ? query.searchField : "name"
      const operator =
        typeof query.searchOperator === "string" ? query.searchOperator : "contains"

      where.push({
        field,
        operator: operator as "contains" | "starts_with" | "ends_with",
        value: searchValue,
      })
    }
  } else if (config.search?.kind === "terms") {
    const search = typeof query.search === "string" ? query.search.trim() : undefined

    if (search) {
      for (const field of config.search.fields) {
        where.push({
          field,
          operator: "contains",
          value: search,
          connector: "OR",
        })
      }
    }
  }

  if (config.filters) {
    where.push(...buildFilterWhere(query, config.filters))
  }

  return where.length ? where : undefined
}

function buildFindManyArgs(config: RbacListConfig) {
  const query = config.query ?? {}
  const where = buildWhere(config, query)
  const limitOnly = config.paginationMode === "limitOnly"
  const { limit, offset } = getPaginationParams(
    toPaginationInput(query.limit),
    limitOnly ? undefined : toPaginationInput(query.offset),
    config.paginationConfig,
  )

  const requestedSort =
    typeof query.sortBy === "string" && query.sortBy ? query.sortBy : undefined
  const shouldSort = requestedSort !== undefined || config.sort?.always
  const field = requestedSort ?? config.sort?.defaultField
  const sortBy =
    shouldSort && field
      ? {
          field,
          direction: (query.sortDirection === "desc" ? "desc" : "asc") as
            "asc" | "desc",
        }
      : undefined

  return {
    findManyArgs: {
      model: config.model,
      where,
      limit,
      ...(limitOnly ? {} : { offset }),
      select: config.select,
      sortBy,
    },
    where,
    limit,
    offset,
  }
}

export async function findRbacList<T>(
  adapter: ListAdapter,
  config: RbacListConfig,
): Promise<{ rows: T[]; limit: number; offset: number }> {
  const { findManyArgs, limit, offset } = buildFindManyArgs(config)
  const rows = await adapter.findMany<T>(findManyArgs)

  return { rows, limit, offset }
}

export async function listRbacResources<T>(
  adapter: ListAdapter,
  config: RbacListConfig,
): Promise<{ rows: T[]; total: number; limit: number; offset: number }> {
  const { findManyArgs, where, limit, offset } = buildFindManyArgs(config)
  const rows = await adapter.findMany<T>(findManyArgs)
  const total = await adapter.count({
    model: config.model,
    where,
  })

  return { rows, total, limit, offset }
}
