import { computed, onScopeDispose, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ApiError, listProducts } from "../utils/api";
import { useSession } from "./useSession";
import { protectedDestination } from "../utils/navigation";
import type { Product, InsuranceCategory } from "../types";

export function useProducts(append = false) {
  const route = useRoute();
  const router = useRouter();
  const { logout } = useSession();
  const category = ref<InsuranceCategory | "all">("all");
  const products = ref<Product[]>([]);
  const page = ref(1);
  const pageSize = 5;
  const total = ref(0);
  const loading = ref(false);
  const error = ref("");
  const hasMore = computed(() => page.value * pageSize < total.value);

  let controller: AbortController | undefined;
  let requestedPage = 1;

  async function loadPage(nextPage: number) {
    if (loading.value) return;

    const request = new AbortController();
    controller = request;
    requestedPage = nextPage;
    loading.value = true;
    error.value = "";

    try {
      const result = await listProducts(category.value, nextPage, pageSize, request.signal);
      if (request.signal.aborted) return;

      const lastPage = Math.max(1, Math.ceil(result.total / pageSize));
      if (!append && nextPage > lastPage) {
        // The catalog may shrink between requests.
        loading.value = false;
        await loadPage(lastPage);
        return;
      }

      products.value = append && nextPage > 1
        ? [...products.value, ...result.items]
        : result.items;
      page.value = result.page;
      total.value = result.total;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        logout();
        const target = protectedDestination(route.fullPath, false);
        if (target) void router.replace(target);
        return;
      }
      if (!request.signal.aborted) {
        error.value = e instanceof Error ? e.message : "产品加载失败";
      }
    } finally {
      if (controller === request) loading.value = false;
    }
  }

  watch(category, () => {
    controller?.abort();
    loading.value = false;
    products.value = [];
    page.value = 1;
    total.value = 0;
    void loadPage(1);
  }, { immediate: true, flush: "sync" });

  onScopeDispose(() => controller?.abort());

  return {
    category, products, page, pageSize, total, loading, error, hasMore, loadPage,
    loadMore: () => hasMore.value && !error.value ? loadPage(page.value + 1) : undefined,
    reload: () => loadPage(requestedPage),
  };
}
