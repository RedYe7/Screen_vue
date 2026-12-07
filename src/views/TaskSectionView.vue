<script setup>
import { computed, ref } from "vue";
import { planningTasks, workflowCards } from "../data/planningTasks";
import { usePlatformState } from "../composables/usePlatformState";

const props = defineProps({ taskId: String, flowId: String });
const task = computed(() => planningTasks.value.find(item => item.id === props.taskId));
const section = computed(() => workflowCards.find(item => item.id === props.flowId));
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
  <section v-if="task && section" class="panel">
    <div class="panel-head">
      <h1>{{ task.name }} · {{ section.title }}</h1>
      <RouterLink :to="{ name: 'planning', query: { task: task.id } }">返回任务列表</RouterLink>
    </div>
    <form @submit.prevent="save">
      <label class="field">专项记录<textarea v-model="note" class="task-note" rows="6"></textarea></label>
      <button class="button" type="submit">保存记录</button>
    </form>
  </section>
</template>
