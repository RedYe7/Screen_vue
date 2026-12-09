<script setup>
import { computed, nextTick, ref } from "vue";

const props = defineProps({ nodes: Array, plans: Array, error: String });
defineEmits(["save", "cancel"]);
const original = JSON.stringify(props.nodes);

const collapsed = ref(new Set());
const active = ref(null);
const menu = ref(null);
const text = ref("");
const nameInput = ref(null);
const removed = ref(null);
const originalName = ref("");
const dirty = computed(() => JSON.stringify(props.nodes) !== original ||
  (active.value !== null && text.value.trim() && text.value.trim() !== originalName.value));
const keyOf = node => node.key ?? node.id;
const height = node => 1 + Math.max(0, ...node.children.map(height));
const rows = computed(() => {
  const result = [];
  function visit(list, parent, depth, prefix) {
    list.forEach((node, index) => {
      const number = prefix + (index + 1);
      const row = { node, index, list, parent, depth, number };
      result.push(row);
      if (!collapsed.value.has(keyOf(node))) visit(node.children, row, depth + 1, number + ".");
    });
  }
  visit(props.nodes, null, 1, "");
  return result;
});
function rename(node) {
  active.value = keyOf(node);
  text.value = node.name;
  originalName.value = node.name;
  menu.value = null;
  nextTick(() => { nameInput.value?.focus(); nameInput.value?.select(); });
}
function finish(node) {
  if (active.value !== keyOf(node)) return;
  if (text.value.trim()) node.name = text.value.trim();
  active.value = null;
}
function add(list, index, parent) {
  const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
  const node = { id, name: "新工作项", children: [], key: id, source: null, planIndex: parent?.planIndex ?? 0 };
  if (parent) collapsed.value.delete(keyOf(parent));
  list.splice(index, 0, node);
  removed.value = null;
  rename(node);
}
function toggle(node) {
  const id = keyOf(node);
  if (collapsed.value.has(id)) collapsed.value.delete(id);
  else collapsed.value.add(id);
}
function move(row, list, index) {
  row.list.splice(row.index, 1);
  list.splice(index, 0, row.node);
  if (list === props.nodes && row.node.source === undefined) {
    Object.assign(row.node, { key: keyOf(row.node), source: null, planIndex: 0 });
  }
  removed.value = null;
  menu.value = null;
}
function indent(row) {
  const previous = row.list[row.index - 1];
  collapsed.value.delete(keyOf(previous));
  move(row, previous.children, previous.children.length);
}
function remove(row) {
  removed.value = { list: row.list, index: row.index, node: row.node };
  row.list.splice(row.index, 1);
  menu.value = null;
}
function undo() {
  const { list, index, node } = removed.value;
  list.splice(index, 0, node);
  removed.value = null;
}
</script>
<template>
  <section class="outline" aria-label="编辑计划模板" @keydown.esc="menu = null">
    <header><strong>工作项</strong><button type="button" @click="add(nodes, nodes.length)">＋ 新增一级工作项</button></header>
    <div class="items">
      <div v-for="row in rows" :key="keyOf(row.node)" class="item" :style="{ '--depth': row.depth - 1 }">
        <button v-if="row.node.children.length" type="button" class="fold" :aria-expanded="!collapsed.has(keyOf(row.node))" :aria-label="'展开或收起' + row.node.name" @click="toggle(row.node)">{{ collapsed.has(keyOf(row.node)) ? '▸' : '▾' }}</button>
        <span v-else class="leaf">·</span><small>{{ row.number }}</small>
        <input v-if="active === keyOf(row.node)" :ref="el => { if (el) nameInput = el }" v-model="text" aria-label="工作项名称" @blur="finish(row.node)" @keydown.enter.prevent="finish(row.node)" @keydown.esc.prevent="active = null">
        <button v-else type="button" class="name" title="点击修改名称" @click="rename(row.node)">{{ row.node.name }}</button>
        <select v-if="row.depth === 1 && row.node.source === null && plans?.length > 1" v-model="row.node.planIndex" aria-label="所属计划"><option v-for="(plan,i) in plans" :key="plan.id" :value="i">{{ plan.name }}</option></select>
        <button v-if="row.depth < 5" type="button" class="action" @click="add(row.node.children, row.node.children.length, row.node)">＋ 子项</button>
        <button type="button" class="action" :aria-expanded="menu === keyOf(row.node)" :aria-label="row.node.name + '的更多操作'" @click="menu = menu === keyOf(row.node) ? null : keyOf(row.node)">•••</button>
        <div v-if="menu === keyOf(row.node)" class="options">
          <button type="button" @click="add(row.list, row.index + 1, row.parent?.node)">新增同级</button>
          <button type="button" :disabled="!row.index" @click="move(row,row.list,row.index-1)">上移</button>
          <button type="button" :disabled="row.index === row.list.length - 1" @click="move(row,row.list,row.index+1)">下移</button>
          <button type="button" :disabled="!row.index || row.depth + height(row.node) > 5" @click="indent(row)">降一级</button>
          <button type="button" :disabled="!row.parent" @click="move(row,row.parent.list,row.parent.index+1)">升一级</button>
          <button type="button" class="danger" @click="remove(row)">删除</button>
        </div>
      </div>
      <p v-if="!rows.length">暂无工作项</p>
    </div>
    <footer><span aria-live="polite">{{ removed ? '已删除「' + removed.node.name + '」' : dirty ? '有未保存的修改' : '' }}</span>
      <button v-if="removed" type="button" @click="undo">撤销删除</button>
      <button type="button" class="cancel" @click="$emit('cancel')">取消</button>
      <button type="button" class="save" :disabled="!dirty" @click="$emit('save')">保存模板</button>
    </footer>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>
<style scoped>
.outline { color: #dce9f7; }
header,footer,.item,.options { display:flex; align-items:center; gap:8px; }
header,footer { padding:10px 14px; background:#16263e; }
header { justify-content:space-between; }
button { font:inherit; font-size:.87rem; cursor:pointer; color:#abdafa; background:transparent; border:1px solid #395370; border-radius:5px; padding:4px 10px; }
button:disabled { opacity:.42; cursor:default; }
button:hover:enabled,button:focus-visible { background:#263d58; }
.items { max-height:52vh; overflow:auto; }
.item { min-height:38px; padding:3px 12px 3px calc(10px + var(--depth) * 18px); border-bottom:1px solid #283b54; flex-wrap:wrap; }
.item:hover,.item:focus-within { background:#192c46; }
.fold,.leaf { width:20px; padding:0; text-align:center; border:0; color:#8baac6; }
small { color:#93abc2; font-variant-numeric:tabular-nums; }
.name,input { flex:1 1 6rem; min-width:0; text-align:left; }
.name { border:0; color:inherit; font-size:.95rem; overflow-wrap:anywhere; }
input { width:auto; padding:4px 9px; }
select { max-width:10rem; width:auto; }
.action { border-color:transparent; }
.options { flex-basis:100%; justify-content:flex-end; flex-wrap:wrap; padding:4px 0; }
.danger { color:#ffadac; }
footer { position:sticky; bottom:0; border-top:1px solid #34475f; flex-wrap:wrap; }
footer span { font-size:.83rem; color:#b2c5d9; overflow-wrap:anywhere; }
.cancel { margin-left:auto; }
.save { background:#28608a; color:white; }
p { margin:8px 14px; }
</style>
