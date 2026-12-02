<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import { computed } from "vue";
import HeaderAccount from "../../components/shared/HeaderAccount.vue";
import AppPreferences from "../../components/shared/AppPreferences.vue";
import {
  ElButton,
  ElRadioGroup,
  ElRadioButton,
  ElSkeleton,
  ElEmpty,
  ElDialog,
  ElPagination,
} from "element-plus";
import BrandMark from "../../components/shared/BrandMark.vue";
import ProductDetails from "../../components/shared/ProductDetails.vue";
import ProductCard from "../../components/pc/ProductCard.vue";
import { useProducts } from "../../hooks/useProducts";
import { useHome } from "../../hooks/useHome";
const { category, products, page, pageSize, total, loading, error, loadPage, reload } =
  useProducts();
const { session, logout, openLogin, selectedProduct, consult } =
  useHome("");
const options = computed(() => [
  { label: translateUi("全部"), value: "all" },
  { label: translateUi("医疗险"), value: "medical" },
  { label: translateUi("重疾险"), value: "critical_illness" },
  { label: translateUi("寿险"), value: "life" },
  { label: translateUi("意外险"), value: "accident" },
]);
</script>
<template>
  <div class="page-shell">
    <header class="site-header">
      <div class="site-header__inner">
        <BrandMark />
        <nav class="site-nav" :aria-label="$t('ui.mainNavigation')">
          <a class="is-active" href="#products">{{ $t("home.products") }}</a><a
            href="#service"
            >{{ $t("home.service") }}</a
          >
        </nav>
        <div class="site-actions">
          <AppPreferences /><HeaderAccount
            v-if="session"
            :name="session.user.displayName || session.user.username"
            password-page="/login?mode=change"
            @logout="logout"
          /><ElButton
            v-else
            class="header-login"
            type="primary"
            @click="openLogin()"
            ><svg
              class="header-login__icon"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg
            >{{ $t("common.login") }}</ElButton
          >
        </div>
      </div>
    </header>
    <main>
      <section class="intro-band">
        <div>
          <h1>{{ $t("home.title") }}</h1>
          <p>{{ $t("home.subtitle") }}</p>
        </div>
        <ElButton type="primary" @click="consult">{{
          $t("home.consult")
        }}</ElButton>
      </section>
      <section class="products-section" id="products">
        <div class="products-heading">
          <div>
            <h2>{{ $t("home.products") }}</h2>
            <p>{{ $t("home.choose") }}</p>
          </div>
          <span>{{
            loading
              ? $t("ui.loadingProducts")
              : $t("home.count", { count: total })
          }}</span>
        </div>
        <div class="category-filter">
          <ElRadioGroup v-model="category"
            ><ElRadioButton
              v-for="option in options"
              :key="option.value"
              :value="option.value"
              >{{ option.label }}</ElRadioButton
            ></ElRadioGroup
          >
        </div>
        <div v-if="error" role="alert" class="products-alert">
          {{ translateUi(error) }}
          <ElButton @click="reload">{{ $t("common.retry") }}</ElButton>
        </div>
        <div v-if="loading" class="product-grid">
          <ElSkeleton :rows="5" animated />
        </div>
        <div v-else-if="products.length" class="product-grid">
          <ProductCard
            v-for="product in products"
            :key="product.id"
            :product="product"
            @view="selectedProduct = $event"
          />
        </div>
        <ElEmpty v-else-if="!error" :description="$t('home.empty')" />
        <ElPagination
          v-if="total > pageSize"
          class="product-pagination"
          background
          layout="prev, pager, next"
          :current-page="page"
          :page-size="pageSize"
          :total="total"
          :disabled="loading"
          @update:current-page="loadPage"
        />
      </section>
      <section class="service-strip" id="service">
        <div>
          <strong>{{ $t("home.many") }}</strong><span>{{
            $t("home.manyText")
          }}</span>
        </div>
        <div>
          <strong>{{ $t("home.clear") }}</strong><span>{{
            $t("home.clearText")
          }}</span>
        </div>
        <div>
          <strong>{{ $t("home.help") }}</strong><span>{{
            $t("home.helpText")
          }}</span>
        </div>
      </section>
    </main>
    <footer class="site-footer">{{ $t("home.footer") }}</footer>
    <ElDialog
      :model-value="!!selectedProduct"
      :title="selectedProduct?.name"
      width="620"
      @update:model-value="!$event && (selectedProduct = null)"
      ><ProductDetails
        v-if="selectedProduct"
        :product="selectedProduct"
      /><ElButton
        type="primary"
        @click="
          selectedProduct = null;
          consult();
        "
        >{{ $t("home.consultAdvisor") }}</ElButton
      ></ElDialog
    >
  </div>
</template>

<style scoped>
.product-pagination {
  justify-content: center;
  margin-top: 24px;
}
</style>
