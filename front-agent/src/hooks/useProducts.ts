import { ref, watch } from "vue";
import { listProducts } from "../utils/api";
import type { Product, InsuranceCategory } from "../types";
export function useProducts() {
  const category = ref<InsuranceCategory | "all">("all"),
    products = ref<Product[]>([]),
    loading = ref(true),
    error = ref(""),
    revision = ref(0);
  watch(
    [category, revision],
    async (_, __, cleanup) => {
      const controller = new AbortController();
      cleanup(() => controller.abort());
      loading.value = true;
      error.value = "";
      try {
        const result = await listProducts(category.value, controller.signal);
        if (!controller.signal.aborted) products.value = result;
      } catch (e) {
        if (!controller.signal.aborted) {
          products.value = [];
          error.value = e instanceof Error ? e.message : "产品加载失败";
        }
      } finally {
        if (!controller.signal.aborted) loading.value = false;
      }
    },
    { immediate: true },
  );
  return { category, products, loading, error, reload: () => revision.value++ };
}
