<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import { computed, ref } from "vue";
import MarkdownMessage from "./MarkdownMessage.vue";
import { formatCategoryLabel } from "../../configs/categories";
import {
  productPlanStatus,
  PRODUCT_STATUS_LABELS,
  formatPolicyStatus,
  policyPeriod,
  formatMoney,
  buildSourceRefs,
  buildHighlightedBlocks,
  normalizeText,
  sourceReferenceLabel,
  sectionPathParts,
} from "../../utils/advisor";
import type { ProductPlanStatus } from "../../utils/advisor";
import type { ChatMessage, AdditionalProduct, ClauseSource } from "../../types";
const props = defineProps<{
  message: ChatMessage;
  statuses: Record<string, ProductPlanStatus>;
}>();
const emit = defineEmits<{
  apply: [target: { productId: string; planId: string; itemId: string }];
}>();
const source = ref<ClauseSource | null>(null);
const failedImages = ref(new Set<string>());
function imageKey(p: AdditionalProduct) {
  return String(p.id ?? p.product_id ?? p.name) + ":" + p.image_url;
}
function imageFailed(p: AdditionalProduct) {
  failedImages.value = new Set([...failedImages.value, imageKey(p)]);
}
const sourceRefs = computed(() =>
  buildSourceRefs(props.message.content, sources.value),
);
const highlights = computed(() =>
  source.value
    ? buildHighlightedBlocks(props.message.content, source.value)
    : new Set<string>(),
);
function selectSource(sourceId: string) {
  source.value =
    sources.value.find((item) => item.source_id === sourceId) ?? null;
}
const products = computed(() =>
  (props.message.additionalInfo ?? []).flatMap((i) =>
    i.type === "products" ? [i] : [],
  ),
);
const policies = computed(() =>
  (props.message.additionalInfo ?? []).flatMap((i) =>
    i.type === "policies" ? [i] : [],
  ),
);
const sources = computed(() =>
  (props.message.additionalInfo ?? []).flatMap((i) =>
    i.type === "clause_sources" ? i.sources : [],
  ),
);
function status(p: AdditionalProduct) {
  return props.statuses[String(p.id)] ?? productPlanStatus(p.status);
}
function apply(p: AdditionalProduct) {
  if (p.product_id && p.plan_id && p.id && status(p) !== "insured")
    emit("apply", {
      productId: String(p.product_id),
      planId: p.plan_id,
      itemId: String(p.id),
    });
}
</script>
<template>
  <MarkdownMessage
    :content="message.content"
    :source-refs="
      sourceRefs.map((item) => ({
        sourceId: item.source.source_id,
        number: item.number,
      }))
    "
    @source-click="selectSource"
  />
  <div v-if="sourceRefs.length" class="source-list">
    <strong>{{ $t("advisor.sources") }}</strong
    ><button
      v-for="item in sourceRefs"
      :key="item.source.source_id"
      @click="source = item.source"
    >
      [{{ item.number }}] {{ sourceReferenceLabel(item.source) }}
    </button>
  </div>
  <section
    v-for="(group, index) in products"
    :key="index"
    class="additional-products"
  >
    <h4>{{ translateUi(group.title) }}</h4>
    <div class="additional-product-grid">
      <article
        v-for="(product, i) in group.products"
        :key="String(product.id ?? i)"
        class="additional-product-card"
      >
        <div class="additional-product-card__image">
          <img
            v-if="product.image_url && !failedImages.has(imageKey(product))"
            :src="product.image_url"
            :alt="product.name || product.product_name"
            loading="lazy"
            referrerpolicy="no-referrer"
            @error="imageFailed(product)"
          /><span v-else>{{ formatCategoryLabel(product.category) }}</span>
        </div>
        <div class="additional-product-card__body">
          <strong>{{ product.name || product.product_name }}</strong>
          <p>{{ product.description }}</p>
          <p>{{ product.recommendation_reason || product.reason }}</p>
          <ul>
            <li v-for="highlight in product.highlights" :key="highlight">
              {{ highlight }}
            </li>
          </ul>
          <small v-if="product.annual_premium_budget || product.min_premium"
            >{{ $t("ui.referenceBudgetCurrency")
            }}{{ product.annual_premium_budget || product.min_premium }}
            {{ $t("ui.perYear") }}</small
          >
          <div v-if="status(product)" class="product-status-row">
            <span>{{
              translateUi(PRODUCT_STATUS_LABELS[status(product)!])
            }}</span
            ><button
              v-if="status(product) !== 'insured'"
              :disabled="!product.plan_id || !product.id || !product.product_id"
              @click="apply(product)"
            >
              {{
                status(product) === "applying"
                  ? $t("advisor.continueApply")
                  : $t("advisor.apply")
              }}
            </button>
          </div>
        </div>
      </article>
    </div>
  </section>
  <section
    v-for="(group, index) in policies"
    :key="index"
    class="additional-policies"
  >
    <h4>{{ translateUi(group.title) }}</h4>
    <div class="policy-card-grid">
      <article
        v-for="(policy, i) in group.policies"
        :key="policy.id || i"
        class="policy-card"
      >
        <div class="policy-card__top">
          <strong>{{
            policy.product?.name ||
            policy.policy_snapshot?.product_name ||
            $t("home.products")
          }}</strong
          ><em>{{ formatPolicyStatus(policy.status) }}</em>
        </div>
        <p>{{ policy.policy_number }}</p>
        <dl>
          <div
            v-if="policy.product?.category || policy.policy_snapshot?.category"
          >
            <dt>{{ $t("ui.insuranceCategory") }}</dt>
            <dd>
              {{
                formatCategoryLabel(
                  policy.product?.category || policy.policy_snapshot?.category,
                )
              }}
            </dd>
          </div>
          <div>
            <dt>{{ $t("ui.insuredPerson") }}</dt>
            <dd>{{ policy.insured_name || $t("ui.notProvided") }}</dd>
          </div>
          <div v-if="policy.insured_phone">
            <dt>{{ $t("ui.phone") }}</dt>
            <dd>{{ policy.insured_phone }}</dd>
          </div>
          <div>
            <dt>{{ $t("ui.coveragePeriod") }}</dt>
            <dd>{{ policyPeriod(policy) }}</dd>
          </div>
          <div
            v-if="
              policy.coverage_amount ??
              policy.coverage_snapshot?.coverage_amount ??
              policy.coverage_snapshot?.annual_limit
            "
          >
            <dt>{{ $t("ui.coverageLimit") }}</dt>
            <dd>
              ¥{{
                formatMoney(
                  policy.coverage_amount ??
                    policy.coverage_snapshot?.coverage_amount ??
                    policy.coverage_snapshot?.annual_limit,
                )
              }}
            </dd>
          </div>
          <div v-if="policy.premium_amount">
            <dt>{{ $t("ui.premium") }}</dt>
            <dd>
              ¥{{ formatMoney(policy.premium_amount) }} {{ $t("ui.perYear") }}
            </dd>
          </div>
        </dl>
      </article>
    </div>
  </section>
  <Teleport to="body"
    ><div
      v-if="source"
      class="source-overlay"
      @keydown.esc="source = null"
      @click.self="source = null"
      role="dialog"
      aria-modal="true"
      :aria-label="$t('advisor.source')"
    >
      <div class="source-drawer" v-dialog-focus>
        <button @click="source = null">{{ $t("common.close") }}</button>
        <h3>{{ source.clause_name || source.document_name }}</h3>
        <p>{{ source.clause_no }}</p>
        <p>{{ sectionPathParts(source.section_path).join(" / ") }}</p>
        <MarkdownMessage
          :content="source.content || ''"
          :should-highlight-block="
            (text) => highlights.has(normalizeText(text))
          "
        />
      </div></div
  ></Teleport>
</template>
