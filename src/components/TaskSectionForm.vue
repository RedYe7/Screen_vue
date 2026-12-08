<script setup>
import { reactive, ref } from "vue";
import { usePlatformState } from "../composables/usePlatformState";

const props = defineProps({
  task: { type: Object, required: true },
  flowId: { type: String, required: true }
});
const { showToast } = usePlatformState();
const storageKey = `screen-vue-section-draft:${props.task.id}:${props.flowId}`;
const quantities = ["需求量", "生产量", "保障量", "库存量"];
const draft = reactive({
  name: props.task.name, code: props.task.code, model: props.task.model || "",
  type: props.task.type || "单次任务", start: props.task.startDate || "",
  end: props.task.endDate || "", date: props.task.startDate || "", time: "",
  template: props.task.template || "专项介质测算报文模板 / v1.0",
  media: ["介质A", "介质B", "介质C", "介质D"].map(name => ({ name, values: quantities.map(() => "") })),
  work: ""
});
const error = ref("");
let readable = true;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) Object.assign(draft, JSON.parse(saved));
} catch {
  readable = false;
  error.value = "无法读取已保存的表单，请检查浏览器存储后刷新。";
}

function saveDraft() {
  if (!readable) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(draft));
    error.value = "";
    showToast("专项表单已保存");
  } catch {
    error.value = "保存失败，请检查浏览器存储后重试。";
  }
}
</script>

<template>
  <form class="manual-section" @submit.prevent="saveDraft">
    <section class="panel">
      <h3>{{ flowId === "launch" ? "任务日规划输入" : flowId === "mission" ? "任务工作信息" : "任务信息输入" }}</h3>
      <div class="fuel-form-grid">
        <label class="field">任务名称<input required v-model.trim="draft.name"></label>
        <label class="field">任务代号<input required v-model.trim="draft.code"></label>
        <label class="field">任务型号<input v-model.trim="draft.model"></label>
        <template v-if="flowId === 'launch'">
          <label class="field">任务日<input type="date" v-model="draft.date"></label>
          <label class="field">当天任务时间<input type="time" v-model="draft.time"></label>
        </template>
        <template v-else>
          <label class="field">任务类型<select v-model="draft.type"><option>单次任务</option><option>并行任务</option></select></label>
          <label class="field">任务开始时间<input type="date" v-model="draft.start"></label>
          <label class="field">任务结束时间<input type="date" :min="draft.start" v-model="draft.end"></label>
        </template>
        <label v-if="flowId === 'fuel'" class="field">报文模板<input v-model.trim="draft.template"></label>
      </div>
    </section>
    <section v-if="flowId === 'fuel'" class="panel">
      <h3>专项介质数据</h3>
      <table v-table-layout aria-label="专项介质数据">
        <thead><tr><th scope="col">介质类型</th><th scope="col">任务场景</th><th v-for="col in quantities" :key="col" scope="col">{{ col }}</th></tr></thead>
        <tbody><tr v-for="medium in draft.media" :key="medium.name">
          <th scope="row">{{ medium.name }}</th><td>{{ draft.type }}</td>
          <td v-for="(col, index) in quantities" :key="col">
            <input type="number" min="0" step="any" v-model="medium.values[index]" :aria-label="medium.name + col">
          </td>
        </tr></tbody>
      </table>
    </section>
    <section v-else class="panel">
      <label class="field">{{ flowId === "launch" ? "任务日工作安排" : "工作内容" }}<textarea v-model="draft.work" rows="4"></textarea></label>
    </section>
    <div class="button-row">
      <button type="submit" class="button" :disabled="!readable">保存表单</button>
      <span v-if="error" role="alert">{{ error }}</span>
    </div>
  </form>
</template>

<style scoped>
.manual-section { display: grid; gap: 16px; margin-block: 16px; }
.manual-section :is(input, select, textarea) { width: 100%; min-width: 0; }
</style>
