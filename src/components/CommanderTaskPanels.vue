<script setup>
import FlowPlanTemplate from "../components/FlowPlanTemplate.vue";
import TaskNodeDialog from "./TaskNodeDialog.vue";
import PlanningDateAxis from "./PlanningDateAxis.vue";
import DailyWorkBoard from "./DailyWorkBoard.vue";
import PlanningDateToolbar from "./PlanningDateToolbar.vue";
import { ganttZoomLevels } from "../data/ganttZoomLevels";
import { computed, ref, watch } from "vue";
import { usePlanningPageState } from "../composables/usePlanningPageState";

const props = defineProps(["flowId", "draft", "saved", "error", "readable", "updateRecord", "receipt"]);

const { currentUser, globalKeyNodes } = usePlanningPageState();
const gas = computed(() => currentUser.value.gasTypeLabel);
const displayedInfo = computed(() => props.receipt ? props.receipt.fields || {} : props.draft);
const medium = computed(() => props.draft.media.find(row => row.name === gas.value));
const nodes = computed(() => globalKeyNodes.value.filter(node =>
  (!node.scopeFlowIds?.length || node.scopeFlowIds.includes("all") || node.scopeFlowIds.includes(props.flowId)) &&
  (!node.gasTypes?.length || node.gasTypes.includes("all") || node.gasTypes.includes(currentUser.value.gasType))
));
const descriptions = {
  fuel: "查看项目物料信息，按需登记采购、询价和到货工作。",
  mission: "查看当前任务的日历计划和已保存的工作记录。",
  launch: "选择派工日期和开始时间，生成工作项后可逐项指定负责人。"
};
const addingNote = ref(false);
const initialNode = ref(null);
const noteDate = ref("");
function openNote(date, node = null) {
  initialNode.value = node;
  noteDate.value = date || center.value || today();
  addingNote.value = true;
}
function saveNote(entry) {
  return props.updateRecord("note", entry);
}
function clearRecord() {
  if (window.confirm("清空本任务当前专项的排程和手工记录？日期备注会保留。")) props.updateRecord("clear");
}
const displayNodes = computed(() => [...nodes.value.map(node => ({ ...node, isGlobal: true })), ...(props.saved?.dateNotes || [])]);
const today = () => new Date().toLocaleDateString("sv-SE");
const initial = props.draft.start || today();
const center = ref(initial);
const level = ref(2);
const span = computed(() => ganttZoomLevels[level.value].days);
const plan = computed(() => props.saved?.businessPlans?.[currentUser.value.gasType]);
const templateGroups = computed(() => [{ gas: currentUser.value.gasType, names: (plan.value?.rows || []).map(row => row.title) }]);
function saveTemplateNames(gasType, items) {
  const saved = plan.value;
  if (!props.readable || gasType !== currentUser.value.gasType || !saved?.rows) return false;
  return props.updateRecord("businessPlan", {
    ...saved, confirmed: false, rows: items.map(item => {
      const row = item.source === null ? {
        id: item.key, date: saved.rows.at(-1)?.date || initial, time: props.flowId === "launch" ? props.draft.time || "09:00" : "",
        owner: "", priority: 2
      } : saved.rows[item.source];
      return { ...row, title: item.name.trim() };
    })
  });
}
const dayRows = computed(() => (plan.value?.rows || []).map(row => ({
  id: row.id, timeRange: row.time, title: row.title, post: row.owner || "待分配",
  action: plan.value.confirmed ? "已确认" : "草稿"
})));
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
  const dateIso = day.toLocaleDateString("sv-SE");
  return {
    dateIso, dayLabel: (day.getMonth() + 1) + "/" + day.getDate(), weekdayLabel: "日一二三四五六"[day.getDay()],
    isToday: dateIso === today(), isWeekend: [0, 6].includes(day.getDay()),
    keyNodes: displayNodes.value.filter(node => node.dateIso === dateIso),
    leftPercent: index * 100 / span.value, widthPercent: 100 / span.value
  };
}));
const planTitle = computed(() => {
  const taskName = displayedInfo.value.name || props.draft.name;
  return taskName + " · " + (props.flowId === "fuel" ? "物料筹措计划" : "工作排期计划");
});
const calendarPlan = computed(() => {
  const entries = plan.value?.rows || (props.saved?.work ? [{ id: "record", date: props.saved.start, title: props.saved.work }] : []);
  const byDate = new Map();
  for (const entry of entries) {
    if (!entry.date) continue;
    if (!byDate.has(entry.date)) byDate.set(entry.date, []);
    byDate.get(entry.date).push(entry);
  }
  const dates = [...byDate.keys()].sort();
  const columns = days.value.filter(day => day.dateIso >= dates[0] && day.dateIso <= dates[dates.length - 1]);
  if (!columns.length) return null;
  return {
    left: columns[0].leftPercent,
    width: 100 * columns.length / span.value,
    columns: columns.map(day => ({ date: day.dateIso, work: byDate.get(day.dateIso) || [] }))
  };
});
const fields = [["任务名称","name"],["任务代号","code"],["任务类型","type"],["任务开始时间","start"],["任务结束时间","end"]];
</script>

<template>
  <section class="panel fuel-role-summary">
    <div class="panel-head">
      <div><h3>{{ flowId === "fuel" ? "物料需求与筹措" : flowId === "launch" ? "派工安排" : "工作排期" }}</h3><div class="muted">{{ descriptions[flowId] }}</div></div>
      <span class="chip active">{{ currentUser.roleLabel }} / 业务组 {{ gas?.slice(-1) }}</span>
    </div>
    <template v-if="flowId === 'fuel'">
      <div v-if="receipt" class="notice-card" role="status">{{ receipt.received ? "已收到系统工程师下发的任务信息" : "等待系统工程师向当前业务组下发任务信息" }}</div>
      <div class="fuel-task-meta-grid">
        <div v-for="[label,key] in fields" :key="key" class="summary-line"><span>{{ label }}</span><strong>{{ displayedInfo[key] || "—" }}</strong></div>
      </div>
      <table v-table-layout class="fuel-report-table">
        <caption v-if="receipt">系统工程师下发报表</caption>
        <thead><tr><th v-for="label in ['物料类别','业务场景','需求量','生产量',receipt ? '保障量' : '储备量','库存量']" :key="label">{{ label }}</th></tr></thead>
        <tbody v-if="receipt">
          <tr v-for="row in receipt.rows" :key="row.id">
            <td>{{ row.gasLabel || gas }}</td><td>{{ row.scene }}</td>
            <td v-for="key in ['demand', 'production', 'guarantee', 'stock']" :key="key">{{ row[key] ?? "—" }}</td>
          </tr>
          <tr v-if="!receipt.rows.length"><td colspan="6">{{ receipt.received ? "本次下发没有当前业务组的明细" : "暂无已下发明细" }}</td></tr>
        </tbody>
        <tbody v-else><tr><td>物料 {{ gas?.slice(-1) }}</td><td>{{ displayedInfo.type || "—" }}</td><td v-for="i in 4" :key="i">{{ medium?.values[i-1] === '' ? '—' : medium?.values[i-1] ?? '—' }}</td></tr></tbody>
      </table>
    </template>
    <template v-else>
      <div v-if="flowId === 'launch'" class="fuel-form-grid">
        <label class="field">派工日期<input type="date" v-model="draft.date"></label>
        <label class="field">开始时间<input type="time" v-model="draft.time"></label>

      </div>
    </template>
    <div class="button-row plan-actions">
      <button type="button" class="button" :disabled="!readable" @click="schedule()">{{ flowId === "launch" ? "生成派工单" : "生成计划" }}</button>
      <button type="button" class="button" :disabled="!readable || !rows.length" @click="persist(rows, true)">确认调整</button>
      <button type="button" class="button" :disabled="!readable || !rows.length" @click="schedule(true)">智能重排</button>
      <button type="button" class="danger-ghost" :disabled="!readable" @click="clearRecord">清空计划</button>
      <span class="chip">计划状态：{{ plan?.confirmed ? "已确认" : rows.length ? "草稿" : "未生成" }}</span>
    </div>
    <p v-if="message" role="alert">{{ message }}</p>
    <FlowPlanTemplate :flow-id="flowId" :calendar-groups="templateGroups" :save-names="saveTemplateNames" />
    <details class="work-editor">
      <summary>排程与工作记录</summary>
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
    </details>
    <span v-if="error" role="alert">{{ error }}</span>
  </section>
  <section v-if="flowId === 'launch'" class="panel">
    <h3>当日派工单</h3>
    <DailyWorkBoard v-if="plan?.rows.length" :date-label="plan.rows[0].date" :rows="dayRows" />
    <div v-else class="notice-card">{{ saved?.work || "暂无已保存的工作安排" }}</div>
  </section>
  <template v-else>
    <section class="panel"><div class="panel-head"><h3>智能流程辅助管理配置项</h3>
        <button class="ghost" type="button" :disabled="!readable" @click="openNote()">新增关键节点</button></div>
      <TaskNodeDialog v-if="addingNote" :initial-date="noteDate" :initial-node="initialNode" :nodes="displayNodes" :save="saveNote" :remove="node => updateRecord('deleteNote', node)" :error="error" @close="addingNote = false" />
      <button v-for="node in displayNodes" :key="node.id" type="button" class="summary-line node-entry"
        aria-haspopup="dialog" @click="openNote(node.dateIso, node)">
        <span>{{ node.title }}<small v-if="node.description" class="node-description">{{ node.description }}</small></span>
        <strong>{{ node.dateIso }}</strong>
      </button>
      <div v-if="!displayNodes.length" class="summary-line">暂无关键节点</div>
    </section>
    <section class="panel">
      <div class="panel-head"><h3>工作日历</h3><PlanningDateToolbar v-model:center="center" v-model:level="level" @today="center = today()" @reset="center = plan?.rows[0]?.date || initial; level = 2" /></div>
      <div class="gantt-planner" :style="{ '--gantt-min-width': Math.max(760, span * 76) + 'px' }">
        <PlanningDateAxis :cells="days" @select="openNote" />
        <div class="gantt-body">
          <div v-if="calendarPlan" class="gantt-row">
            <div class="gantt-row-track business-track">
              <span v-for="cell in days" :key="cell.dateIso" class="gantt-track-cell" :class="{ weekend: cell.isWeekend, today: cell.isToday }" :style="{ left: cell.leftPercent + '%', width: cell.widthPercent + '%' }"></span>
              <div class="gantt-plan-range-bg business-plan" :style="{ marginLeft: calendarPlan.left + '%', width: calendarPlan.width + '%' }">
                <strong class="gantt-range-label" :title="planTitle">{{ planTitle }}</strong>
                <div class="work-columns" :style="{ gridTemplateColumns: 'repeat(' + calendarPlan.columns.length + ', minmax(0, 1fr))' }">
                  <div v-for="column in calendarPlan.columns" :key="column.date" class="work-stack">
                    <span v-for="item in column.work" :key="item.id" class="gantt-work-day-segment business-work" :class="{ procurement: flowId === 'fuel' }"
                      :title="[column.date, item.title, item.owner || '待分配'].join(' · ')">{{ item.title }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="notice-card">当前日期范围内没有计划。</div>
        </div>
      </div>
    </section>
  </template>
</template>

<style scoped>
.node-entry { width: 100%; text-align: left; cursor: pointer; }
.node-entry:hover, .node-entry:focus-visible { border-color: #68caec; }
.node-description { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }
.schedule-entry { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .75rem; margin: .8rem 0; }
.business-track { padding-block: 8px; }
.business-plan { position: relative; inset: auto; box-sizing: border-box; padding: 3px 0; }
.business-plan .gantt-range-label { position: static; display: block; margin: 0 4px 3px; text-align: center; }
.work-columns { display: grid; }
.work-stack { display: grid; align-content: start; gap: 2px; min-width: 0; }
.business-plan .business-work { position: static; display: block; min-width: 0; height: auto; min-height: 20px; padding-inline: 3px; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; background: #f7ec5d; }
.business-plan .business-work.procurement { background: #81dcf5; }
.plan-actions { margin-block: 1rem 1.25rem; }
.work-editor { margin: 1rem 0; }
.panel-head { flex-wrap: wrap; }
</style>
