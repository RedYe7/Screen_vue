<script setup>
const emit = defineEmits(["toggle-sidebar"]);
const paths = {
  overview: "M3 10l9-7 9 7v10h-6v-6H9v6H3z",
  plan: "M4 4h6v5H4z M14 15h6v5h-6z M7 9v8h7 M14 6h6 M14 9h4",
  monitor: "M3 6h18v15H3z M3 10h18 M7 3v5 M17 3v5 M7 14h3 M14 17h3",
  assess: "M3 3v18h18 M7 17v-5 M12 17V8 M17 17V5",
  query: "M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z",
  rules: "M6 3h14v18H6z M3 7h4 M3 12h4 M3 17h4 M10 8h6 M10 13h6"
};
const items = [
  { label: "首页总览", sub: "Overview", to: "/overview", icon: "overview" },
  { label: "流程自主规划", sub: "Plan", to: "/planning", icon: "plan" },
  { label: "日程规划", sub: "Schedule", to: "/monitoring", icon: "monitor" },
  { label: "流程智能评估", sub: "Assess", to: "/evaluation", icon: "assess" },
  { label: "流程智能查询", sub: "Search", to: "/query", icon: "query" },
  { label: "工作规则管理", sub: "Rules", to: "/rules", icon: "rules" }
];
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-brand">
      <button id="collapse-sidebar" type="button" class="sidebar-toggle" aria-controls="platform-sidebar"
        aria-expanded="true" aria-label="收起导航" @click="emit('toggle-sidebar')"></button>
      <small class="sidebar-brand-kicker">智能流程辅助管理平台</small>
      <strong class="sidebar-brand-title">智能流程辅助管理</strong>
      <div class="sidebar-brand-subtitle">配置项设计界面</div>
    </div>

    <nav class="sidebar-menu">
      <RouterLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        class="nav-primary"
        active-class="active"
      >
        <svg class="platform-nav-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[item.icon]" /></svg>
        <span class="nav-copy">
          <strong>{{ item.label }}</strong>
          <small>{{ item.sub }}</small>
        </span>
      </RouterLink>
    </nav>
  </aside>
</template>
