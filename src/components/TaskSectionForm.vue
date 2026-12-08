<script setup>
import { usePlanningPageState } from "../composables/usePlanningPageState";
import CommanderTaskPanels from "./CommanderTaskPanels.vue";
import { computed, reactive, ref } from "vue";
import { usePlatformState } from "../composables/usePlatformState";

const props = defineProps({
  commanderView: Boolean,
  task: { type: Object, required: true },
  flowId: { type: String, required: true }
});
const { currentUser, fuelPlanningPacket, globalKeyNodes, saveGlobalKeyNode, removeGlobalKeyNode, showToast } = usePlatformState();
const scopedState = usePlanningPageState();
const receipt = computed(() => {
  if (!props.commanderView || props.flowId !== "fuel") return null;
  const packet = props.task.id === "existing" ? fuelPlanningPacket.value : scopedState.fuelPlanningPacket.value;
  if (packet.status !== "dispatched" || !packet.gasPackets?.[currentUser.value.gasType]?.dispatched) {
    return { received: false, rows: [] };
  }
  const info = packet.taskInfo;
  return {
    received: true,
    rows: packet.reportRows.filter(row => row.gasType === currentUser.value.gasType),
    fields: { name: info.taskName, code: info.taskCode, type: info.taskType, start: info.startDate, end: info.endDate }
  };
});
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
const initialSnapshot = JSON.stringify(draft);
const savedDraft = ref(null);
const error = ref("");
let readable = true;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    savedDraft.value = JSON.parse(saved);
    Object.assign(draft, JSON.parse(saved));
  }
} catch {
  readable = false;
  error.value = "无法读取已保存的表单，请检查浏览器存储后刷新。";
}

function updateCommanderRecord(action, entry) {
  if (!readable) return;
  try {
    if (action === "deleteNote" && entry.isGlobal) {
      removeGlobalKeyNode(entry.id);
      error.value = "";
      showToast("全局关键节点已删除");
      return true;
    }
    if (action === "note") {
      const shared = globalKeyNodes.value.find(node => node.id === entry.id);
      if (shared) {
        saveGlobalKeyNode({ ...shared, title: entry.title, description: entry.description });
        error.value = "";
        showToast("全局关键节点已更新");
        return true;
      }
    }
    const record = JSON.parse(localStorage.getItem(storageKey) || initialSnapshot);
    if (action === "businessPlan") {
      record.businessPlans = { ...record.businessPlans, [currentUser.value.gasType]: entry };
      record.work = draft.work;
      if (props.flowId === "launch") Object.assign(record, { date: draft.date, time: draft.time, model: draft.model });
      if (props.flowId === "mission") record.start = draft.start;
    } else if (action === "note") {
      const notes = record.dateNotes || [];
      const index = notes.findIndex(node => node.id === entry.id);
      if (index < 0) notes.push(entry);
      else notes[index] = { ...notes[index], title: entry.title, description: entry.description };
      record.dateNotes = notes;
    } else if (action === "deleteNote") {
      record.dateNotes = (record.dateNotes || []).filter(node => node.id !== entry.id);
    } else if (action === "clear") {
      if (record.businessPlans) delete record.businessPlans[currentUser.value.gasType];
      record.work = "";
      record.confirmedBy = "";
      if (props.flowId === "launch") {
        Object.assign(record, { date: props.task.startDate || "", time: "", model: props.task.model || "" });
      }
    } else {
      record.work = draft.work;
      if (props.flowId === "launch") Object.assign(record, { date: draft.date, time: draft.time, model: draft.model });
      if (props.flowId === "mission") record.start = draft.start;
      record.confirmedBy = action === "confirm" ? currentUser.value.roleLabel : "";
    }
    localStorage.setItem(storageKey, JSON.stringify(record));
    savedDraft.value = record;
    if (action !== "note" && action !== "deleteNote") Object.assign(draft, record);
    error.value = "";
    showToast({ clear: "手工记录已清空", deleteNote: "节点已删除" }[action] || "已保存");
    return true;
  } catch {
    error.value = "保存失败，请检查浏览器存储后重试。";
    return false;
  }
}

function saveDraft() {
  if (!readable) return;
  try {
    const snapshot = JSON.stringify(draft);
    localStorage.setItem(storageKey, snapshot);
    savedDraft.value = JSON.parse(snapshot);
    error.value = "";
    showToast("专项表单已保存");
  } catch {
    error.value = "保存失败，请检查浏览器存储后重试。";
  }
}
</script>

<template>
  <CommanderTaskPanels v-if="commanderView" :flow-id="flowId" :draft="draft" :saved="savedDraft" :readable="readable" :error="error" :update-record="updateCommanderRecord" :receipt="receipt" />
  <template v-else>
  <form class="panel fuel-measure-layout manual-section" @submit.prevent="saveDraft">
    <section class="fuel-input-card">
      <div class="panel-head"><h3>{{ flowId === "launch" ? "任务日规划输入" : flowId === "mission" ? "任务工作信息" : "任务信息输入" }}</h3><span class="chip active">{{ currentUser?.roleLabel }}</span></div>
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
    <div class="button-row">
      <button type="submit" class="button" :disabled="!readable">保存表单</button>
      <span v-if="error" role="alert">{{ error }}</span>
    </div>
    </section>
    <section v-if="flowId === 'fuel'" class="fuel-result-card">
      <div class="panel-head"><h3>专项介质数据</h3><span class="chip">手工录入</span></div>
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
    <section v-else class="fuel-result-card">
      <div class="panel-head"><h3>{{ flowId === "launch" ? "任务日工作安排" : "任务工作安排" }}</h3></div>
      <label class="field">{{ flowId === "launch" ? "任务日工作安排" : "工作内容" }}<textarea v-model="draft.work" rows="4"></textarea></label>
    </section>

  </form>
  <section class="panel saved-section">
    <div class="panel-head"><h3>{{ flowId === "fuel" ? "各介质系统保存记录" : "专项表单保存记录" }}</h3></div>
    <div v-if="flowId === 'fuel'" class="fuel-return-grid">
      <article v-for="(medium, row) in draft.media" :key="medium.name" class="fuel-return-card">
        <div class="fuel-return-head"><strong>{{ medium.name }}系统</strong><span class="chip">{{ savedDraft ? "已保存" : "未保存" }}</span></div>
        <div v-for="(col, index) in quantities" :key="col" class="summary-line">
          <span>{{ col }}</span><strong>{{ savedDraft?.media?.[row]?.values?.[index] === "" ? "—" : savedDraft?.media?.[row]?.values?.[index] ?? "—" }}</strong>
        </div>
      </article>
    </div>
    <div v-else class="fuel-return-card">
      <div class="fuel-return-head"><strong>{{ savedDraft?.name || task.name }}</strong><span class="chip">{{ savedDraft ? "已保存" : "未保存" }}</span></div>
      <div class="summary-line"><span>{{ flowId === "launch" ? "任务日工作安排" : "工作内容" }}</span><strong>{{ savedDraft?.work || "—" }}</strong></div>
    </div>
  </section>
  </template>
</template>

<style scoped>
.manual-section { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16px; margin: 20px 0; }
.manual-section > section { min-width: 0; }
.manual-section .button-row { margin-top: 16px; }
.saved-section { margin-bottom: 20px; }
@media (max-width: 1100px) { .manual-section { grid-template-columns: 1fr; } }
.manual-section :is(input, select, textarea) { width: 100%; min-width: 0; }
</style>
