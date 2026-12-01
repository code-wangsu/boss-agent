import { createApp } from 'vue';
import App from './App.vue';
import { router } from './routes';
import { registerDirectives } from './directives';
import './styles/base.css';
const app = createApp(App); registerDirectives(app); app.use(router); app.mount('#root');
