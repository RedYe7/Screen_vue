<script setup>
import FlowPlanTemplate from "../components/FlowPlanTemplate.vue";
import { computed } from "vue";
import { usePlatformState } from "../composables/usePlatformState";
import { workflowCards } from "../data/planningTasks";

const props = defineProps({ task: { type: Object, required: true } });
defineEmits(["close", "open-flow"]);
const { currentUser, fuelPlanningPacket, genericPlanningPackets } = usePlatformState();
const gases = { oxygen: "介质A", hydrogen: "介质B", nitrogen: "介质C", helium: "介质D" };

function read(key) {
  return JSON.parse(localStorage.getItem(key) || "null");
}

const sections = computed(() => {
  const id = props.task.id;
  const user = currentUser.value;
  const report = id === "existing" ? fuelPlanningPacket.value : read(`screen-vue-task-report:${id}`);
  return workflowCards.map(card => {
    const draft = read(`screen-vue-section-draft:${id}:${card.id}`);
    const groups = [];
    for (const [gas, label] of Object.entries(gases)) {
      if (user?.role !== "engineer" && user?.gasType !== gas) continue;
      let packet;
      if (card.id === "fuel") packet = report?.gasPackets?.[gas];
      else if (id === "existing") packet = genericPlanningPackets.value[card.id]?.gasPackets?.[gas];
      else packet = read(`screen-vue-task-calendar:${id}:${card.id}:${gas}`);
      const names = [];
      for (const plan of packet?.calendarPlans || []) {
        const items = (plan.workDays || []).map(work => work.actionLabel).filter(Boolean);
        names.push(...(items.length ? items : [plan.name]));
      }
      for (const row of packet?.scheduleRows || []) names.push(row.title || row.action);
      for (const row of draft?.businessPlans?.[gas]?.rows || []) names.push(row.title);
      if (names.length) groups.push({ gas, label, names });
    }
    return { card, title: card.title.replace(/规划$/, "计划"), groups };
  });
});
</script>

<template>
  <aside class="plan-list-panel" aria-labelledby="plan-list-title" @keydown.esc.stop="$emit('close')">
      <header>
        <div><h2 id="plan-list-title">计划清单</h2><small>{{ task.name }} · {{ task.code }}</small></div>
        <button type="button" @click="$emit('close')">关闭</button>
      </header>
      <div class="plan-list-scroll">
        <div class="list-heading">名称</div>
        <section v-for="section in sections" :key="section.card.id" class="plan-section">
          <FlowPlanTemplate :flow-id="section.card.id" :task-id="task.id" :calendar-groups="section.groups" navigable @open="$emit('open-flow', section.card)" />
          <details v-if="section.groups.length">
            <summary>已保存的工作项</summary>
          <div v-for="group in section.groups" :key="group.gas" class="item-group">
            <h4 v-if="currentUser?.role === 'engineer'">{{ group.label }}</h4>
            <ul :aria-label="section.title + ' · ' + group.label">
              <li v-for="(name, i) in group.names" :key="i">{{ name }}</li>
            </ul>
          </div>
          </details>
        </section>
      </div>
  </aside>
</template>

<style scoped>
.plan-list-panel { min-width: 0; padding: 1rem; border: 1px solid var(--ui-border); background: var(--ui-bg-panel); }
header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; gap: 1rem; }
h2 { margin: 0 0 .25rem; }
small, .empty { color: #a6b9d3; }
.plan-list-scroll { max-height: 60vh; overflow: auto; border: 1px solid #324867; }
.list-heading { position: sticky; top: 0; z-index: 1; background: #192d51; color: #a6c5e9; padding: .45rem; text-align: center; }
.plan-section h3 { margin: 0; background: #253d61; border-left: 3px solid #65c6e5; }
.plan-section h3 button { display: block; width: 100%; padding: .55rem .75rem; text-align: left; color: #edf5ff; font-size: 1rem; font-weight: 650; background: transparent; border: 0; cursor: pointer; }
.plan-section h3 button:hover { text-decoration: underline; }
.item-group h4 { margin: 0; padding: .45rem 1.5rem; color: #b5cee9; font-size: .9rem; background: #182d49; }
.item-group ul { list-style: none; margin: 0 0 0 1.5rem; padding: 0; border-left: 1px solid #37516e; }
.item-group h4 + ul { margin-left: 2.5rem; }
.item-group li { position: relative; padding: .4rem 1rem; border-bottom: 1px solid #283c56; overflow-wrap: anywhere; }
.item-group li::before { content: ""; position: absolute; left: 0; top: 50%; width: .55rem; border-top: 1px solid #37516e; }
.plan-section .empty { margin: 0; padding: .45rem 1.5rem; font-size: .85rem; }
</style>
