<script setup>
import { computed, ref } from "vue";
import { planningTasks, planningTitle, workflowCards } from "../data/planningTasks";
import { usePlatformState } from "../composables/usePlatformState";

import TaskSectionForm from "../components/TaskSectionForm.vue";
import FuelPlanningView from "./FuelPlanningView.vue";
import LaunchDayPlanningView from "./LaunchDayPlanningView.vue";
import GenericPlanningCalendarView from "./GenericPlanningCalendarView.vue";
import { editableTaskFlows, provideTaskPlanningState } from "../composables/usePlanningPageState";

const props = defineProps({ taskId: String, flowId: String });
const task = planningTasks.value.find(item => item.id === props.taskId);
const section = workflowCards.find(item => item.id === props.flowId);
provideTaskPlanningState(task, props.flowId);
const usesCalendar = editableTaskFlows.has(props.flowId);
const storageKey = `screen-vue-task-note:${props.taskId}:${props.flowId}`;
const note = ref(localStorage.getItem(storageKey) || "");
const hadSavedNote = Boolean(note.value);
const { currentUser, fuelPlanningPacket, genericPlanningPackets, showToast } = usePlatformState();

const engineerOverview = computed(() => currentUser.value?.role === "engineer" && props.flowId !== "fuel");

const commanderView = computed(() => currentUser.value?.role === "commander");
const pageTitle = computed(() => planningTitle(section, currentUser.value?.role));

const archivedPlans = computed(() => {
  if (props.taskId !== "existing" || !commanderView.value) return [];
  const group = currentUser.value.gasType;
  const packet = props.flowId === "fuel" ? fuelPlanningPacket.value : genericPlanningPackets.value[props.flowId];
  const records = packet?.gasPackets?.[group];
  return props.flowId === "launch" ? records?.scheduleRows || [] : records?.calendarPlans || [];
});

function save() {
  try {
    localStorage.setItem(storageKey, note.value);
    showToast("专项记录已保存");
  } catch {
    showToast("保存失败，请检查浏览器存储空间后重试");
  }
}
</script>

<template>
  <div class="panel-head">
    <strong>{{ task.name }} · {{ pageTitle }}</strong>
    <RouterLink :to="{ name: 'planning', query: { task: task.id } }">返回任务列表</RouterLink>
  </div>
  <FuelPlanningView v-if="currentUser?.role === 'engineer' && flowId === 'fuel'" />
  <LaunchDayPlanningView v-else-if="engineerOverview && flowId === 'launch'" />
  <GenericPlanningCalendarView v-else-if="engineerOverview || usesCalendar" :flow-id="flowId" />
  <div v-else :class="commanderView ? 'fuel-page-stack' : 'task-section'">
    <div class="topbar">
      <div><h1>{{ pageTitle }}</h1>
        <div class="muted">当前身份：{{ currentUser?.roleLabel }}<template v-if="commanderView"> / 业务组：{{ currentUser.gasTypeLabel?.slice(-1) }}</template></div></div>
    </div>
    <TaskSectionForm :commander-view="commanderView" :task="task" :flow-id="flowId" />
  </div>
  <details v-if="archivedPlans.length" class="panel">
    <summary>历史计划（{{ archivedPlans.length }} 项）</summary>
    <div v-for="record in archivedPlans" :key="record.id" class="summary-line">
      <strong>{{ record.name || record.title }}</strong><span>{{ record.timeRange || [record.startDate, record.endDate].filter(Boolean).join(" 至 ") }}</span>
    </div>
  </details>
  <details v-if="currentUser?.role !== 'engineer' && (!commanderView || hadSavedNote)" class="panel">
    <summary>专项记录</summary>
    <form @submit.prevent="save">
      <label class="field">专项记录<textarea v-model="note" class="task-note" rows="6"></textarea></label>
      <button class="button" type="submit">保存记录</button>
    </form>
  </details>
</template>
