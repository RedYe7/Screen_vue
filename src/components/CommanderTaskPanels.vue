<script setup>
import { computed, ref, watch } from "vue";
import { usePlanningPageState } from "../composables/usePlanningPageState";

const props = defineProps(["flowId", "draft", "saved", "error", "readable", "updateRecord"]);

const { currentUser, globalKeyNodes } = usePlanningPageState();
const gas = computed(() => currentUser.value.gasTypeLabel);
const medium = computed(() => props.draft.media.find(row => row.name === gas.value));
const nodes = computed(() => globalKeyNodes.value.filter(node =>
  (!node.scopeFlowIds?.length || node.scopeFlowIds.includes("all") || node.scopeFlowIds.includes(props.flowId)) &&
  (!node.gasTypes?.length || node.gasTypes.includes("all") || node.gasTypes.includes(currentUser.value.gasType))
));
const modelOptions = [...new Set([props.draft.model, "任务编号九号", "任务编号十号", "任务编号货运型"].filter(Boolean))];
const descriptions = {
  fuel: "查看当前任务信息与对应介质的测算数据。",
  mission: "查看当前任务的日历计划和已保存的工作记录。",
  launch: "选择任务日、当天任务时间和任务型号，并保存当前任务的工作记录。"
};
const addingNote = ref(false);
const noteTitle = ref("");
const noteDate = ref("");
function openNote() {
  noteDate.value = center.value || today();
  noteTitle.value = "";
  addingNote.value = true;
}
function saveNote() {
  if (noteTitle.value.trim() && props.updateRecord("note", {
    id: crypto.randomUUID(), title: noteTitle.value.trim(), dateIso: noteDate.value
  })) addingNote.value = false;
}
function clearRecord() {
  if (window.confirm("清空本任务当前专项的排程和手工记录？日期备注会保留。")) props.updateRecord("clear");
}
const displayNodes = computed(() => [...nodes.value, ...(props.saved?.dateNotes || [])]);
const today = () => new Date().toLocaleDateString("sv-SE");
const initial = props.draft.start || today();
const center = ref(initial);
const span = ref(10);
const plan = computed(() => props.saved?.businessPlans?.[currentUser.value.gasType]);
const rows = ref([]);
const message = ref("");
watch(plan, value => {
  rows.value = (value?.rows || []).map(row => ({ ...row }));
  if (rows.value.length) center.value = rows.value[0].date;
}, { immediate: true });

const businessSteps = {
  fuel: ["采购需求登记", "供应商询价", "到货登记"],
  mission: ["需求核对", "工作交付", "验收归档"],
  launch: ["当日工作交接", "办理业务", "当日工作汇总"]
};
function persist(rowsToSave, confirmed = false) {
  if (!rowsToSave.length || rowsToSave.some(row => !row.title.trim() || !row.date || (props.flowId === "launch" && !row.time))) {
    message.value = "请填写工作项、日期和当天派工时间。";
    return;
  }
  if (props.updateRecord("businessPlan", { rows: rowsToSave, confirmed })) message.value = "";
}
function place(items, startDate, startTime, skipWeekends) {
  const day = new Date(startDate + "T12:00:00");
  const [hours, minutes] = startTime.split(":").map(Number);
  if (props.flowId === "launch" && hours * 60 + minutes + (items.length - 1) * 60 >= 1440) {
    message.value = "当天时段不足，请提前开始时间或减少工作项。";
    return;
  }
  return items.map((item, i) => {
    if (skipWeekends && props.flowId !== "launch") {
      while ([0, 6].includes(day.getDay())) day.setDate(day.getDate() + 1);
    }
    const date = day.toLocaleDateString("sv-SE");
    const time = props.flowId === "launch" ? String(hours + i).padStart(2, "0") + ":" + String(minutes).padStart(2, "0") : "";
    if (props.flowId !== "launch") day.setDate(day.getDate() + 1);
    return { ...item, date, time };
  });
}
function schedule(reorder = false) {
  const dayFlow = props.flowId === "launch";
  const textLines = props.draft.work.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const titles = textLines.length ? textLines : businessSteps[props.flowId];
  if (!reorder && rows.value.length && !window.confirm("重新生成会替换当前专项的排程，是否继续？")) return;
  const items = reorder ? [...rows.value].sort((a, b) => a.priority - b.priority)
    : titles.map(title => ({ id: crypto.randomUUID(), title, owner: "", priority: 2 }));
  const start = dayFlow ? props.draft.date || today() : props.draft.start || today();
  const placed = place(items, start, props.draft.time || "09:00", reorder);
  if (placed) persist(placed);
}

const days = computed(() => Array.from({ length: span.value }, (_, index) => {
  const day = new Date((center.value || initial) + "T12:00:00");
  day.setDate(day.getDate() + index - Math.floor((span.value - 1) / 2));
  return { label: (day.getMonth() + 1) + "/" + day.getDate(), weekday: "日一二三四五六"[day.getDay()], iso: day.toLocaleDateString("sv-SE") };
}));
const fields = [["任务名称","name"],["任务代号","code"],["HJ 型号","model"],["任务类型","type"],["任务开始时间","start"],["任务结束时间","end"]];
</script>

<template>
  <section class="panel fuel-role-summary">
    <div class="panel-head">
      <div><h3>{{ flowId === "fuel" ? "任务信息与测算数据" : flowId === "launch" ? "任务日规划输入" : "任务工作流程自主规划" }}</h3><div class="muted">{{ descriptions[flowId] }}</div></div>
      <span class="chip active">{{ currentUser.roleLabel }} / {{ gas }}</span>
    </div>
    <template v-if="flowId === 'fuel'">
      <div class="fuel-task-meta-grid">
        <div v-for="[label,key] in fields" :key="key" class="summary-line"><span>{{ label }}</span><strong>{{ draft[key] || "—" }}</strong></div>
      </div>
      <table v-table-layout class="fuel-report-table">
        <thead><tr><th v-for="label in ['介质类型','任务场景','需求量','生产量','保障量','库存量']" :key="label">{{ label }}</th></tr></thead>
        <tbody><tr><td>{{ gas }}</td><td>{{ draft.type }}</td><td v-for="i in 4" :key="i">{{ medium?.values[i-1] === '' ? '—' : medium?.values[i-1] ?? '—' }}</td></tr></tbody>
      </table>
    </template>
    <template v-else>
      <div v-if="flowId === 'launch'" class="fuel-form-grid">
        <label class="field">任务日<input type="date" v-model="draft.date"></label>
        <label class="field">当天任务时间<input type="time" v-model="draft.time"></label>
        <label class="field">任务型号
          <select v-model="draft.model"><option value="">请选择型号</option><option v-for="model in modelOptions" :key="model">{{ model }}</option></select>
        </label>
      </div>
    </template>
    <div class="button-row plan-actions">
      <button type="button" class="button" :disabled="!readable" @click="schedule()">{{ flowId === "launch" ? "生成任务日规划" : "生成计划" }}</button>
      <button type="button" class="button" :disabled="!readable || !rows.length" @click="persist(rows, true)">确认调整</button>
      <button type="button" class="button" :disabled="!readable || !rows.length" @click="schedule(true)">智能重排</button>
      <button type="button" class="danger-ghost" :disabled="!readable" @click="clearRecord">清空计划</button>
      <span class="chip">计划状态：{{ plan?.confirmed ? "已确认" : rows.length ? "草稿" : "未生成" }}</span>
    </div>
    <p v-if="message" role="alert">{{ message }}</p>
    <details v-if="rows.length" class="work-editor">
      <summary>调整排程（{{ rows.length }} 项）</summary>
      <div v-for="row in rows" :key="row.id" class="schedule-entry">
        <label class="field">工作项<input v-model="row.title"></label>
        <label class="field">负责人<input v-model="row.owner" placeholder="待分配"></label>
        <label class="field">日期<input type="date" v-model="row.date" :readonly="flowId === 'launch'"></label>
        <label v-if="flowId === 'launch'" class="field">时间<input type="time" v-model="row.time"></label>
        <label class="field">优先级<select v-model.number="row.priority"><option :value="1">高</option><option :value="2">普通</option><option :value="3">低</option></select></label>
      </div>
      <button class="button" @click="persist(rows)">保存草稿</button>
    </details>
    <details class="work-editor">
      <summary>编辑工作记录</summary>
      <form @submit.prevent="updateRecord('save')">
        <label v-if="flowId === 'mission'" class="field">记录日期<input type="date" v-model="draft.start"></label>
        <label class="field">工作内容（每行一项）<textarea v-model="draft.work" rows="3"></textarea></label>
        <div class="button-row"><button class="button" :disabled="!readable">保存表单</button><span class="chip">{{ saved ? "已保存" : "未保存" }}</span></div>
      </form>
    </details>
    <span v-if="error" role="alert">{{ error }}</span>
  </section>
  <section v-if="flowId === 'launch'" class="panel">
    <h3>{{ gas }}系统任务日工作安排</h3>
    <div class="launch-day-board">
      <div class="launch-day-header"><strong>{{ plan?.rows[0]?.date || saved?.date || "任务日待填写" }}</strong></div>
      <div v-for="row in plan?.rows" :key="row.id" class="launch-row"><span class="launch-time">{{ row.time }}</span><strong class="launch-task">{{ row.title }}</strong><span class="launch-post">{{ row.owner || "待分配" }}</span></div>
      <div v-if="!rows.length" class="summary-line"><span>{{ saved?.time || "—" }}</span><strong>{{ saved?.work || "暂无已保存的工作安排" }}</strong></div>
    </div>
  </section>
  <template v-else>
    <section class="panel"><div class="panel-head"><h3>智能流程辅助管理配置项</h3>
        <button class="ghost" type="button" :disabled="!readable" @click="openNote">新增关键节点</button></div>
      <form v-if="addingNote" class="fuel-form-grid" @submit.prevent="saveNote">
        <label class="field">备注日期<input type="date" required v-model="noteDate"></label>
        <label class="field">日期备注<input required v-model.trim="noteTitle"></label>
        <div class="button-row"><button class="button">保存备注</button><button type="button" class="ghost" @click="addingNote = false">取消</button></div>
      </form>
      <div v-for="node in displayNodes" :key="node.id" class="summary-line"><span>{{ node.title }}</span><strong>{{ node.dateIso }}</strong></div>
      <div v-if="!displayNodes.length" class="summary-line">暂无关键节点</div>
    </section>
    <section class="panel">
      <div class="panel-head"><h3>{{ gas }}日历计划</h3><div class="button-row">
        <label class="field">中心日期<input type="date" v-model="center"></label>
        <button class="ghost" :disabled="span === 5" @click="span -= 5">放大</button><button class="ghost" :disabled="span === 30" @click="span += 5">缩小</button>
        <button class="ghost" @click="center = today()">今日</button><button class="ghost" @click="center = initial; span = 10">重置视图</button>
        <span class="chip">{{ span === 10 ? "旬视图" : "日期视图" }} / {{ span }} 天</span></div></div>
      <div class="calendar-scroll"><table class="date-strip"><thead><tr><th v-for="d in days" :key="d.iso">{{ d.label }}<br>{{ d.weekday }}</th></tr></thead>
        <tbody><tr><td v-for="d in days" :key="d.iso"><div v-for="row in plan?.rows.filter(item => item.date === d.iso)" :key="row.id" class="calendar-entry">{{ row.title }}<small v-if="row.owner"> · {{ row.owner }}</small></div>{{ !rows.length && d.iso === saved?.start ? saved.work : "" }}<div v-for="item in displayNodes.filter(node => node.dateIso === d.iso)" :key="item.id">{{ item.title }}</div></td></tr></tbody></table></div>
    </section>
  </template>
</template>

<style scoped>
.schedule-entry { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .75rem; margin: .8rem 0; }
.calendar-entry { background: #264c73; border-radius: 4px; padding: .35rem; margin: .15rem; }
.plan-actions { margin-top: 1rem; }
.work-editor { margin: 1rem 0; }
.calendar-scroll { overflow-x: auto; }
.date-strip { table-layout: fixed; width: 100%; }
.date-strip th, .date-strip td { min-width: 4rem; height: 3rem; overflow-wrap: anywhere; }
.panel-head { flex-wrap: wrap; }
</style>
