import http from "@/utils/http";
import type {
  ProductItem,
  ProductPageData,
  ProductPayload,
  ProductQueryParams,
} from "@/types/product";

export function getProductList(
  params: ProductQueryParams = {},
): Promise<ProductPageData> {
  return http.get<ProductPageData>({
    url: "/products",
    params: {
      include_inactive: true,
      ...params,
    },
  });
}

export function getProductDetail(id: number): Promise<ProductItem> {
  return http.get<ProductItem>({
    url: `/products/${id}`,
  });
}

export function createProduct(data: ProductPayload): Promise<ProductItem> {
  return http.post<ProductItem>({
    url: "/products",
    data,
  });
}

export function updateProduct(
  id: number,
  data: Partial<ProductPayload>,
): Promise<ProductItem> {
  return http.put<ProductItem>({
    url: `/products/${id}`,
    data,
  });
}

export function patchProduct(
  id: number,
  data: Partial<ProductPayload>,
): Promise<ProductItem> {
  return http.patch<ProductItem>({
    url: `/products/${id}`,
    data,
  });
}

export function deleteProduct(id: number): Promise<void> {
  return http.delete<void>({
    url: `/products/${id}`,
  });
}
