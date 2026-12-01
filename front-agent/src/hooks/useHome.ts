import { ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useSession } from "./useSession";
import type { Product } from "../types";
export function useHome(base: string) {
  const router = useRouter(),
    route = useRoute(),
    { session, login, logout } = useSession();
  const authOpen = ref(Boolean(route.query.redirect)),
    selectedProduct = ref<Product | null>(null);
  const destination = ref(
    typeof route.query.redirect === "string" ? route.query.redirect : "",
  );
  function consult() {
    if (session.value) void router.push(base + "/advisor");
    else {
      destination.value = base + "/advisor";
      authOpen.value = true;
    }
  }
  function authenticated() {
    login();
    authOpen.value = false;
    const next = destination.value;
    destination.value = "";
    if (
      next &&
      (next === base + "/advisor" || next.startsWith(base + "/apply?"))
    )
      void router.push(next);
    else void router.replace(base || "/");
  }
  return { session, logout, authOpen, selectedProduct, consult, authenticated };
}
