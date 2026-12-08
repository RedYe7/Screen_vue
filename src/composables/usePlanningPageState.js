import { inject, provide, ref } from "vue";
import { createDefaultFuelPacket, createGenericPlanningPacket, usePlatformState } from "./usePlatformState";

const planningPageKey = Symbol("planningPage");
export const editableTaskFlows = new Set(["maintenance", "repair", "custom"]);

export function usePlanningPageState() {
  return inject(planningPageKey, null) ?? usePlatformState();
}

export function provideTaskPlanningState(task, flowId) {
  const { currentUser, catalog, globalKeyNodes, fuelPlanningToday, showToast } = usePlatformState();
  const fuelPacket = createDefaultFuelPacket();
  Object.assign(fuelPacket.taskInfo, {
    taskName: task.name, taskCode: task.code, rocketModel: task.model || "",
    taskType: task.type || "单次任务", startDate: task.startDate || fuelPlanningToday,
    endDate: task.endDate || task.startDate || fuelPlanningToday
  });
  if (task.template) fuelPacket.taskInfo.messageTemplate = task.template;
  const taskPreset = { ...fuelPacket.taskInfo };
  const packetKey = `screen-vue-task-report:${task.id}`;
  const stored = flowId === "fuel" && localStorage.getItem(packetKey);
  if (flowId === "fuel" && !stored && task.id !== "existing") {
    const draft = JSON.parse(localStorage.getItem(`screen-vue-section-draft:${task.id}:fuel`) || "null");
    if (draft) {
      for (const [key, field] of Object.entries({ name: "taskName", code: "taskCode", model: "rocketModel", type: "taskType", start: "startDate", end: "endDate", template: "messageTemplate" })) {
        if (draft[key]) fuelPacket.taskInfo[field] = draft[key];
      }
      if (draft.media?.some(row => row.values?.some(value => value !== "" && value != null))) {
        fuelPacket.status = "measured";
        fuelPacket.reportRows = draft.media.map((row, index) => {
          const gasType = Object.keys(fuelPacket.gasPackets)[index];
          const [demand, production, guarantee, stock] = row.values;
          return { id: gasType, gasType, gasLabel: row.name, scene: fuelPacket.taskInfo.taskType, demand, production, guarantee, stock };
        });
      }
    }
  }
  const fuelPlanningPacket = ref(stored ? JSON.parse(stored) : fuelPacket);
  function saveFuelPlanningPacket(next) {
    localStorage.setItem(packetKey, JSON.stringify(next));
    fuelPlanningPacket.value = next;
  }
  const packets = createGenericPlanningPacket();
  const storageKey = (flow, gas) => `screen-vue-task-calendar:${task.id}:${flow}:${gas}`;
  for (const flow of Object.keys(packets)) {
    for (const gas of Object.keys(packets[flow].gasPackets)) {
      const saved = localStorage.getItem(storageKey(flow, gas));
      if (saved) Object.assign(packets[flow].gasPackets[gas], JSON.parse(saved));
    }
  }
  const genericPlanningPackets = ref(packets);
  function saveGenericFlowCalendar(flow, gas, patch) {
    if (flow !== flowId || !editableTaskFlows.has(flow)) return;
    const packet = genericPlanningPackets.value[flow];
    const next = { ...packet.gasPackets[gas], ...(Array.isArray(patch) ? { calendarPlans: patch } : patch) };
    const serialized = JSON.stringify(next);
    localStorage.setItem(storageKey(flow, gas), serialized);
    packet.gasPackets[gas] = JSON.parse(serialized);
  }
  provide(planningPageKey, {
    currentUser, catalog, globalKeyNodes, fuelPlanningToday, showToast,
    taskPreset, fuelPlanningPacket, saveFuelPlanningPacket, genericPlanningPackets, saveGenericFlowCalendar
  });
}
