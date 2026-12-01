<script setup lang="ts">
import type { Product } from '../../types';
import { CATEGORY_LABELS } from '../../configs/categories';
defineProps<{ product: Product }>();
</script>
<template><div class="product-detail"><p>{{ product.description }}</p><dl><div><dt>承保公司</dt><dd>{{ product.insurer }}</dd></div><div><dt>保险类型</dt><dd>{{ CATEGORY_LABELS[product.category] }}</dd></div><div><dt>适合人群</dt><dd>{{ product.target_group }}</dd></div><div><dt>保费参考</dt><dd>¥{{ product.min_premium.toLocaleString('zh-CN') }} 起/年</dd></div></dl><h4>产品亮点</h4><ul><li v-for="item in product.highlights" :key="item">{{ item }}</li></ul></div></template>
