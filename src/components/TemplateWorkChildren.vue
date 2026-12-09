<script setup>
defineProps({ nodes: Array, depth: Number, editing: Boolean });
function append(nodes) {
  nodes.push({ id: crypto.getRandomValues(new Uint32Array(4)).join("-"), name: "", children: [] });
}
</script>

<template>
  <ul v-if="nodes.length" class="child-work">
    <li v-for="(node, index) in nodes" :key="node.id">
      <div v-if="editing" class="node-controls">
        <label>{{ depth }} 级工作项<input v-model.trim="node.name" required></label>
        <button v-if="depth < 5" type="button" class="ghost small" @click="append(node.children)">新增子项</button>
        <button type="button" class="ghost small" @click="nodes.splice(index, 1)">删除</button>
      </div>
      <span v-else>{{ node.name }}</span>
      <TemplateWorkChildren v-if="depth < 5" :nodes="node.children" :depth="depth + 1" :editing="editing" />
    </li>
  </ul>
</template>

<style scoped>
.child-work { list-style: none; margin: .4rem 0 .4rem .8rem; padding-left: .8rem; border-left: 1px solid #385777; }
.child-work li { padding: .3rem 0; }
.node-controls, .node-controls label { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem; }
.node-controls label { flex: 1 1 12rem; }
.node-controls input { flex: 1; min-width: 6rem; }
</style>
