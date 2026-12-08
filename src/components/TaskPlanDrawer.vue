<script setup>
import { computed } from "vue";
import { usePlatformState } from "../composables/usePlatformState";
import { planningTitle, workflowCards } from "../data/planningTasks";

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
    return { card, title: planningTitle(card, user?.role), groups };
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
        <table aria-label="计划清单">
          <thead><tr><th scope="col">名称</th></tr></thead>
          <tbody v-for="section in sections" :key="section.card.id">
            <tr><th scope="rowgroup" class="flow"><button type="button" @click="$emit('open-flow', section.card)">{{ section.title }}</button></th></tr>
            <template v-for="group in section.groups" :key="group.gas">
              <tr><th class="group">{{ group.label }}</th></tr>
              <tr v-for="(name, i) in group.names" :key="i"><td>{{ name }}</td></tr>
            </template>
            <tr v-if="!section.groups.length"><td class="empty">暂无计划</td></tr>
          </tbody>
        </table>
      </div>
  </aside>
</template>

<style scoped>
.plan-list-panel { min-width: 0; padding: 1rem; border: 1px solid var(--ui-border); background: var(--ui-bg-panel); }
header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; gap: 1rem; }
h2 { margin: 0 0 .25rem; }
small, .empty { color: #a6b9d3; }
.plan-list-scroll { max-height: 60vh; overflow: auto; border: 1px solid #324867; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: .55rem .75rem; border-bottom: 1px solid #314460; text-align: left; overflow-wrap: anywhere; }
thead th { position: sticky; top: 0; background: #243c66; text-align: center; }
.flow { background: #203553; }
.flow button { background: transparent; color: inherit; font: inherit; padding: 0; border: 0; text-align: left; cursor: pointer; }
.flow button:hover { text-decoration: underline; }
.group { padding-left: 1.75rem; }
td { padding-left: 2.75rem; }
</style>
