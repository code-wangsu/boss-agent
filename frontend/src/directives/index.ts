import type { App, ObjectDirective } from 'vue';
const focus: ObjectDirective<HTMLElement> = { mounted(el) { (el.matches('input,textarea') ? el : el.querySelector<HTMLElement>('input,textarea'))?.focus(); } };
export function registerDirectives(app: App) { app.directive('focus', focus); }
