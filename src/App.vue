<script setup>
import { computed, nextTick, ref } from "vue";
import { useRoute } from "vue-router";
import { workflowCards } from "./data/planningTasks";
import SidebarNav from "./components/SidebarNav.vue";
import TopStatusBar from "./components/TopStatusBar.vue";
import AssistantPanel from "./components/AssistantPanel.vue";
import ToastHost from "./components/ToastHost.vue";

import { usePlatformState } from "./composables/usePlatformState";

const route = useRoute();
const { assistantOpen } = usePlatformState();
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
  <TopStatusBar />
  <template v-if="hideChrome">
    <RouterView />
    <ToastHost />
  </template>
  <div v-else class="app-shell" :class="{ 'sidebar-hidden': sidebarHidden }">
    <SidebarNav v-show="!sidebarHidden" id="platform-sidebar" @toggle-sidebar="toggleSidebar" />
    <div class="shell-main">
      <div class="workspace-tools">
        <button v-if="sidebarHidden" id="expand-sidebar" type="button" class="sidebar-toggle" aria-label="展开导航"
          aria-expanded="false" aria-controls="platform-sidebar" @click="toggleSidebar"></button>
        <button type="button" class="ghost small" :aria-expanded="assistantOpen" @click="assistantOpen = !assistantOpen">{{ assistantOpen ? "关闭助手" : "打开助手" }}</button>
      </div>
      <main class="page view-host">
        <div v-if="route.name === 'monitoring'" class="topbar">
          <div><h1>日程规划</h1><div class="muted">按介质系统汇总展示从专项介质筹措到装备维修等全部规划流程，并支持按天查看工作安排、冲突记录和工作详情。</div></div>
        </div>
        <div v-if="route.path.startsWith('/planning/') && route.query.task === 'existing'" class="panel-head">
          <strong>已有任务 · {{ workflowCards.find(card => card.to === route.path)?.title }}</strong>
          <RouterLink :to="{ name: 'planning', query: { task: 'existing' } }">返回任务列表</RouterLink>
        </div>
        <RouterView :key="route.path" />
      </main>
    </div>
    <AssistantPanel />
    <ToastHost />
  </div>
</template>
