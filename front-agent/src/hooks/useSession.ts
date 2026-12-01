import { storeToRefs } from "pinia";
import { useSessionStore } from "../stores/session";
export function useSession() {
  const store = useSessionStore();
  const { session } = storeToRefs(store);
  return { session, login: () => store.login(), logout: store.logout };
}
