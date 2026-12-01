<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import { computed } from "vue";
import MessageContent from "./MessageContent.vue";
import { extractPlanItems, planIdOf, textOf } from "../../utils/advisor";
import type { ProductPlanStatus } from "../../utils/advisor";
import type {
  PlanInterrupt,
  ChatMessage,
  AdditionalProduct,
} from "../../types";
const props = defineProps<{
  interrupt: PlanInterrupt;
  statuses: Record<string, ProductPlanStatus>;
}>();
defineEmits<{
  apply: [target: { productId: string; planId: string; itemId: string }];
}>();
const plan = computed(() =>
  props.interrupt.plan && typeof props.interrupt.plan === "object"
    ? (props.interrupt.plan as Record<string, unknown>)
    : {},
);
const items = computed(() => extractPlanItems(props.interrupt.plan));
const title = computed(() =>
  textOf(plan.value.name ?? plan.value.plan_name ?? plan.value.title),
);
const summary = computed(() =>
  textOf(
    plan.value.summary ??
      plan.value.budget_note ??
      plan.value.recommendation_reason,
  ),
);
const budget = computed(() => textOf(plan.value.annual_premium_budget));
const message = computed<ChatMessage>(() => ({
  role: "assistant",
  content: "",
  additionalInfo: [
    {
      type: "products",
      title: translateUi("推荐方案产品"),
      products: items.value.map(
        (item) =>
          ({
            ...item,
            plan_id:
              textOf(item.plan_id).trim() || planIdOf(props.interrupt.plan),
          }) as AdditionalProduct,
      ),
    },
  ],
}));
</script>
<template>
  <div class="plan-interrupt">
    <div class="plan-interrupt__header">
      <div>
        <span>{{ $t("advisor.plan") }}</span>
        <h3>{{ interrupt.confirm_info }}</h3>
      </div>
    </div>
    <div v-if="title || summary || budget || items.length" class="plan-summary">
      <div>
        <strong v-if="title">{{ title }}</strong>
        <p v-if="summary">{{ summary }}</p>
      </div>
      <dl>
        <div>
          <dt>{{ $t("ui.productCount") }}</dt>
          <dd>{{ items.length }}</dd>
        </div>
        <div v-if="budget">
          <dt>{{ $t("advisor.budget") }}</dt>
          <dd>¥{{ budget }} {{ $t("ui.perYear") }}</dd>
        </div>
      </dl>
    </div>
    <MessageContent
      v-if="items.length"
      :message="message"
      :statuses="statuses"
      @apply="$emit('apply', $event)"
    />
    <pre v-else>{{ JSON.stringify(interrupt.plan, null, 2) }}</pre>
    <slot />
  </div>
</template>
