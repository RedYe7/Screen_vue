<script setup>
import { computed, onMounted, ref } from "vue";

const props = defineProps({ initialDate: String, initialNode: Object, nodes: Array, save: Function, remove: Function, error: String });
const emit = defineEmits(["close"]);
const modal = ref(null);
const selected = ref(props.initialDate);
const cursor = ref(new Date(props.initialDate + "T12:00:00"));
const editing = ref(props.initialNode || null);
const title = ref(editing.value?.title || "");
const description = ref(editing.value?.description || "");
function selectNode(node = null) {
  editing.value = node;
  title.value = node?.title || "";
  description.value = node?.description || "";
}
function selectDate(date) {
  if (selected.value !== date && editing.value) selectNode();
  selected.value = date;
}
const weekdays = ["一", "二", "三", "四", "五", "六", "日"];
const cells = computed(() => {
  const year = cursor.value.getFullYear();
  const month = cursor.value.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: Math.ceil((count + offset) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1;
    if (day < 1 || day > count) return null;
    const date = new Date(year, month, day, 12).toLocaleDateString("sv-SE");
    return { day, date, hasNodes: props.nodes.some(node => node.dateIso === date) };
  });
});
const selectedNodes = computed(() => props.nodes.filter(node => node.dateIso === selected.value));
function shiftMonth(amount) {
  cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + amount, 1, 12);
}
function submit() {
  if (title.value.trim() && props.save({ id: editing.value?.id || crypto.randomUUID(), title: title.value.trim(), description: description.value.trim(), dateIso: selected.value })) {
    modal.value.close();
  }
}
function deleteNode() {
  const node = editing.value;
  if (!node) return;
  const scope = node.isGlobal ? "所有使用该全局节点的日历都会同步更新。" : "";
  if (window.confirm(`确认删除「${node.title}」（${node.dateIso}）？${scope}`) && props.remove(node)) {
    modal.value.close();
  }
}
onMounted(() => modal.value.showModal());
</script>

<template>
  <dialog ref="modal" class="node-dialog" aria-labelledby="task-node-title" @close="emit('close')">
    <h3 id="task-node-title">{{ editing ? "编辑关键节点" : "新增关键节点" }}</h3>
    <div class="node-layout">
      <section aria-label="选择节点日期">
        <div class="calendar-month-title">
          <button type="button" class="ghost small" @click="shiftMonth(-1)">上一月</button>
          <strong aria-live="polite">{{ cursor.getFullYear() }} 年 {{ cursor.getMonth() + 1 }} 月</strong>
          <button type="button" class="ghost small" @click="shiftMonth(1)">下一月</button>
        </div>
        <div class="month-grid">
          <span v-for="day in weekdays" :key="day" class="weekday">{{ day }}</span>
          <template v-for="(cell, index) in cells" :key="index">
            <button v-if="cell" type="button" class="day" :aria-label="cell.date" :aria-pressed="selected === cell.date" @click="selectDate(cell.date)">
              {{ cell.day }}<i v-if="cell.hasNodes" aria-label="已有节点"></i>
            </button>
            <span v-else></span>
          </template>
        </div>
      </section>
      <form @submit.prevent="submit">
        <strong>{{ selected }}</strong>
        <ul v-if="selectedNodes.length">
          <li v-for="node in selectedNodes" :key="node.id">
            <button type="button" class="ghost node-choice" :aria-pressed="editing?.id === node.id" @click="selectNode(node)">
              {{ node.isGlobal ? "全局 · " : "" }}{{ node.title }}
              <small v-if="node.description" class="node-description">{{ node.description }}</small>
            </button>
          </li>
        </ul>
        <button v-if="editing" type="button" class="ghost" @click="selectNode()">新增同日节点</button>
        <label class="field">节点名称<input v-model.trim="title" required autofocus></label>
        <label class="field">节点描述（选填）<textarea v-model="description" rows="3"></textarea></label>
        <span v-if="error" role="alert">{{ error }}</span>
        <div class="button-row">
          <button v-if="editing" class="danger-ghost" type="button" @click="deleteNode">删除节点</button>
          <button class="ghost" type="button" @click="modal.close()">取消</button>
          <button class="button" :disabled="!title">{{ editing ? "保存修改" : "保存节点" }}</button>
        </div>
      </form>
    </div>
  </dialog>
</template>

<style scoped>
.node-dialog { width: min(48rem, 94vw); max-height: 90vh; box-sizing: border-box; margin: auto; padding: 1.5rem; color: var(--text, #e4edfa); background: #152641; border: 1px solid #365782; border-radius: 8px; }
.node-dialog::backdrop { background: rgb(4 12 27 / 72%); }
.node-layout { display: grid; grid-template-columns: 3fr 2fr; gap: 1.5rem; margin-top: 1rem; }
.month-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; margin-top: .75rem; }
.weekday { text-align: center; color: #acc4df; }
.day { position: relative; min-height: 2.3rem; color: inherit; background: #203856; border: 1px solid transparent; }
.day[aria-pressed=true] { background: #29577d; border-color: #68caec; }
.day i { position: absolute; bottom: 2px; left: calc(50% - 2px); width: 4px; height: 4px; border-radius: 50%; background: #6bdad1; }
.node-description { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }
.node-choice { width: 100%; text-align: left; }
.node-choice[aria-pressed=true] { border-color: #68caec; }
textarea { resize: vertical; }
form { display: grid; align-content: start; gap: 1rem; min-width: 0; }
@media(max-width: 650px) { .node-layout { grid-template-columns: 1fr; } }
</style>
