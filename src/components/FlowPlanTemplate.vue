<script setup>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import TemplateTreeEditor from "./TemplateTreeEditor.vue";
import TemplateWorkChildren from "./TemplateWorkChildren.vue";
import { workflowCards } from "../data/planningTasks";
import { getWorkflowDefinition } from "../data/workflowConfigs";
import { usePlanningPageState } from "../composables/usePlanningPageState";

const props = defineProps({ flowId: { type: String, required: true }, navigable: Boolean, taskId: String, calendarGroups: Array, saveNames: Function });
defineEmits(["open"]);
const page = usePlanningPageState();
const { currentUser } = page;
const snapshot = ref("");
function packetFor(gas) {
  const source = props.flowId === "fuel" ? page.fuelPlanningPacket.value : page.genericPlanningPackets.value[props.flowId];
  return source?.gasPackets?.[gas];
}
function calendarNames(packet) {
  if (!packet) return [];
  if (props.flowId === "launch") return (packet.scheduleRows || []).map(row => row.title);
  return (packet.calendarPlans || []).flatMap(plan => plan.workDays?.length ? plan.workDays.map(day => day.actionLabel) : [plan.name]);
}
function updateCalendar(gas, items) {
  const packet = packetFor(gas);
  if (!packet) return false;
  const titles = new Map(items.map(item => [item.source, item.name.trim()]));
  let expected;
  if (props.flowId === "launch") {
    const scheduleRows = items.map(item => item.source !== null
      ? { ...packet.scheduleRows[item.source], title: item.name.trim() }
      : { id: item.key, title: item.name.trim(), timeRange: "", post: "", action: "" });
    expected = calendarNames({ scheduleRows });
    page.saveGenericFlowCalendar("launch", gas, { scheduleRows });
  } else {
    let index = 0;
    const calendarPlans = packet.calendarPlans.flatMap((plan, planIndex) => {
      const additions = items.filter(item => item.source === null && item.planIndex === planIndex);
      if (!plan.workDays?.length) {
        const source = index++;
        const kept = titles.has(source) ? [{ ...plan, name: titles.get(source) }] : [];
        return kept.concat(additions.map(item => ({
          id: item.key, name: item.name.trim(), startDate: plan.endDate, endDate: plan.endDate
        })));
      }
      const workDays = plan.workDays.flatMap(day => {
        const source = index++;
        return titles.has(source) ? [{ ...day, actionLabel: titles.get(source) }] : [];
      });
      for (const item of additions) {
        workDays.push({ id: item.key, dateIso: plan.endDate, actionLabel: item.name.trim() });
      }
      return workDays.length ? [{ ...plan, workDays }] : [];
    });
    expected = calendarNames({ calendarPlans });
    if (props.flowId !== "fuel") page.saveGenericFlowCalendar(props.flowId, gas, { calendarPlans });
    else if (page.saveFuelGasCalendar) page.saveFuelGasCalendar(gas, { calendarPlans });
    else {
      const report = page.fuelPlanningPacket.value;
      page.saveFuelPlanningPacket({ ...report, gasPackets: { ...report.gasPackets, [gas]: { ...packet, calendarPlans } } });
    }
  }
  return JSON.stringify(calendarNames(packetFor(gas))) === JSON.stringify(expected);
}
const title = computed(() => workflowCards.find(card => card.id === props.flowId)?.title.replace(/规划$/, "计划"));
const route = useRoute();
const editing = ref(null);
const values = ref([]);
const error = ref("");
const revision = ref(0);
const taskKey = computed(() => props.taskId || route.params.taskId || "existing");
const storageKey = gas => `screen-vue-template-names:${taskKey.value}:${props.flowId}:${gas}`;
const checklist = {
  fuel: {
    oxygen: ["DG XY", "JZ设定", "系统状态初始化", "容器JZ", "容器自动补J", "容器内容回收"],
    hydrogen: ["fm状态调整", "DG XY", "JZ设定", "参数装订"]
  },
  mission: { oxygen: ["fm状态调整", "DG XY", "JZ设定"] }
};
const groups = computed(() => {
  revision.value;
  const specific = checklist[props.flowId];
  const gas = currentUser.value?.gasType;
  const all = currentUser.value?.role === "engineer";
  const labels = { oxygen: "介质A", hydrogen: "介质B", nitrogen: "介质C", helium: "介质D" };
  return (all ? Object.keys(labels) : [gas || "oxygen"]).map(key => {
    const calendar = props.calendarGroups ? props.calendarGroups.find(group => group.gas === key) : { names: calendarNames(packetFor(key)) };
    const defaults = specific?.[key] || getWorkflowDefinition(props.flowId)?.timeline.map(row => row.title) || [];
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey(key))); } catch { saved = null; }
    const stored = (Array.isArray(saved) ? saved : []).map(item => typeof item === "string"
      ? { name: item, children: [] } : item);
    const names = calendar?.names?.length ? calendar.names : Array.isArray(saved) ? stored.map(item => item.name) : defaults;
    const pending = names.map((name, source) => ({ name, source, children: [] }));
    const roots = [];
    for (const item of stored) {
      const match = pending.findIndex(row => row.name === item.name);
      if (match >= 0) roots.push({ ...pending.splice(match, 1)[0], children: item.children || [] });
    }
    roots.push(...pending);
    return { gas: key, label: all ? labels[key] : "", names, roots, calendar };
  });
});
defineExpose({ workNames: gas => groups.value.find(group => group.gas === gas)?.roots.map(root => root.name) || [] });
watch([taskKey, () => props.flowId], () => { editing.value = null; });
function edit(group) {
  snapshot.value = JSON.stringify(group.names);
  values.value = group.roots.map(root => ({ key: crypto.getRandomValues(new Uint32Array(4)).join("-"), source: root.source, name: root.name, children: JSON.parse(JSON.stringify(root.children || [])) }));
  editing.value = group.gas;
  error.value = "";
}
function storedChildren(children) {
  return children.map(node => ({ id: node.id ?? node.key, name: node.name.trim(), children: storedChildren(node.children) }));
}
function save(group) {
  const names = values.value.map(item => item.name.trim());
  if (names.some(name => !name)) { error.value = "请填写每项工作的名称。"; return; }
  try {
    if (snapshot.value !== JSON.stringify(group.names) || (group.calendar?.names?.length && !(props.saveNames || updateCalendar)(group.gas, values.value))) {
      error.value = "计划已更新，请取消后重新编辑。";
      return;
    }
    localStorage.setItem(storageKey(group.gas), JSON.stringify(values.value.map((item, index) => ({ name: names[index], children: storedChildren(item.children) }))));
    revision.value++;
    editing.value = null;
  } catch { error.value = "保存失败，请检查浏览器存储空间。"; }
}
</script>

<template>
  <section class="flow-template" :aria-label="title + '模板'">
    <h3><button v-if="navigable" type="button" @click="$emit('open')">{{ title }}</button><span v-else>{{ title }}</span></h3>
    <div v-for="group in groups" :key="group.label">
      <h4 v-if="group.label">{{ group.label }}</h4>
      <TemplateTreeEditor v-if="editing === group.gas" :nodes="values" :error="error"
        :plans="calendarGroups ? [] : packetFor(group.gas)?.calendarPlans"
        @save="save(group)" @cancel="editing = null" />
      <template v-else>
        <ul><li v-for="(root, index) in group.roots" :key="index">{{ root.name }}
          <TemplateWorkChildren :nodes="root.children" :depth="2" />
        </li></ul>
        <button v-if="!navigable && currentUser?.role !== 'operator'" type="button" class="ghost small template-edit" :disabled="editing !== null" @click="edit(group)">编辑模板</button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.flow-template { border: 1px solid #314766; background: #13213a; }
.flow-template h3 { margin: 0; background: #253d61; border-left: 3px solid #65c6e5; }
.flow-template h3 > * { display: block; padding: .55rem .75rem; color: #edf5ff; font-size: 1rem; font-weight: 650; }
.flow-template h3 button { width: 100%; text-align: left; background: transparent; border: 0; cursor: pointer; }
.flow-template h3 button:hover { text-decoration: underline; }
.flow-template h4 { margin: 0; padding: .45rem 1.5rem; background: #192e49; }
.flow-template ul { margin: 0 0 0 1.5rem; list-style: none; padding: 0; border-left: 1px solid #37516e; }
.flow-template h4 + ul { margin-left: 2.5rem; }
.flow-template li { padding: .4rem .9rem; border-bottom: 1px solid #283c56; }
.template-edit { margin: .6rem 1rem; }</style>
