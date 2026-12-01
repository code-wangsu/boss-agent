<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import { Button as VanButton } from "vant";
import ProductSummary from "../shared/ProductSummary.vue";
import type { Product } from "../../types";
defineProps<{ product: Product }>();
defineEmits<{ view: [product: Product] }>();
</script>
<template>
  <article class="product-card">
    <ProductSummary :product="product" />
    <div class="product-card__footer">
      <div>
        <span>{{ $t("home.annualPremium") }}</span
        ><strong>¥{{ product.min_premium.toLocaleString("zh-CN") }}</strong
        ><small>{{ $t("home.from") }}</small>
      </div>
      <VanButton type="primary" @click="$emit('view', product)">{{
        $t("ui.viewDetailsArrow")
      }}</VanButton>
    </div>
  </article>
</template>
