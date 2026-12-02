<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import greenPage from "../assets/auth-page-background.webp";
import greenCard from "../assets/auth-background.webp";
import bluePage from "../assets/auth-blue-page.webp";
import blueCard from "../assets/auth-blue-card.webp";
import purplePage from "../assets/auth-purple-page.webp";
import purpleCard from "../assets/auth-purple-card.webp";
import { usePreferencesStore } from "../stores/preferences";
import AppPreferences from "../components/shared/AppPreferences.vue";
import BrandMark from "../components/shared/BrandMark.vue";
import { ApiError } from "../utils/http";
import { useSession } from "../hooks/useSession";
import { changePassword, registerAccount, requestReset, resetPassword, signIn } from "../utils/authApi";

type Mode = "login" | "register" | "reset" | "change";

const { t } = useI18n();
const preferences = usePreferencesStore();
const themeImages = {
  green: { page: greenPage, card: greenCard },
  blue: { page: bluePage, card: blueCard },
  purple: { page: purplePage, card: purpleCard },
};
const imageStyle = computed(() => {
  const { page, card } = themeImages[preferences.theme];
  return {
    "--auth-page-image": `url("${page}")`,
    "--auth-card-image": `url("${card}")`,
  };
});
const route = useRoute();
const router = useRouter();
const { session, login, logout } = useSession();
const base = computed(() => route.path.startsWith("/m/") ? "/m" : "");
const home = computed(() => base.value || "/");
const mode = computed<Mode>(() => {
  const value = route.query.mode;
  if (value === "register" || value === "reset") return value;
  return value === "change" && session.value ? "change" : "login";
});

const username = ref("");
const email = ref("");
const displayName = ref("");
const password = ref("");
const currentPassword = ref("");
const confirm = ref("");
const token = ref("");
const error = ref("");
const feedback = ref("");
const pending = ref<"submit" | "email" | null>(null);
const busy = computed(() => pending.value !== null);

const title = computed(() => mode.value === "login" ? "auth.welcome" : "auth." + mode.value);
const subtitle = computed(() => mode.value === "login" ? "auth.subtitle" : "auth." + mode.value + "Intro");
const action = computed(() => mode.value === "login" ? "common.login" : "auth." + mode.value);

function location(next: Mode) {
  return {
    path: base.value + "/login",
    query: { redirect: route.query.redirect, mode: next === "login" ? undefined : next },
  };
}

watch(mode, () => {
  password.value = "";
  currentPassword.value = "";
  confirm.value = "";
  token.value = "";
  error.value = "";
  feedback.value = "";
});

function validationMessage(error: ApiError) {
  const detail = (error.data as { detail?: unknown } | undefined)?.detail;
  if (error.status !== 422 || !Array.isArray(detail)) return error.message;

  const fields: Record<string, string> = {
    username: "username", email: "email", displayName: "displayName",
    password: "password", current_password: "currentPassword",
    new_password: "newPassword", token: "token",
  };
  const labels = new Set<string>();
  for (const issue of detail) {
    const field = Array.isArray(issue?.loc) ? issue.loc[1] : undefined;
    if (typeof field === "string" && Object.prototype.hasOwnProperty.call(fields, field)) {
      labels.add(t("auth." + fields[field]));
    }
  }
  return labels.size ? t("auth.invalidFields", { fields: [...labels].join(t("auth.fieldSeparator")) })
    : t("auth.error");
}

async function perform(action: "submit" | "email", task: () => Promise<void>) {
  if (busy.value) return;
  pending.value = action;
  error.value = "";
  feedback.value = "";
  try {
    await task();
  } catch (e) {
    error.value = e instanceof ApiError ? validationMessage(e) : t("auth.error");
  } finally {
    pending.value = null;
  }
}

function sendReset() {
  void perform("email", async () => {
    await requestReset(email.value);
    feedback.value = "auth.sent";
  });
}

function destination() {
  const next = route.query.redirect;
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return home.value;
  }

  const resolved = router.resolve(next);
  const path = resolved.path.replace(/^\/m(?=\/|$)/, "") || "/";
  if (!["/", "/advisor", "/apply"].includes(path)) return home.value;
  return {
    path: path === "/" ? home.value : base.value + path,
    query: resolved.query,
    hash: resolved.hash,
  };
}

function submit() {
  void perform("submit", async () => {
    if (mode.value !== "login" && password.value !== confirm.value) {
      error.value = t("auth.mismatch");
      return;
    }

    switch (mode.value) {
      case "login":
        login(await signIn(username.value, password.value));
        await router.replace(destination());
        return;
      case "register":
        await registerAccount({
          username: username.value, email: email.value, password: password.value,
          displayName: displayName.value || undefined,
        });
        await router.replace(location("login"));
        feedback.value = "auth.registered";
        return;
      case "reset":
        await resetPassword(token.value, password.value);
        if (session.value) logout();
        await router.replace(location("login"));
        feedback.value = "auth.resetDone";
        return;
      case "change":
        if (!session.value) return;
        const account = session.value;
        await changePassword(account.accessToken, currentPassword.value, password.value);
        username.value = account.user.username;
        logout();
        await router.replace(location("login"));
        feedback.value = "auth.changeDone";
    }
  });
}
function disableLeavingCard(card: Element) {
  card.setAttribute("inert", "");
}
</script>

<template>
  <div class="auth-page" :style="imageStyle">
    <header class="auth-page__header">
      <BrandMark />
      <AppPreferences />
    </header>
    <main class="auth-page__main">
      <div class="auth-stage">
        <Transition name="account-flip" @before-leave="disableLeavingCard">
          <div :key="mode" class="auth-panel">
            <div class="auth-panel__art" aria-hidden="true" />
            <section class="account-card" :aria-labelledby="'account-title-' + mode">
              <div class="account-heading">
                <h1 :id="'account-title-' + mode">{{ t(title) }}</h1>
                <p>{{ t(subtitle) }}</p>
              </div>

              <form v-if="mode === 'reset'" class="account-fields account-email" @submit.prevent="sendReset">
                <label>
                  <span>{{ t("auth.email") }}</span>
                  <input v-model.trim="email" type="email" autocomplete="email" maxlength="160" required />
                </label>
                <button class="account-secondary" :disabled="busy">
                  <span v-if="pending === 'email'" class="account-spinner" aria-hidden="true" />
                  {{ t(pending === "email" ? "ui.loadingShort" : "auth.send") }}
                </button>
              </form>

              <form class="account-fields" :class="{ 'account-fields--registration': mode === 'register' }" @submit.prevent="submit">
                <template v-if="mode === 'login' || mode === 'register'">
                  <label>
                    <span>{{ t("auth.username") }}</span>
                    <input v-model.trim="username" name="username" autocomplete="username" maxlength="80" required />
                  </label>
                  <template v-if="mode === 'register'">
                    <label>
                      <span>{{ t("auth.email") }}</span>
                      <input v-model.trim="email" name="email" type="email" autocomplete="email" maxlength="160" required />
                    </label>
                    <label class="account-span">
                      <span>{{ t("auth.displayName") }}</span>
                      <input v-model.trim="displayName" name="displayName" autocomplete="nickname" maxlength="100" />
                    </label>
                  </template>
                </template>

                <label v-if="mode === 'reset'">
                  <span>{{ t("auth.token") }}</span>
                  <input v-model.trim="token" name="token" autocomplete="one-time-code" maxlength="2048" required />
                </label>
                <label v-if="mode === 'change'">
                  <span>{{ t("auth.currentPassword") }}</span>
                  <input v-model="currentPassword" name="current-password" type="password" autocomplete="current-password" maxlength="256" required />
                </label>
                <label>
                  <span>{{ t(mode === "login" || mode === "register" ? "auth.password" : "auth.newPassword") }}</span>
                  <input v-model="password" name="password" type="password" maxlength="256" required
                    :minlength="mode === 'login' ? 1 : 12"
                    :placeholder="mode === 'login' ? undefined : t('auth.passwordHint')"
                    :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" />
                </label>
                <label v-if="mode !== 'login'">
                  <span>{{ t("auth.confirm") }}</span>
                  <input v-model="confirm" name="confirm-password" type="password" autocomplete="new-password" maxlength="256" required />
                </label>
                <p v-if="error" class="account-message account-error" role="alert">{{ error }}</p>
                <p v-if="feedback" class="account-message" role="status">{{ t(feedback) }}</p>
                <button class="account-submit" type="submit" :disabled="busy">
                  <span v-if="pending === 'submit'" class="account-spinner" aria-hidden="true" />
                  {{ t(pending === "submit" ? "ui.loadingShort" : action) }}
                </button>
              </form>

              <div :inert="busy" class="account-links">
                <template v-if="mode === 'login'">
                  <RouterLink :to="location('register')">{{ t("auth.register") }}</RouterLink>
                  <RouterLink :to="location('reset')">{{ t("auth.forgot") }}</RouterLink>
                </template>
                <template v-else>
                  <RouterLink :to="location('login')">{{ t("auth.back") }}</RouterLink>
                  <RouterLink v-if="mode === 'change'" :to="location('reset')">{{ t("auth.forgot") }}</RouterLink>
                </template>
              </div>
            </section>
          </div>
        </Transition>
      </div>
    </main>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(#f9fbf431, #eff6ee38),
    var(--auth-page-image) center / cover no-repeat, var(--color-page);
}

.auth-page__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 22px clamp(16px, 5vw, 80px);
}

.auth-page__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px 20px 32px;
}

.auth-stage {
  display: grid;
  width: min(100%, 880px);
  perspective: 1500px;
}

.auth-panel {
  grid-area: 1 / 1;
  align-self: center;
  backface-visibility: hidden;
  display: grid;
  grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
  border: 1px solid var(--color-border);
  border-radius: 24px;
  background: var(--color-surface);
  box-shadow: 0 18px 54px color-mix(in srgb, var(--color-ink) 11%, transparent);
}

.auth-panel__art {
  border-radius: 23px 0 0 23px;
  background: var(--color-soft) var(--auth-card-image) center / cover no-repeat;
}

.account-card {
  min-width: 0;
  line-height: 1.45;
  padding: clamp(24px, 4vw, 38px);
  align-self: center;
}

.account-heading { margin-bottom: 20px; }
.account-heading h1 { font-size: clamp(22px, 4vw, 28px); margin: 0 0 5px; }
.account-heading p { color: var(--color-muted); font-size: 14px; margin: 0; }

.account-fields { display: grid; gap: 12px; }
.account-fields--registration { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.account-fields--registration :is(.account-span, .account-message, .account-submit) { grid-column: 1 / -1; }
.account-fields label { display: grid; min-width: 0; gap: 6px; font-size: 14px; font-weight: 600; }

.account-fields input {
  width: 100%;
  min-height: 44px;
  padding: 9px 12px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-page);
  color: var(--color-ink);
  font: inherit;
  font-size: 16px;
  font-weight: 400;
}

.account-fields input:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 1px; }
.account-email { grid-template-columns: minmax(0, 1fr) auto; align-items: end; margin-bottom: 14px; }

.account-submit, .account-secondary {
  min-height: 44px;
  padding: 8px 12px;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font: inherit;
  transition: background-color 160ms ease, box-shadow 160ms ease, opacity 160ms ease;
  font-weight: 600;
}

.account-submit { margin-top: 4px; background: var(--color-primary); color: white; }
.account-submit:hover { background: var(--color-primary-hover); }
.account-secondary { min-width: 8.25rem; background: var(--color-soft); color: var(--color-primary-hover); }
.account-fields button:disabled { opacity: .65; cursor: wait; }
.account-links { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
.account-links a { color: var(--color-primary-hover); font-size: 14px; }
.account-links a:hover { text-decoration: underline; text-underline-offset: 3px; }

@media (max-width: 767px) {
  .auth-page__header { padding: 14px 16px; }
  .auth-page__main { padding: 10px 14px 24px; }
  .auth-stage { max-width: 460px; }
  .auth-panel { grid-template-columns: minmax(0, 1fr); border-radius: 18px; }
  .auth-panel__art { min-height: 105px; border-radius: 17px 17px 0 0; background-position: center 54%; }
  .account-card { padding: 20px; }
  .account-heading { margin-bottom: 16px; }
  .account-secondary { min-width: 0; }
}

@media (max-height: 680px) and (max-width: 767px) {
  .auth-panel__art { min-height: 70px; }
}

.account-message { margin: 0; color: var(--color-primary-hover); font-size: 14px; }
.account-error { color: #b42318; }

.account-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: account-spin 650ms linear infinite;
}

.account-flip-leave-active {
  pointer-events: none;
  transition: transform 175ms cubic-bezier(.55, .1, .8, .45);
}

.account-flip-enter-active {
  transition: transform 225ms cubic-bezier(.2, .65, .3, 1) 175ms;
}

.account-flip-enter-from { transform: rotateY(90deg); }
.account-flip-leave-to { transform: rotateY(-90deg); }

@keyframes account-spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .account-spinner { animation: none; }
  .account-flip-enter-active, .account-flip-leave-active { transition: none; }
  .account-flip-enter-from, .account-flip-leave-to { transform: none; }
  .account-submit, .account-secondary { transition: none; }
}
</style>
