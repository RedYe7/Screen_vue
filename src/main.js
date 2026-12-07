import { createApp } from "vue";
import { tableLayout } from "./directives/tableLayout";
import App from "./App.vue";
import { router } from "./router";
import "./assets/styles.css";
import "./assets/platform-theme.css";

createApp(App).use(router).directive("table-layout", tableLayout).mount("#app");
