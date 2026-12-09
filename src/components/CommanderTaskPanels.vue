<script setup>
import { planningTitle } from "../data/planningTasks";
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
const rows = computed(() => {
  if (plan.value?.rows) return plan.value.rows;
  const legacy = props.saved?.work || "";
  return legacy.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map((title, index) => ({
    id: "legacy-" + index, title, date: props.saved.date || props.saved.start || initial,
    time: props.flowId === "launch" ? props.saved.time || "09:00" : "", owner: "", priority: 2
  }));
});
const template = ref(null);
const templateGroups = computed(() => [{ gas: currentUser.value.gasType, names: rows.value.map(row => row.title) }]);
function saveTemplateNames(gasType, items) {
  const saved = plan.value;
  if (!props.readable || gasType !== currentUser.value.gasType || !rows.value.length) return false;
  return props.updateRecord("businessPlan", {
    ...saved, confirmed: false, rows: items.map(item => {
      const row = item.source === null ? {
        id: item.key, date: rows.value.at(-1)?.date || initial, time: props.flowId === "launch" ? props.draft.time || "09:00" : "",
        owner: "", priority: 2
      } : rows.value[item.source];
      return { ...row, title: item.name.trim() };
    })
  });
}
const dailyBoards = computed(() => {
  const dates = new Map();
  for (const row of rows.value) {
    if (!dates.has(row.date)) dates.set(row.date, []);
    dates.get(row.date).push({ id: row.id, timeRange: row.time, title: row.title,
      post: row.owner || "待分配", action: plan.value?.confirmed ? "已确认" : "草稿" });
  }
  return [...dates].sort(([a], [b]) => a.localeCompare(b))
    .map(([date, work]) => ({ date, work: work.sort((a, b) => (a.timeRange || "").localeCompare(b.timeRange || "")) }));
});
const message = ref("");
watch(() => rows.value[0]?.id, () => {
  if (rows.value.length) center.value = rows.value[0].date;
}, { immediate: true });

const dialog = ref(null);
const editing = ref(null);
function openWork(id) {
  const row = rows.value.find(item => item.id === id);
  if (!row || !props.readable) return;
  editing.value = { ...row, priority: row.priority ?? 2 };
  dialog.value.showModal();
}
function persist(rowsToSave, confirmed = false) {
  if (!rowsToSave.length || rowsToSave.some(row => !row.title.trim() || !row.date || (props.flowId === "launch" && !row.time))) {
    message.value = "请填写工作项、日期和当天派工时间。";
    return false;
  }
  const saved = props.updateRecord("businessPlan", { ...plan.value, rows: rowsToSave, confirmed });
  if (saved) message.value = "";
  return saved;
}
function saveWork() {
  const { id, owner, date, time, priority } = editing.value;
  if (!rows.value.some(row => row.id === id)) {
    message.value = "当前工作项已移除，请关闭后重新选择。";
    return;
  }
  if (persist(rows.value.map(row => row.id === id ? { ...row, owner: owner?.trim() || "", date, time, priority } : row))) {
    center.value = date;
    dialog.value.close();
  }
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
    const time = props.flowId === "launch" ? String(hours + i).padStart(2, "0") + ":" + String(minutes).padStart(2, "0") : item.time || "";
    if (props.flowId !== "launch") day.setDate(day.getDate() + 1);
    return { ...item, date, time };
  });
}
function schedule(reorder = false) {
  const dayFlow = props.flowId === "launch";
  const titles = template.value.workNames(currentUser.value.gasType);
  if (!reorder && !titles.length) {
    message.value = "请先在模板中新增工作项。";
    return;
  }
  if (!reorder && rows.value.length && !window.confirm("重新生成会替换当前专项的排程，是否继续？")) return;
  const items = reorder ? [...rows.value].sort((a, b) => a.priority - b.priority)
    : titles.map(title => ({ id: crypto.getRandomValues(new Uint32Array(4)).join("-"), title, owner: "", priority: 2 }));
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
  return taskName + " · " + planningTitle(props.flowId);
});
const calendarPlan = computed(() => {
  const entries = rows.value;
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

</script>

<template>
  <section class="panel fuel-role-summary">
    <FlowPlanTemplate ref="template" :flow-id="flowId" :calendar-groups="templateGroups" :save-names="saveTemplateNames" />
    <template v-if="flowId === 'fuel'">
      <table v-table-layout class="fuel-report-table">
        <caption v-if="receipt">系统工程师下发报表</caption>
        <thead><tr><th v-for="label in ['物料类别','业务场景','需求量','生产量',receipt ? '保障量' : '储备量','库存量']" :key="label">{{ label }}</th></tr></thead>
        <tbody v-if="receipt">
          <tr v-for="row in receipt.rows" :key="row.id">
            <td>{{ row.gasLabel || gas }}</td><td>{{ row.scene }}</td>
            <td v-for="key in ['demand', 'production', 'guarantee', 'stock']" :key="key">{{ row[key] ?? "—" }}</td>
          </tr>
          <tr v-if="!receipt.rows.length"><td colspan="6">{{ receipt.received ? "本次下发没有当前业务组的明细" : "等待系统工程师向当前业务组下发任务信息" }}</td></tr>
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

    <span v-if="error" role="alert">{{ error }}</span>
  </section>
  <section v-if="flowId === 'launch'" class="panel">
    <h3>当日派工单</h3>
    <template v-if="dailyBoards.length">
      <DailyWorkBoard v-for="board in dailyBoards" :key="board.date" :date-label="board.date" :rows="board.work" :editable="readable" @edit="openWork" />
    </template>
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
                    <button type="button" :disabled="!readable" @click="openWork(item.id)" v-for="item in column.work" :key="item.id" class="gantt-work-day-segment business-work" :class="{ procurement: flowId === 'fuel' }"
                      :title="[column.date, item.title, item.owner || '待分配'].join(' · ')">{{ item.title }}</button>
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
  <dialog ref="dialog" class="work-dialog" aria-labelledby="work-edit-title" @close="editing = null">
    <form v-if="editing" @submit.prevent="saveWork">
      <h3 id="work-edit-title">{{ editing.title }}</h3>
      <div class="work-fields">
        <label class="field">负责人<input v-model="editing.owner" placeholder="待分配"></label>
        <label class="field">日期<input v-model="editing.date" type="date" required></label>
        <label class="field">时间<input v-model="editing.time" type="time" :required="flowId === 'launch'"></label>
        <label class="field">优先级<select v-model.number="editing.priority"><option :value="1">高</option><option :value="2">普通</option><option :value="3">低</option></select></label>
      </div>
      <p v-if="error || message" role="alert">{{ error || message }}</p>
      <div class="button-row"><button type="button" class="ghost" @click="dialog.close()">取消</button><button type="submit" class="button">保存调整</button></div>
    </form>
  </dialog>
</template>

<style scoped>
.node-entry { width: 100%; text-align: left; cursor: pointer; }
.node-entry:hover, .node-entry:focus-visible { border-color: #68caec; }
.node-description { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }
.work-dialog { width:min(30rem, 90vw); color:#e4edfa; background:#182a45; border:1px solid #41618a; border-radius:10px; padding:1.25rem; }
.work-dialog::backdrop { background:#081225aa; }
.work-dialog .button-row { justify-content:flex-end; }
.work-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .75rem; margin: .8rem 0; }
.business-track { padding-block: 8px; }
.business-plan { position: relative; inset: auto; box-sizing: border-box; padding: 3px 0; }
.business-plan .gantt-range-label { position: static; display: block; margin: 0 4px 3px; text-align: center; }
.work-columns { display: grid; }
.work-stack { display: grid; align-content: start; gap: 2px; min-width: 0; }
.business-plan .business-work { position: static; display: block; min-width: 0; height: auto; min-height: 20px; padding-inline: 3px; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; background: #f7ec5d; }
.business-plan .business-work.procurement { background: #81dcf5; }
.plan-actions { margin-block: 1rem 1.25rem; }
button.business-work { cursor:pointer; border:0; font:inherit; }
.panel-head { flex-wrap: wrap; }
</style>
