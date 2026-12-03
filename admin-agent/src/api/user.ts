import http from "@/utils/http";
import type {
  UserCreatePayload,
  UserPageData,
  UserQueryParams,
  UserRecord,
  UserUpdatePayload,
} from "@/types/system";

/** 分页查询用户列表 */
export function getUserList(
  params: UserQueryParams = {},
): Promise<UserPageData> {
  return http.get<UserPageData>({
    url: "/users",
    params,
  });
}

/** 查询单个用户详情 */
export function getUserDetail(id: number): Promise<UserRecord> {
  return http.get<UserRecord>({
    url: `/users/${id}`,
  });
}

/** 新增用户 */
export function createUser(data: UserCreatePayload): Promise<UserRecord> {
  return http.post<UserRecord>({
    url: "/users",
    data,
  });
}

/** 修改用户信息 */
export function updateUser(
  id: number,
  data: UserUpdatePayload,
): Promise<UserRecord> {
  return http.put<UserRecord>({
    url: `/users/${id}`,
    data,
  });
}

/** 局部修改用户（如启用/停用切换） */
export function patchUser(
  id: number,
  data: UserUpdatePayload,
): Promise<UserRecord> {
  return http.patch<UserRecord>({
    url: `/users/${id}`,
    data,
  });
}

/** 删除用户 */
export function deleteUser(id: number): Promise<void> {
  return http.delete<void>({
    url: `/users/${id}`,
  });
}
