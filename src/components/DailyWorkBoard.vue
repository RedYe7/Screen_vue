<script setup>
defineProps({ dateLabel: String, note: String, rows: Array, editable: Boolean });
defineEmits(["edit"]);
</script>
<template>
  <div class="launch-day-board">
    <div class="launch-day-header">
      <strong>{{ dateLabel }}</strong>
      <span>{{ note }}</span>
    </div>

    <component :is="editable ? 'button' : 'div'" :type="editable ? 'button' : undefined" @click="editable && $emit('edit', row.id)" v-for="row in rows" :key="row.id" class="launch-row">
      <div class="launch-time">{{ row.timeRange }}</div>
      <div class="launch-task">{{ row.title }}</div>
      <div class="launch-post">{{ row.post }}</div>
      <div class="launch-action">{{ row.action }}</div>
    </component>
  </div>
</template>

<style scoped>
button.launch-row { width:100%; text-align:left; font:inherit; color:inherit; border:0; cursor:pointer; }
button.launch-row:hover, button.launch-row:focus-visible { outline:1px solid #70c5ec; outline-offset:-2px; }
</style>
