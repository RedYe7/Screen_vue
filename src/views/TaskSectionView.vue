<script setup>
import { ref } from "vue";
import { planningTasks, workflowCards } from "../data/planningTasks";
import { usePlatformState } from "../composables/usePlatformState";

import TaskSectionForm from "../components/TaskSectionForm.vue";
import GenericPlanningCalendarView from "./GenericPlanningCalendarView.vue";
import { editableTaskFlows, provideTaskPlanningState } from "../composables/usePlanningPageState";

const props = defineProps({ taskId: String, flowId: String });
const task = planningTasks.value.find(item => item.id === props.taskId);
const section = workflowCards.find(item => item.id === props.flowId);
provideTaskPlanningState(task, props.flowId);
const usesCalendar = editableTaskFlows.has(props.flowId);
const storageKey = `screen-vue-task-note:${props.taskId}:${props.flowId}`;
const note = ref(localStorage.getItem(storageKey) || "");
const { currentUser, showToast } = usePlatformState();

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
      <strong>{{ task.name }} · {{ section.title }}</strong>
      <RouterLink :to="{ name: 'planning', query: { task: task.id } }">返回任务列表</RouterLink>
    </div>
    <GenericPlanningCalendarView v-if="usesCalendar" :flow-id="flowId" />
    <template v-else>
      <div class="topbar">
        <div><h1>{{ section.title }}</h1><div class="muted">当前身份：{{ currentUser?.roleLabel }}</div></div>
      </div>
      <TaskSectionForm :task="task" :flow-id="flowId" />
    </template>
    <details class="panel">
      <summary>专项记录</summary>
      <form @submit.prevent="save">
      <label class="field">专项记录<textarea v-model="note" class="task-note" rows="6"></textarea></label>
      <button class="button" type="submit">保存记录</button>
      </form>
    </details>
  </div>
</template>
