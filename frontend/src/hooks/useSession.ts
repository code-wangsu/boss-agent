import { ref, readonly } from 'vue';
import { readSession, saveSession, clearSession, DEFAULT_SESSION } from '../utils/auth';
const session = ref(readSession());
export function useSession() {
 function login() { saveSession(DEFAULT_SESSION); session.value = DEFAULT_SESSION; }
 function logout() { clearSession(); session.value = null; }
 return { session: readonly(session), login, logout };
}
