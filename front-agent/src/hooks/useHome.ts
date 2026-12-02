import { ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useSession } from "./useSession";
import { signOut } from "../utils/authApi";
import type { Product } from "../types";

export function useHome(base: string) {
  const router = useRouter();
  const route = useRoute();
  const { session, logout } = useSession();
  const selectedProduct = ref<Product | null>(null);

  function openLogin(redirect = route.fullPath) {
    void router.push({ path: base + "/login", query: { redirect } });
  }

  function consult() {
    if (session.value && session.value.expiresAt > Date.now()) {
      void router.push(base + "/advisor");
    } else {
      logout();
      openLogin(base + "/advisor");
    }
  }

  function logoutAccount() {
    const accessToken = session.value?.accessToken;
    logout();
    void router.replace(base + "/login");

    if (accessToken) void signOut(accessToken).catch(() => {
      // Local sign-out is already complete.
    });
  }

  return { session, logout: logoutAccount, openLogin, selectedProduct, consult };
}
