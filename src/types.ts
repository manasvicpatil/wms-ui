export type Role = 'admin' | 'auditor' | 'technician'

export interface User {
  id: number
  username: string
  display_name: string
  first_name: string
  last_name: string
  email: string
  avatar: string
  role: Role
  is_active: boolean
  date_joined: string
  last_login: string | null
}

export interface Pallet {
  id: number
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  status: 'in_stock' | 'unloaded'
  location: string | null
  last_location_code: string
  loaded_at: string
  loaded_by: string | null
  unloaded_at: string | null
  unloaded_by: string | null
}

export interface Hold {
  id: number
  location: string
  reason: string
  placed_by: string | null
  placed_at: string
  released_by: string | null
  released_at: string | null
  is_active: boolean
}

export type LocationStatus = 'transfer' | 'free' | 'occupied' | 'on_hold'

export interface LocationState {
  code: string
  row: number
  column: string
  kind: 'transfer' | 'storage'
  state: LocationStatus
  occupied: boolean
  pallet: Pallet | null
  hold: Hold | null
}

export interface WarehouseState {
  locations: LocationState[]
  summary: { capacity: number; occupied: number; on_hold: number; free: number }
  transfer_point: string
  last_movement_id: number | null
  generated_at: string
}

export interface Movement {
  id: number
  kind: 'load' | 'unload'
  pallet_number: string
  product_name: string
  quantity: number
  location_code: string
  performed_by: string | null
  performed_at: string
}

export interface Shuttle {
  identifier: string
  status: 'idle' | 'busy' | 'charging' | 'maintenance' | 'offline'
  battery_percent: number
  current_location_code: string
  last_task: string
  last_task_at: string | null
  updated_at: string
}

export interface HistoryPoint {
  date: string
  occupied: number
  on_hold: number
  free: number
  peak_occupied: number
  loads: number
  unloads: number
  is_live: boolean
}

export interface Dashboard {
  current: {
    capacity: number
    occupied: number
    on_hold: number
    free: number
    utilization_percent: number
    total_units: number
    distinct_products: number
    generated_at: string
  }
  history: HistoryPoint[]
  history_definition: string
  by_row: { row: number; occupied: number; capacity: number }[]
  by_column: { column: string; occupied: number; capacity: number }[]
  active_holds: Hold[]
  top_products: { product_name: string; quantity: number }[]
  oldest_pallets: (Pallet & { days_in_storage: number })[]
  recent_movements: Movement[]
}

export interface LoadInput {
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location: string
}

export interface MovementFilters {
  kind?: '' | 'load' | 'unload'
  search?: string
  user?: string
  location?: string
  date_from?: string
  date_to?: string
  limit?: number
}

export interface PalletFilters {
  status?: 'in_stock' | 'unloaded' | 'all'
  search?: string
  location?: string
  loaded_from?: string
  loaded_to?: string
}

export interface OccupancyHistory {
  end: string
  days: number
  today: string
  earliest: string
  capacity: number
  history: HistoryPoint[]
}
