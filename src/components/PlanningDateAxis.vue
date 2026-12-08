<script setup>
defineProps({ cells: Array });
defineEmits(["select"]);
</script>

<template>
  <div class="gantt-date-axis">
    <div
      v-for="cell in cells"
      :key="cell.dateIso"
      class="gantt-date-cell"
      :class="{ today: cell.isToday, weekend: cell.isWeekend, holiday: Boolean(cell.holidayLabel), 'has-key-node': cell.keyNodes.length }"
      :style="{ width: cell.widthPercent + '%' }"
    >
      <button class="date-label" type="button" :aria-label="cell.dateIso" @click="$emit('select', cell.dateIso)">
        <strong>{{ cell.dayLabel }}</strong>
        <span>{{ cell.weekdayLabel }}</span>
        <small v-if="cell.holidayLabel">{{ cell.holidayLabel }}</small>
      </button>
      <button
        v-for="node in cell.keyNodes"
        :key="node.id"
        class="gantt-key-node"
        :class="{ blocking: node.blockScheduling }"
        :title="node.title"
        type="button"
        @click="$emit('select', cell.dateIso, node)"
      >{{ node.title }}</button>
    </div>
  </div>
</template>

<style scoped>
.gantt-date-axis { display: flex; }
.gantt-date-cell { position: relative; min-width: 0; box-sizing: border-box; grid-template-columns: minmax(0, 1fr); }
.date-label { display: grid; gap: 2px; padding: 0; border: 0; background: transparent; text-align: left; color: inherit; }
.date-label::after { content: ""; position: absolute; inset: 0; }
.gantt-key-node { position: relative; z-index: 1; display: block; max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-align: left; }
</style>
