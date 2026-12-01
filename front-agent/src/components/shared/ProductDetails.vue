<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import type { Product } from "../../types";
import { CATEGORY_LABELS } from "../../configs/categories";
defineProps<{ product: Product }>();
</script>
<template>
  <div class="product-detail">
    <p>{{ product.description }}</p>
    <dl>
      <div>
        <dt>{{ $t("home.insurer") }}</dt>
        <dd>{{ product.insurer }}</dd>
      </div>
      <div>
        <dt>{{ $t("home.category") }}</dt>
        <dd>{{ CATEGORY_LABELS[product.category] }}</dd>
      </div>
      <div>
        <dt>{{ $t("home.audience") }}</dt>
        <dd>{{ product.target_group }}</dd>
      </div>
      <div>
        <dt>{{ $t("home.premium") }}</dt>
        <dd>
          ¥{{ product.min_premium.toLocaleString("zh-CN") }}
          {{ $t("ui.fromPerYear") }}
        </dd>
      </div>
    </dl>
    <h4>{{ $t("home.highlights") }}</h4>
    <ul>
      <li v-for="item in product.highlights" :key="item">{{ item }}</li>
    </ul>
  </div>
</template>
