export type ProductStatus = "active" | "inactive";

export type ProductCategory =
  | "medical"
  | "critical_illness"
  | "life"
  | "accident"
  | string;

export interface ProductItem {
  id: number;
  name: string;
  clause_name: string;
  category: ProductCategory;
  insurer: string;
  image_url: string | null;
  description: string | null;
  min_premium: number | string | null;
  max_premium: number | string | null;
  target_group: string | null;
  highlights: string[] | null;
  status: ProductStatus;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ProductQueryParams {
  category?: string;
  keyword?: string;
  status?: string;
  include_inactive?: boolean;
  page?: number;
  page_size?: number;
}

export interface ProductPageData {
  items: ProductItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface ProductPayload {
  name: string;
  clause_name: string;
  category: string;
  insurer: string;
  image_url?: string | null;
  description?: string | null;
  min_premium?: number | null;
  max_premium?: number | null;
  target_group?: string | null;
  highlights?: string[] | null;
  status: ProductStatus;
}
