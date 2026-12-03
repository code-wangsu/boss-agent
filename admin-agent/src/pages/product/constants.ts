import type { ProductCategory, ProductStatus } from "@/types/product";

export const PRODUCT_CATEGORY_OPTIONS: Array<{
  label: string;
  value: ProductCategory;
  tagType: "primary" | "success" | "warning" | "danger" | "info";
}> = [
  { label: "医疗险", value: "medical", tagType: "primary" },
  { label: "重疾险", value: "critical_illness", tagType: "danger" },
  { label: "寿险", value: "life", tagType: "warning" },
  { label: "意外险", value: "accident", tagType: "success" },
];

export const PRODUCT_STATUS_OPTIONS: Array<{
  label: string;
  value: ProductStatus;
}> = [
  { label: "已上架", value: "active" },
  { label: "已下架", value: "inactive" },
];

export function resolveCategoryMeta(category: string) {
  return (
    PRODUCT_CATEGORY_OPTIONS.find((item) => item.value === category) || {
      label: category || "-",
      value: category,
      tagType: "info" as const,
    }
  );
}

export function formatPremiumRange(
  min: number | string | null,
  max: number | string | null,
): string {
  const minNum = min !== null && min !== "" ? Number(min) : null;
  const maxNum = max !== null && max !== "" ? Number(max) : null;
  if (minNum === null && maxNum === null) {
    return "-";
  }
  if (minNum !== null && maxNum !== null) {
    return `¥${minNum.toFixed(2)} ~ ¥${maxNum.toFixed(2)}`;
  }
  if (minNum !== null) {
    return `¥${minNum.toFixed(2)} 起`;
  }
  return `最高 ¥${maxNum!.toFixed(2)}`;
}
