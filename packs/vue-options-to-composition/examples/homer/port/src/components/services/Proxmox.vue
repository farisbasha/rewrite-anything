<template>
  <Generic :item="item" :badges="badges">
    <template v-if="serverError === false" #subtitle>
      <div
        class="metrics"
        :class="{
          'is-size-7-mobile': item.small_font_on_small_screens,
          'is-small': item.small_font_on_desktop,
        }"
      >
        <span v-if="isValueShown('vms') && vms" class="margined"
          >VMs:
          <span class="is-number"
            ><span class="has-text-weight-bold">{{ vms.running }}</span
            ><span v-if="isValueShown('vms_total')"
              >/{{ vms.total }}</span
            ></span
          ></span
        >
        <span v-if="isValueShown('lxcs') && lxcs?.total" class="margined"
          >LXCs:
          <span class="is-number"
            ><span class="has-text-weight-bold">{{ lxcs.running }}</span
            ><span v-if="isValueShown('lxcs_total')"
              >/{{ lxcs.total }}</span
            ></span
          ></span
        >
        <span v-if="isValueShown('disk')" class="margined"
          >Disk:
          <span
            class="has-text-weight-bold is-number"
            :class="statusClass(diskUsed)"
            >{{ displayPercent(diskUsed, decimals) }}</span
          ></span
        >
        <span v-if="isValueShown('mem')" class="margined"
          >Mem:
          <span
            class="has-text-weight-bold is-number"
            :class="statusClass(memoryUsed)"
            >{{ displayPercent(memoryUsed, decimals) }}</span
          ></span
        >
        <span v-if="isValueShown('cpu')" class="margined"
          >CPU:
          <span
            class="has-text-weight-bold is-number"
            :class="statusClass(cpuUsed)"
            >{{ displayPercent(cpuUsed, decimals) }}</span
          ></span
        >
      </div>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayPercent } from "@/utils/format.js";

defineOptions({ name: "Proxmox" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const {
  serverError,
  load,
  fetch,
  isValueShown,
  optional,
  connectionBadge,
  start,
} = useService(props, { name: "Proxmox" });

const vms = ref(null);
const lxcs = ref(null);
const memoryUsed = ref(0);
const diskUsed = ref(0);
const cpuUsed = ref(0);

const badges = computed(() => {
  return [connectionBadge()];
});
const options = computed(() => {
  return { headers: { Authorization: props.item.api_token } };
});
const decimals = computed(() => {
  return props.item.hide_decimals ? 0 : 1;
});

// The two data fields fetchGuests can name, looked up by key
const guestRefs = { vms, lxcs };

function statusClass(value) {
  const shown = Number(value.toFixed(decimals.value));
  if (shown > props.item.danger_value) return "danger";
  if (shown > props.item.warning_value) return "warning";
  return "healthy";
}

async function fetchData() {
  await load(fetchNode());
  if (!serverError.value) {
    await Promise.all([fetchGuests("vms", "qemu"), fetchGuests("lxcs", "lxc")]);
  }
}

async function fetchNode() {
  const status = await fetch(
    `/api2/json/nodes/${props.item.node}/status`,
    options.value,
  );
  memoryUsed.value = (status.data.memory.used * 100) / status.data.memory.total;
  diskUsed.value = (status.data.rootfs.used * 100) / status.data.rootfs.total;
  cpuUsed.value = status.data.cpu * 100;
}

async function fetchGuests(key, type) {
  if (!isValueShown(key)) {
    return;
  }
  const guests = await optional(
    fetch(`/api2/json/nodes/${props.item.node}/${type}`, options.value),
  );
  const list = guests?.data ?? [];
  guestRefs[key].value = guests && {
    total: list.length,
    running: list.filter((guest) => guest.status === "running").length,
  };
}

start({ fetchData });
</script>

<style scoped lang="scss">
.healthy {
  color: var(--status-online);
}
.warning {
  color: var(--status-warning);
}
.danger {
  color: var(--status-offline);
}
.metrics .margined:not(:first-child) {
  margin-left: 0.3rem;
}
.is-small {
  font-size: small;
}
</style>
