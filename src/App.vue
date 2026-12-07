<script setup>
import { computed, nextTick, ref } from "vue";
import { useRoute } from "vue-router";
import SidebarNav from "./components/SidebarNav.vue";
import TopStatusBar from "./components/TopStatusBar.vue";
import AssistantPanel from "./components/AssistantPanel.vue";
import ToastHost from "./components/ToastHost.vue";

const route = useRoute();
const sidebarHidden = ref(localStorage.getItem("screen-vue-sidebar-hidden") === "true");

async function toggleSidebar() {
  sidebarHidden.value = !sidebarHidden.value;
  localStorage.setItem("screen-vue-sidebar-hidden", String(sidebarHidden.value));
  await nextTick();
  document.getElementById(sidebarHidden.value ? "expand-sidebar" : "collapse-sidebar")?.focus({ preventScroll: true });
}
const hideChrome = computed(() => Boolean(route.meta.hideChrome));
</script>

<template>
  <template v-if="hideChrome">
    <RouterView />
    <ToastHost />
  </template>
  <div v-else class="app-shell" :class="{ 'sidebar-hidden': sidebarHidden }">
    <SidebarNav v-show="!sidebarHidden" id="platform-sidebar" @toggle-sidebar="toggleSidebar" />
    <div class="shell-main">
      <TopStatusBar :sidebar-hidden="sidebarHidden" @toggle-sidebar="toggleSidebar" />
      <main class="page view-host">
        <RouterView />
      </main>
    </div>
    <AssistantPanel />
    <ToastHost />
  </div>
</template>
