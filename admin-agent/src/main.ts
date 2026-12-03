import { createApp } from "vue";
import ElementPlus from "element-plus";
import "element-plus/dist/index.css";
import App from "./App.vue";
import { pinia } from "./stores";
import { useAppStore } from "./stores/app";
import { router } from "./router";
import "./styles/index.scss";

const app = createApp(App);

app.use(pinia);
useAppStore(pinia);
app.use(ElementPlus);
app.use(router);
app.mount("#app");
