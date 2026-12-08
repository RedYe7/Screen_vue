<script setup>
defineProps({ dateLabel: String, note: String, rows: Array });
</script>
<template>
  <div class="launch-day-board">
    <div class="launch-day-header">
      <strong>{{ dateLabel }}</strong>
      <span>{{ note }}</span>
    </div>

    <div v-for="row in rows" :key="row.id" class="launch-row">
      <div class="launch-time">{{ row.timeRange }}</div>
      <div class="launch-task">{{ row.title }}</div>
      <div class="launch-post">{{ row.post }}</div>
      <div class="launch-action">{{ row.action }}</div>
    </div>
  </div>
</template>
