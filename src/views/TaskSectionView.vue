<script setup>
import { ref } from "vue";
import { planningTasks, workflowCards } from "../data/planningTasks";
import { usePlatformState } from "../composables/usePlatformState";

import FuelPlanningView from "./FuelPlanningView.vue";
import LaunchDayPlanningView from "./LaunchDayPlanningView.vue";
import GenericPlanningCalendarView from "./GenericPlanningCalendarView.vue";
import { editableTaskFlows, provideTaskPlanningState } from "../composables/usePlanningPageState";

const props = defineProps({ taskId: String, flowId: String });
const task = planningTasks.value.find(item => item.id === props.taskId);
const section = workflowCards.find(item => item.id === props.flowId);
provideTaskPlanningState(task, props.flowId);
const preview = !editableTaskFlows.has(props.flowId);
const storageKey = `screen-vue-task-note:${props.taskId}:${props.flowId}`;
const note = ref(localStorage.getItem(storageKey) || "");
const { showToast } = usePlatformState();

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
  <div class="task-section">
    <div class="panel-head">
      <h1>{{ task.name }} · {{ section.title }}</h1>
      <RouterLink :to="{ name: 'planning', query: { task: task.id } }">返回任务列表</RouterLink>
    </div>
    <p v-if="preview" class="muted">只读预览 · 可在下方保存本任务的专项备注。</p>
    <div :inert="preview">
      <FuelPlanningView v-if="flowId === 'fuel'" />
      <LaunchDayPlanningView v-else-if="flowId === 'launch'" />
      <GenericPlanningCalendarView v-else :flow-id="flowId" />
    </div>
    <details class="panel">
      <summary>专项记录</summary>
      <form @submit.prevent="save">
      <label class="field">专项记录<textarea v-model="note" class="task-note" rows="6"></textarea></label>
      <button class="button" type="submit">保存记录</button>
      </form>
    </details>
  </div>
</template>
