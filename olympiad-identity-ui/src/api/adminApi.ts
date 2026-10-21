import { apiClient } from './client'
import type {
  AdminUserResponse,
  PermissionResponse,
  RoleResponse,
} from '../types/auth'

/**
 * Endpoints of `AdminUserController` and `AdminRbacController`.
 * Every call is additionally guarded by the backend with @PreAuthorize:
 *  - GET /api/admin/users        -> authority USER_READ
 *  - GET /api/admin/roles        -> authority PERMISSION_MANAGE
 *  - GET /api/admin/permissions  -> authority PERMISSION_MANAGE
 */
export interface AdminApi {
  listUsers(): Promise<AdminUserResponse[]>
  listRoles(): Promise<RoleResponse[]>
  listPermissions(): Promise<PermissionResponse[]>
}

export const adminApi: AdminApi = {
  async listUsers(): Promise<AdminUserResponse[]> {
    const response = await apiClient.get<AdminUserResponse[]>('/api/admin/users')
    return response.data
  },

  async listRoles(): Promise<RoleResponse[]> {
    const response = await apiClient.get<RoleResponse[]>('/api/admin/roles')
    return response.data
  },

  async listPermissions(): Promise<PermissionResponse[]> {
    const response = await apiClient.get<PermissionResponse[]>(
      '/api/admin/permissions',
    )
    return response.data
  },
}
