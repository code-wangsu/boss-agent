import { ref, computed } from "vue";
import { translateUi } from "../configs/translate";
import { useRoute, useRouter } from "vue-router";
import { ApiError, markPlanItemInsured } from "../utils/api";
import { useSession } from "./useSession";
export const applicationSteps = [
  "保费试算",
  "客户告知",
  "健康告知",
  "保单信息",
  "确认支付",
];
export function useApplication(base: string) {
  const route = useRoute(),
    router = useRouter(),
    { session, logout } = useSession();
  const currentStep = ref(0),
    paying = ref(false),
    paid = ref(false),
    error = ref("");
  const productId = computed(() => String(route.query.product_id || ""));
  const canPay = computed(
    () =>
      typeof route.query.plan_id === "string" &&
      !!route.query.plan_id &&
      typeof route.query.item_id === "string" &&
      !!route.query.item_id,
  );
  async function pay() {
    if (!canPay.value || paying.value || paid.value || !session.value) return;
    paying.value = true;
    error.value = "";
    try {
      await markPlanItemInsured(
        session.value.user.id,
        String(route.query.plan_id),
        String(route.query.item_id),
      );
      paid.value = true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        logout();
        await router.replace({
          path: base + "/login",
          query: { redirect: route.fullPath },
        });
      } else
        error.value = e instanceof Error ? e.message : "支付失败，请稍后重试";
    } finally {
      paying.value = false;
    }
  }
  return {
    currentStep,
    paying,
    paid,
    error,
    productId,
    canPay,
    pay,
    applicationSteps: computed(() => applicationSteps.map(translateUi)),
  };
}
