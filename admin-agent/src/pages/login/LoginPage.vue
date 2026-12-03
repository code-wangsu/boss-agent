<script setup lang="ts">
import { reactive, shallowRef } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import { Lock, Management, User } from "@element-plus/icons-vue";
import { useUserStore } from "@/stores/user";

defineOptions({ name: "LoginPage" });

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

const formRef = shallowRef<FormInstance>();
const submitting = shallowRef(false);

const form = reactive({
  username: "",
  password: "",
});

const rules: FormRules = {
  username: [{ required: true, message: "请输入用户名", trigger: "blur" }],
  password: [{ required: true, message: "请输入密码", trigger: "blur" }],
};

function navigateAfterLogin() {
  const redirect =
    typeof route.query.redirect === "string" && route.query.redirect
      ? route.query.redirect
      : "/product/list";
  return router.replace(redirect);
}

async function handleLogin() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid || submitting.value) {
    return;
  }

  submitting.value = true;
  try {
    await userStore.login(form.username.trim(), form.password);
    ElMessage.success("登录成功");
    await navigateAfterLogin();
  } catch {
    // 错误已由 Axios 拦截器统一提示
  } finally {
    submitting.value = false;
  }
}

async function handleDemoLogin() {
  userStore.loginAsDemo();
  ElMessage.success("已进入管理员演示会话");
  await navigateAfterLogin();
}
</script>

<template>
  <div class="login-page">
    <div class="login-page__backdrop" aria-hidden="true" />

    <div class="login-page__container">
      <section class="login-page__hero">
        <div class="login-page__badge">
          <el-icon :size="20"><Management /></el-icon>
          <span>INSURANCE ADMIN</span>
        </div>
        <h1 class="login-page__hero-title">安心保业务运营后台</h1>
        <p class="login-page__hero-desc">
          统一管理保险产品目录、系统字典、文件资源与用户角色权限，支持实时联动前端保险商城与智能顾问服务。
        </p>
        <div class="login-page__features">
          <div class="login-page__feature">
            <strong>产品全生命周期</strong>
            <span>支持产品新增、条款维护、保费区间配置与上下架状态即时切换。</span>
          </div>
          <div class="login-page__feature">
            <strong>系统资源中心</strong>
            <span>集中维护用户账号、角色权限树、数据字典与平台文件资产。</span>
          </div>
        </div>
      </section>

      <section class="login-page__card">
        <div class="login-page__card-head">
          <h2 class="login-page__card-title">管理员登录</h2>
          <p class="login-page__card-sub">使用后端账号密码登录，或直接体验后台工作台</p>
        </div>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="handleLogin"
        >
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="form.username"
              placeholder="请输入管理员用户名"
              :prefix-icon="User"
              size="large"
              clearable
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              show-password
              placeholder="请输入密码"
              :prefix-icon="Lock"
              size="large"
            />
          </el-form-item>

          <div class="login-page__actions">
            <el-button
              type="primary"
              size="large"
              class="login-page__submit"
              :loading="submitting"
              native-type="submit"
            >
              登录进入系统
            </el-button>
            <el-button
              type="primary"
              plain
              size="large"
              class="login-page__demo"
              @click="handleDemoLogin"
            >
              体验模式直接进入
            </el-button>
          </div>
        </el-form>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
.login-page {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: $spacing-6;
  overflow: hidden;
  background: linear-gradient(
    135deg,
    var(--app-shell-header-start) 0%,
    #0e3547 52%,
    #13485f 100%
  );

  &__backdrop {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(
        circle at 18% 22%,
        color-mix(in srgb, var(--app-primary) 26%, transparent),
        transparent 44%
      ),
      radial-gradient(
        circle at 82% 76%,
        color-mix(in srgb, var(--app-primary) 18%, transparent),
        transparent 42%
      );
    pointer-events: none;
  }

  &__container {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 1.15fr 0.95fr;
    align-items: stretch;
    gap: 32px;
    width: min(980px, 100%);
  }

  &__hero {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 28px 16px;
    color: #eef5fb;
  }

  &__badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    width: fit-content;
    padding: 6px 14px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    font-size: var(--app-font-xs);
    font-weight: 600;
    letter-spacing: 0.1em;
  }

  &__hero-title {
    margin: 18px 0 12px;
    font-size: 32px;
    font-weight: 700;
    line-height: 1.25;
  }

  &__hero-desc {
    margin: 0 0 28px;
    color: rgba(238, 245, 251, 0.8);
    font-size: var(--app-font-base);
    line-height: 1.7;
  }

  &__features {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  &__feature {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 12px;
    background: rgba(8, 28, 42, 0.36);

    strong {
      font-size: var(--app-font-sm);
    }

    span {
      color: rgba(238, 245, 251, 0.74);
      font-size: var(--app-font-xs);
      line-height: 1.5;
    }
  }

  &__card {
    padding: 36px 32px;
    border: 1px solid rgba(255, 255, 255, 0.55);
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.94);
    box-shadow: 0 20px 44px rgba(4, 18, 28, 0.34);
    backdrop-filter: blur(12px);
  }

  &__card-head {
    margin-bottom: 24px;
  }

  &__card-title {
    margin: 0 0 6px;
    color: var(--app-text-main);
    font-size: 22px;
    font-weight: 700;
  }

  &__card-sub {
    margin: 0;
    color: var(--app-text-secondary);
    font-size: var(--app-font-xs);
  }

  &__actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 8px;
  }

  &__submit,
  &__demo {
    width: 100%;
    margin-left: 0 !important;
    height: 40px !important;
  }
}

@media (max-width: 820px) {
  .login-page__container {
    grid-template-columns: 1fr;
  }

  .login-page__hero {
    display: none;
  }
}
</style>
