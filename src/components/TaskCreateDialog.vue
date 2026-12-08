<script setup>
import { onMounted, ref } from "vue";

const emit = defineEmits(["cancel"]);
const dialog = ref(null);
onMounted(() => dialog.value.showModal());
</script>

<template>
  <dialog ref="dialog" class="modal-card create-task-dialog" aria-labelledby="create-task-title" @cancel.prevent="emit('cancel')">
    <header class="panel-head"><h3 id="create-task-title">新增任务</h3></header>
    <slot />
  </dialog>
</template>

<style scoped>
.create-task-dialog { width: min(1440px, calc(100% - 32px)); margin: auto; color: var(--ui-text-primary); }
.create-task-dialog::backdrop { background: var(--ui-dialog-mask); }
</style>
