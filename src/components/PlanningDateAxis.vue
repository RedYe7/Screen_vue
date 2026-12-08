<script setup>
defineProps({ cells: Array });
defineEmits(["select"]);
</script>
<template>
  <div class="gantt-date-axis">
    <button
      v-for="cell in cells"
      :key="cell.dateIso"
      class="gantt-date-cell"
      :class="{ today: cell.isToday, weekend: cell.isWeekend, holiday: Boolean(cell.holidayLabel), 'has-key-node': cell.keyNodes.length }"
      :style="{ left: cell.leftPercent + '%', width: cell.widthPercent + '%' }"
      type="button"
      @click="$emit('select', cell.dateIso)"
    >
      <strong>{{ cell.dayLabel }}</strong>
      <span>{{ cell.weekdayLabel }}</span>
      <small v-if="cell.holidayLabel">{{ cell.holidayLabel }}</small>
      <em
        v-for="node in cell.keyNodes.slice(0, 2)"
        :key="node.id"
        class="gantt-key-node"
        :class="{ blocking: node.blockScheduling }"
        @click.stop="$emit('select', cell.dateIso, node)"
      >
        {{ node.isGlobal ? "全局" : "关键" }}
      </em>
    </button>
  </div>
</template>
