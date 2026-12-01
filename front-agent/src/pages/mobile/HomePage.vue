<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import { computed } from "vue";
import HeaderAccount from "../../components/shared/HeaderAccount.vue";
import AppPreferences from "../../components/shared/AppPreferences.vue";
import {
  Button as VanButton,
  Tabs as VanTabs,
  Tab as VanTab,
  Loading as VanLoading,
  Empty as VanEmpty,
  Popup as VanPopup,
} from "vant";
import BrandMark from "../../components/shared/BrandMark.vue";
import ProductDetails from "../../components/shared/ProductDetails.vue";
import ProductCard from "../../components/mobile/ProductCard.vue";
import AuthModal from "../../components/mobile/AuthModal.vue";
import { useProducts } from "../../hooks/useProducts";
import { useHome } from "../../hooks/useHome";
const { category, products, loading, error, reload } = useProducts();
const { session, logout, authOpen, selectedProduct, consult, authenticated } =
  useHome("/m");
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
            @logout="logout"
          /><VanButton
            v-else
            class="header-login"
            type="primary"
            @click="authOpen = true"
            ><svg
              class="header-login__icon"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg
            >{{ $t("common.login") }}</VanButton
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
        <VanButton type="primary" @click="consult">{{
          $t("home.consult")
        }}</VanButton>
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
              : $t("home.count", { count: products.length })
          }}</span>
        </div>
        <div class="category-filter">
          <VanTabs v-model:active="category"
            ><VanTab
              v-for="option in options"
              :key="option.value"
              :name="option.value"
              :title="option.label"
          /></VanTabs>
        </div>
        <div v-if="error" role="alert" class="products-alert">
          {{ translateUi(error) }}
          <VanButton @click="reload">{{ $t("common.retry") }}</VanButton>
        </div>
        <div v-if="loading" class="product-grid">
          <VanLoading>{{ $t("ui.loadingShort") }}</VanLoading>
        </div>
        <div v-else-if="products.length" class="product-grid">
          <ProductCard
            v-for="product in products"
            :key="product.id"
            :product="product"
            @view="selectedProduct = $event"
          />
        </div>
        <template v-else><VanEmpty :description="$t('home.empty')" /></template>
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
    <AuthModal v-model="authOpen" @success="authenticated" /><VanPopup
      :show="!!selectedProduct"
      position="bottom"
      round
      closeable
      class="mobile-sheet"
      @update:show="!$event && (selectedProduct = null)"
      ><ProductDetails
        v-if="selectedProduct"
        :product="selectedProduct"
      /><VanButton
        type="primary"
        @click="
          selectedProduct = null;
          consult();
        "
        >{{ $t("home.consultAdvisor") }}</VanButton
      ></VanPopup
    >
  </div>
</template>
