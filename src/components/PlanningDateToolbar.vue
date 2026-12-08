<script setup>
import { ganttZoomLevels } from "../data/ganttZoomLevels";
const center = defineModel("center", { type: String });
const level = defineModel("level", { type: Number });
defineEmits(["today", "reset"]);
</script>
<template>
  <div class="gantt-toolbar">
    <label>
      <span>中心日期</span>
      <input v-model="center" type="date">
    </label>
    <button class="ghost small" type="button" :disabled="level >= ganttZoomLevels.length - 1" @click="level++">放大</button>
    <button class="ghost small" type="button" :disabled="level <= 0" @click="level--">缩小</button>
    <button class="ghost small" type="button" @click="$emit('today')">今日</button>
    <button class="ghost small" type="button" @click="$emit('reset')">重置视图</button>
    <span class="chip active">{{ ganttZoomLevels[level].label }}视图 / {{ ganttZoomLevels[level].days }} 天</span>
  </div>
</template>
