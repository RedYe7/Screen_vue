<script setup>
import { reactive, ref, watch } from "vue";
import { addPlanningTask } from "../data/planningTasks";

defineProps({ roleLabel: String, engineer: Boolean });
const emit = defineEmits(["cancel", "created"]);
const today = new Date().toLocaleDateString("sv-SE");
const draft = reactive({
  name: "", code: "", model: "", type: "单次任务",
  startDate: today, endDate: today, template: "专项介质测算报文模板 / v1.0"
});
const error = ref("");
const columns = ["需求量", "生产量", "保障量", "库存量"];
const media = ["介质A", "介质B", "介质C", "介质D"];

// Two synthetic input rows per medium, in the same column order as the preview.
const exampleBatches = [
  [[1, 2, 3, 4], [2, 1, 0, 1]],
  [[2, 1, 4, 3], [1, 0, 2, 1]],
  [[3, 4, 1, 2], [0, 2, 1, 1]],
  [[4, 3, 2, 1], [1, 1, 2, 0]]
];
const preview = ref(null);
const taskForm = ref(null);
const imported = ref(false);

function loadPlanInfo() {
  Object.assign(draft, {
    name: "示例任务计划", code: "DEMO-PLAN-001", model: "示例型号",
    type: "单次任务", startDate: today, endDate: today
  });
  imported.value = true;
}

watch(draft, () => {
  preview.value = null;
  error.value = "";
});

function calculatePreview() {
  if (!taskForm.value.reportValidity()) return;
  preview.value = exampleBatches.map(batches =>
    columns.map((_, column) => batches.reduce((sum, row) => sum + row[column], 0))
  );
}

function confirmTask() {
  if (draft.endDate < draft.startDate) {
    error.value = "任务结束时间不能早于开始时间";
    return;
  }
  try {
    const { code, name, ...details } = draft;
    emit("created", addPlanningTask(code, name, details));
  } catch (cause) {
    error.value = cause.message;
  }
}
</script>

<template>
  <form ref="taskForm" class="new-task" aria-label="新增任务" @submit.prevent="confirmTask">
    <section class="input-panel">
      <div class="panel-head"><h3>任务信息输入</h3><span class="chip">{{ roleLabel }}</span></div>
      <div class="task-fields">
        <label class="field">任务名称<input v-model.trim="draft.name" required></label>
        <label class="field">任务代号<input v-model.trim="draft.code" required></label>
        <label class="field">HJ 型号<input v-model.trim="draft.model"></label>
        <label class="field">任务类型<select v-model="draft.type"><option>单次任务</option><option>并行任务</option></select></label>
        <label class="field">任务开始时间<input v-model="draft.startDate" type="date" required></label>
        <label class="field">任务结束时间<input v-model="draft.endDate" type="date" :min="draft.startDate" required></label>
        <label class="field">报文模板<select v-model="draft.template"><option>专项介质测算报文模板 / v1.0</option></select></label>
      </div>
      <div class="button-row preview-action">
        <button v-if="engineer" class="ghost" type="button" @click="loadPlanInfo">从任务信息系统获取任务计划信息</button>
        <button class="button" type="button" @click="calculatePreview">{{ engineer ? "数据测算" : "演示测算" }}</button>
      </div>
      <p v-if="imported" class="muted" role="status">已载入本地示例计划，可修改后保存。</p>
    </section>
    <section class="input-panel">
      <div class="panel-head"><h3>专项介质数据测算结果</h3><span class="chip" role="status">{{ preview ? "已测算 · 演示" : "未测算" }}</span></div>
      <p class="muted">演示值为两组虚构样本的逐列合计，与型号、任务日期及实际用量无关。</p>
      <table v-table-layout aria-label="专项介质数据预览">
        <thead><tr><th scope="col">介质类型</th><th scope="col">任务场景</th><th v-for="col in columns" :key="col" scope="col">{{ col }}</th></tr></thead>
        <tbody><tr v-for="(medium, row) in media" :key="medium">
          <th scope="row">{{ medium }}</th><td>{{ draft.type }}</td><td v-for="(col, column) in columns" :key="col">{{ preview?.[row]?.[column] ?? "—" }}</td>
        </tr></tbody>
      </table>
    </section>
    <div class="form-actions">
      <span v-if="error" class="field-error" role="alert">{{ error }}</span>
      <button class="ghost" type="button" @click="emit('cancel')">取消</button>
      <button class="button" type="submit">确认新增</button>
    </div>
  </form>
</template>

<style scoped>
.new-task { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin: 16px 0; }
.input-panel { min-width: 0; padding: 20px; border: 1px solid var(--ui-border); background: var(--ui-bg-card); }
.input-panel .panel-head { margin-bottom: 16px; }
.task-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.task-fields .field { min-width: 0; }
.task-fields :is(input, select) { width: 100%; }
.preview-action { margin-top: 16px; }
.form-actions { grid-column: 1 / -1; display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
@media (max-width: 1250px) { .new-task { grid-template-columns: 1fr; } }
@media (max-width: 600px) { .task-fields { grid-template-columns: 1fr; } .input-panel { padding: 12px; } }
</style>
