export type FileUploadStatus = "uploading" | "merging" | "completed" | "failed";

export interface FileRecord {
  id: number;
  file_name: string;
  original_name: string;
  file_type: string;
  content_type: string | null;
  file_size: number;
  module: string;
  uploader: string;
  remark: string | null;
  cos_key: string;
  cos_url: string;
  upload_id: string | null;
  file_hash: string | null;
  total_chunks: number;
  uploaded_chunks: number;
  uploaded_chunk_indices: number[] | null;
  upload_progress: number;
  upload_status: FileUploadStatus;
  error_message: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface FileQueryParams {
  keyword?: string;
  file_type?: string;
  module?: string;
  upload_status?: string;
  page?: number;
  page_size?: number;
}

export interface FilePageData {
  items: FileRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface FileProgressItem {
  id: number;
  upload_progress: number;
  upload_status: FileUploadStatus;
  uploaded_chunks: number;
  total_chunks: number;
  uploaded_chunk_indices: number[] | null;
  cos_url: string;
  error_message: string | null;
}

export interface FileUpdatePayload {
  file_name?: string;
  module?: string;
  remark?: string | null;
}

export interface MultipartInitPayload {
  file_name: string;
  file_size: number;
  content_type?: string | null;
  module: string;
  uploader?: string;
  remark?: string | null;
  file_hash?: string | null;
  total_chunks: number;
}

export type UserStatus = "active" | "disabled";

export interface UserRecord {
  id: number;
  username: string;
  email: string;
  display_name: string | null;
  status: UserStatus;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface UserPageData {
  items: UserRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserQueryParams {
  keyword?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface UserCreatePayload {
  username: string;
  email: string;
  password: string;
  display_name?: string | null;
  status: UserStatus;
}

export interface UserUpdatePayload {
  username?: string;
  email?: string;
  password?: string;
  display_name?: string | null;
  status?: UserStatus;
}

export type DictStatus = "enabled" | "disabled";
export type DictTagType = "primary" | "success" | "warning" | "danger" | "info";

export interface DictTypeRecord {
  id: number;
  code: string;
  name: string;
  status: DictStatus;
  remark: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DictTypePayload {
  code?: string;
  name: string;
  status: DictStatus;
  remark?: string | null;
}

export interface DictItemRecord {
  id: number;
  dict_code: string;
  label: string;
  value: string;
  tag_type: DictTagType | null;
  sort: number;
  status: DictStatus;
  remark: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DictItemPageData {
  items: DictItemRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface DictItemQueryParams {
  dict_code?: string;
  keyword?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface DictItemPayload {
  dict_code?: string;
  label: string;
  value: string;
  tag_type?: DictTagType | null;
  sort: number;
  status: DictStatus;
  remark?: string | null;
}

export interface RoleRecord {
  id: number;
  roleName: string;
  roleCode: string;
  description: string;
  status: "enabled" | "disabled";
  menuKeys: string[];
  updatedAt: string;
}
