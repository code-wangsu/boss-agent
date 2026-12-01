<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import { ref, watch } from "vue";
import type { Product } from "../../types";
import { CATEGORY_LABELS } from "../../configs/categories";
const props = defineProps<{ product: Product }>();
const imageFailed = ref(false);
watch(
  () => props.product.image_url,
  () => (imageFailed.value = false),
);
</script>
<template>
  <div class="product-card__main">
    <div class="product-card__media">
      <img
        v-if="product.image_url && !imageFailed"
        :src="product.image_url"
        :alt="product.name"
        loading="lazy"
        referrerpolicy="no-referrer"
        @error="imageFailed = true"
      /><span v-else>{{ CATEGORY_LABELS[product.category] }}</span
      ><strong>{{ CATEGORY_LABELS[product.category] }}</strong>
    </div>
    <div class="product-card__summary">
      <h3 :title="product.name">{{ product.name }}</h3>
      <p class="product-card__insurer">{{ product.insurer }}</p>
      <p class="product-card__description">{{ product.description }}</p>
    </div>
  </div>
  <div class="product-card__audience">
    {{ $t("ui.suitableFor") }}{{ product.target_group }}
  </div>
  <ul class="product-card__highlights">
    <li v-for="item in product.highlights.slice(0, 3)" :key="item">
      ✓ {{ item }}
    </li>
  </ul>
</template>
