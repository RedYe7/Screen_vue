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
    fuelPlanningPacket: ref(fuelPacket), genericPlanningPackets, saveGenericFlowCalendar
  });
}
