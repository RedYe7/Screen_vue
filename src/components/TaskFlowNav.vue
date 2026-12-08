<script setup>
import { usePlatformState } from "../composables/usePlatformState";
import { planningTitle, workflowCards } from "../data/planningTasks";

const { currentUser } = usePlatformState();
defineProps({ task: { type: Object, required: true } });
const paths = {
  fuel: "M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12Z M8 14a4 4 0 0 0 4 4",
  mission: "M6 4h12v16H6z M9 8h6 M9 12h6 M9 16h4",
  launch: "M3 6h18v15H3z M3 10h18 M7 3v5 M17 3v5 M8 15l2 2 5-4",
  repair: "M14 5a5 5 0 0 0-6 6l-5 5a2.8 2.8 0 0 0 4 4l5-5a5 5 0 0 0 7-6l-3 3-4-4 3-3Z",
  maintenance: "M4 9a8 8 0 1 1 0 7 M4 4v5h5 M12 7v5l3 2",
  custom: "M3 4h7v6H3z M14 14h7v6h-7z M6 10v7h8 M15 6h6 M18 3v6"
};
</script>

<template>
  <nav class="flow-nav" :aria-label="task.name + '专项入口'">
    <div class="flow-grid">
      <RouterLink v-for="card in workflowCards" :key="card.id" class="flow-link"
        :to="{ name: 'task-section', params: { taskId: task.id, flowId: card.id } }">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[card.id]" /></svg>
        <span>{{ planningTitle(card, currentUser?.role) }}</span>
        <svg class="flow-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
          stroke-width="1.5" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
      </RouterLink>
    </div>
  </nav>
</template>

<style scoped>
.flow-nav { container-type: inline-size; }
.flow-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); column-gap: 20px; }
#app .flow-link {
  display: grid; grid-template-columns: 20px minmax(0,1fr) 16px; gap: 12px;
  align-items: center; min-height: 56px; padding: 8px;
  border-bottom: 1px solid var(--ui-divider); color: var(--ui-text-primary);
  font-size: 16px; line-height: 24px; text-align: left; overflow-wrap: anywhere;
}
.flow-link svg { color: var(--ui-text-secondary); }
#app .flow-link:is(:hover,:focus-visible) { background: var(--ui-menu-interactive-bg); color: white; }
.flow-link:is(:hover,:focus-visible) svg { color: var(--ui-brand-cyan); }
@container (max-width: 530px) { .flow-grid { grid-template-columns: 1fr; } }
@container (max-width: 200px) { #app .flow-link { gap: 5px; padding-inline: 2px; } }
</style>
