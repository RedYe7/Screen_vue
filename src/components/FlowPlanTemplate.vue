<script setup>
import { computed } from "vue";
import { workflowCards } from "../data/planningTasks";
import { getWorkflowDefinition } from "../data/workflowConfigs";
import { usePlatformState } from "../composables/usePlatformState";

const props = defineProps({ flowId: { type: String, required: true }, navigable: Boolean });
defineEmits(["open"]);
const { currentUser } = usePlatformState();
const title = computed(() => workflowCards.find(card => card.id === props.flowId)?.title.replace(/规划$/, "计划"));
const checklist = {
  fuel: {
    oxygen: ["DG XY", "JZ设定", "系统状态初始化", "容器JZ", "容器自动补J", "容器内容回收"],
    hydrogen: ["fm状态调整", "DG XY", "JZ设定", "参数装订"]
  },
  mission: { oxygen: ["fm状态调整", "DG XY", "JZ设定"] }
};
const groups = computed(() => {
  const specific = checklist[props.flowId];
  const gas = currentUser.value?.gasType;
  const all = currentUser.value?.role === "engineer";
  if (specific && (all || specific[gas])) {
    return Object.entries(specific).filter(([key]) => all || key === gas)
      .map(([key, names]) => ({ label: all ? { oxygen: "介质A", hydrogen: "介质B" }[key] : "", names }));
  }
  return [{ label: "", names: getWorkflowDefinition(props.flowId)?.timeline.map(row => row.title) || [] }];
});
</script>

<template>
  <section class="flow-template" :aria-label="title + '模板'">
    <h3><button v-if="navigable" type="button" @click="$emit('open')">{{ title }}</button><span v-else>{{ title }}</span></h3>
    <div v-for="group in groups" :key="group.label">
      <h4 v-if="group.label">{{ group.label }}</h4>
      <ul><li v-for="name in group.names" :key="name">{{ name }}</li></ul>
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
</style>
