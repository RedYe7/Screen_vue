<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { usePlatformState } from "../composables/usePlatformState";
import logo from "../assets/ui-spec/icon-logo.png";
import messageIcon from "../assets/ui-spec/icon-message.png";
import userIcon from "../assets/ui-spec/icon-user.png";
import homeIcon from "../assets/ui-spec/icon-go-home.png";

const { currentUser, logout, showToast } = usePlatformState();
const productName = "智能流程辅助管理";
const logoutButton = ref(null);
const cancelButton = ref(null);
const confirmButton = ref(null);
const now = ref(new Date());
const logoutConfirmOpen = ref(false);
let timerId = null;

onMounted(() => {
  timerId = window.setInterval(() => {
    now.value = new Date();
  }, 1000);
});

onBeforeUnmount(() => {
  if (timerId) window.clearInterval(timerId);
});

const timeLabel = () =>
  new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now.value);

const dateLabel = () => {
  const date = now.value;
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
};

watch(logoutConfirmOpen, async (open) => {
  await nextTick();
  (open ? cancelButton : logoutButton).value?.focus();
});

function requestLogout() {
  logoutConfirmOpen.value = true;
}

function confirmLogout() {
  logoutConfirmOpen.value = false;
  logout();
  window.location.hash = "#/login";
}
</script>

<template>
  <header class="platform-header">
    <div class="platform-brand">
      <img :src="logo" alt="" width="36" height="44">
      <strong :aria-label="productName"><span v-for="(letter, index) in productName" :key="index" aria-hidden="true">{{ letter }}</span></strong>
    </div>
    <div class="platform-actions">
      <div class="platform-clock">
        <time :aria-label="timeLabel()"><span v-for="(digit, index) in timeLabel()" :key="index" aria-hidden="true">{{ digit }}</span></time>
        <time :datetime="dateLabel()" :aria-label="dateLabel()"><span v-for="(digit, index) in dateLabel()" :key="index" aria-hidden="true">{{ digit }}</span></time>
      </div>
      <template v-if="currentUser">
        <button type="button" class="platform-icon" aria-label="消息" title="消息" @click="showToast('暂无新消息')">
          <img :src="messageIcon" alt="" width="20" height="22">
        </button>
        <span class="platform-user"><img :src="userIcon" alt="" width="21" height="21">{{ currentUser.username }}</span>
        <button ref="logoutButton" type="button" class="platform-icon" aria-label="退出登录" title="返回登录页" @click="requestLogout">
          <img :src="homeIcon" alt="" width="23" height="20">
        </button>
      </template>
    </div>
  </header>

  <div class="modal-overlay" :class="{ open: logoutConfirmOpen }" @click.self="logoutConfirmOpen = false">
    <div class="modal-card confirm-dialog" role="dialog" aria-modal="true" aria-label="退出登录" @keydown.esc="logoutConfirmOpen = false">
      <h3>确定退出？</h3>
      <p class="muted">退出后将返回登录页面，当前已保存的数据不会丢失。</p>
      <div class="button-row" style="margin-top: 18px;">
        <button ref="cancelButton" class="ghost" type="button" @keydown.shift.tab.prevent="confirmButton?.focus()" @click="logoutConfirmOpen = false">取消</button>
        <button ref="confirmButton" class="button" type="button" @keydown.tab.exact.prevent="cancelButton?.focus()" @click="confirmLogout">确认退出</button>
      </div>
    </div>
  </div>
</template>
