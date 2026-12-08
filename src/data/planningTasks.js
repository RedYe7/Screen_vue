import { ref } from "vue";

const storageKey = "screen-vue-task-list-v1";
const existingTask = { id: "existing", code: "原有数据", name: "已有任务" };
const examples = [
  { id: "sample-a", code: "TASK-001", name: "示例任务 A" },
  { id: "sample-b", code: "TASK-002", name: "示例任务 B" }
];

function readTasks() {
  const raw = localStorage.getItem(storageKey);
  if (raw === null) return examples;
  return JSON.parse(raw);
}

export const planningTasks = ref([existingTask, ...readTasks()]);

export function addPlanningTask(code, name, details = {}) {
  const item = { ...details, id: crypto.randomUUID(), code: code.trim(), name: name.trim() };
  if (!item.code || !item.name) throw new Error("请填写任务编号和名称");
  const saved = [existingTask, ...readTasks()];
  if (saved.some(task => task.code.toLowerCase() === item.code.toLowerCase())) {
    throw new Error("任务编号已存在");
  }
  const next = [...saved, item];
  localStorage.setItem(storageKey, JSON.stringify(next.slice(1)));
  planningTasks.value = next;
  return item;
}

export const workflowCards = [
  {
    id: "fuel",
    title: "专项介质筹措工作规划",
    desc: "支持系统工程师进行任务信息填写、数据测算、报文下发，以及指挥人员按介质生成专项日历计划。",
    to: "/planning/fuel"
  },
  {
    id: "mission",
    title: "任务工作流程规划",
    desc: "围绕系统准备、例行试验、测试工作和介质保障开展任务流程规划。",
    to: "/planning/mission"
  },
  {
    id: "launch",
    title: "任务日工作规划",
    desc: "围绕任务日定岗安排、关键节点、介质保障策略和应急计划进行规划。",
    to: "/planning/launch"
  },
  {
    id: "repair",
    title: "装备维修流程规划",
    desc: "围绕维修改造方案、质量确认点和保障条件完成维修计划编排。",
    to: "/planning/repair"
  },
  {
    id: "maintenance",
    title: "日常维护流程规划",
    desc: "支持日维护、周维护、月维护、标校计划和预防性检修计划生成。",
    to: "/planning/maintenance"
  },
  {
    id: "custom",
    title: "自定义工作流程规划",
    desc: "从工作项目库、人员库和规则库中自由选取内容，拖拽生成自定义流程。",
    to: "/planning/custom"
  }
];


export const businessFlowTitles = Object.freeze({
  fuel: "物料筹措",
  mission: "工作排期",
  launch: "当日派工"
});

export function planningTitle(card, role) {
  return role === "commander" ? businessFlowTitles[card.id] || card.title : card.title;
}
