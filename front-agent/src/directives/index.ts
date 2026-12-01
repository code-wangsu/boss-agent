import type { App, ObjectDirective } from "vue";
const focus: ObjectDirective<HTMLElement> = {
  mounted(el) {
    (el.matches("input,textarea")
      ? el
      : el.querySelector<HTMLElement>("input,textarea")
    )?.focus();
  },
};
const dialogCleanup = new WeakMap<HTMLElement, () => void>();
const dialogFocus: ObjectDirective<HTMLElement> = {
  mounted(el) {
    const previous = document.activeElement as HTMLElement | null;
    el.tabIndex = -1;
    const focusables = () =>
      Array.from(
        el.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ),
      );
    (focusables()[0] ?? el).focus();
    function trap(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      const nodes = focusables();
      const first = nodes[0],
        last = nodes.at(-1);
      if (!first) {
        event.preventDefault();
        el.focus();
      } else if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === el)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    el.addEventListener("keydown", trap);
    dialogCleanup.set(el, () => {
      el.removeEventListener("keydown", trap);
      if (previous?.isConnected) previous.focus();
    });
  },
  unmounted(el) {
    dialogCleanup.get(el)?.();
    dialogCleanup.delete(el);
  },
};
export function registerDirectives(app: App) {
  app.directive("focus", focus);
  app.directive("dialog-focus", dialogFocus);
}
