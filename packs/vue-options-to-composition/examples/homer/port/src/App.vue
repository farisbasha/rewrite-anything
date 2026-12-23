<template>
  <div
    v-if="config"
    id="app"
    :class="[
      `theme-${config.theme}`,
      `page-${currentPage}`,
      `fa-width-${config.defaults.iconWidth}`,
      isDark ? 'dark' : 'light',
      !config.footer ? 'no-footer' : '',
    ]"
  >
    <DynamicTheme v-if="config.colors" :themes="config.colors" />
    <div id="bighead">
      <section v-if="config.header" class="first-line">
        <div v-cloak class="container">
          <div class="logo">
            <a v-if="config.logo" href="#">
              <Logo :src="config.logo" alt="dashboard logo" />
            </a>
            <Icon v-if="config.icon" :icon="config.icon" />
          </div>
          <div class="dashboard-title">
            <span class="headline">{{ config.subtitle }}</span>
            <h1>{{ config.title }}</h1>
          </div>
        </div>
      </section>

      <Navbar
        v-show="showNavbar"
        :open="showMenu"
        :links="config.links"
        @navbar-toggle="showMenu = !showMenu"
      >
        <DarkMode
          :default-value="config.defaults.colorTheme"
          @updated="isDark = $event"
        />

        <SettingToggle
          name="vlayout"
          icon="fa-list"
          icon-alt="fa-columns"
          :default-value="config.defaults.layout == 'columns'"
          @updated="vlayout = $event"
        />

        <SearchInput
          v-if="showNavbar"
          class="navbar-item"
          :hotkey="searchHotkey()"
          @input="filterServices($event)"
          @search-open="navigateToFirstService"
          @search-cancel="filterServices()"
        />
      </Navbar>
    </div>
    <section id="main-section" class="section">
      <div v-cloak class="container">
        <ConnectivityChecker
          v-if="connectivityCheck"
          ref="checker"
          :update-interval-ms="config.connectivityCheck.updateIntervalMs"
          @network-status-update="onNetworkStatus"
        />

        <GetStarted v-if="configurationNeeded" />

        <div :key="dashboardKey">
          <!-- Optional messages -->
          <Message :item="config.message" />

          <!-- Unified layout -->
          <div
            :class="['columns', 'is-multiline', { 'layout-vertical': vlayout }]"
          >
            <GroupHeader
              v-if="filter"
              :group="{ name: filter, icon: 'fas fa-search' }"
              class="column is-full group-title"
            />
            <ServiceGroup
              v-for="(group, groupIndex) in services"
              :key="`${currentPage}-${groupIndex}`"
              :group="group"
              :is-vertical="vlayout"
              :proxy="config.proxy"
              :columns="config.columns"
              :group-index="groupIndex"
            />
          </div>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="container">
        <div
          v-if="config.footer"
          class="content has-text-centered"
          v-html="config.footer"
        ></div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { computed, provide, ref, onBeforeUnmount, useTemplateRef } from "vue";
import { parse } from "yaml";
import merge from "lodash.merge";
import fetchOptions from "@/utils/fetchOptions.js";

import Navbar from "./components/Navbar.vue";
import GetStarted from "./components/GetStarted.vue";
import ConnectivityChecker from "./components/ConnectivityChecker.vue";
import ServiceGroup from "./components/ServiceGroup.vue";
import GroupHeader from "./components/GroupHeader.vue";
import Message from "./components/Message.vue";
import SearchInput from "./components/SearchInput.vue";
import SettingToggle from "./components/SettingToggle.vue";
import DarkMode from "./components/DarkMode.vue";
import DynamicTheme from "./components/DynamicTheme.vue";
import Logo from "./components/Logo.vue";
import Icon from "./components/Icon.vue";

import defaultConfig from "./assets/defaults.yml?raw";

defineOptions({ name: "App" });

// data (state.01, state.02: config and services are replaced whole, so ref, not reactive)
const loaded = ref(false);
const currentPage = ref(null);
const builds = ref(0);
const failed = ref(false);
const dashboardKey = ref(0);
const configNotFound = ref(false);
const config = ref(null);
const services = ref(null);
const offline = ref(false);
const filter = ref("");
const vlayout = ref(true);
const isDark = ref(null);
const showMenu = ref(false);

// The parent calls checkOffline() on this child (comp.04, comp.05)
const checker = useTemplateRef("checker");

// provide() with getters, the shape the consumers call (inject.01)
provide("config", () => config.value);
provide("isDark", () => isDark.value);

const configurationNeeded = computed(
  () => (loaded.value && !services.value) || configNotFound.value,
);
const showNavbar = computed(
  () => config.value.navbar ?? Boolean(config.value.links),
);
const connectivityCheck = computed(
  () =>
    config.value.connectivityCheck?.enabled ??
    Boolean(config.value.connectivityCheck),
);

function searchHotkey() {
  if (config.value.hotkey && config.value.hotkey.search) {
    return config.value.hotkey.search;
  }
}

function onNetworkStatus(isOffline) {
  const reconnected = offline.value && !isOffline;
  offline.value = isOffline;
  if (reconnected && failed.value) {
    buildDashboard();
  } else if (reconnected) {
    dashboardKey.value++;
  }
}

async function buildDashboard() {
  showMenu.value = false;
  const build = ++builds.value;
  const page = window.location.hash.substring(1) || "default";
  const defaults = parse(defaultConfig);
  let newConfig;
  let notFound = false;
  let hasFailed = false;
  try {
    const configs = [await getConfig()];
    if (page !== "default") {
      configs.push(await getConfig(`assets/${page}.yml`));
    }
    notFound = configs.includes(null);
    newConfig = Object.assign({}, ...configs, {
      defaults: Object.assign({}, ...configs.map((c) => c?.defaults)),
    });
  } catch (error) {
    console.log(error);
    hasFailed = true;
    newConfig = handleErrors("⚠️ Error loading configuration", error);
  }
  if (build !== builds.value) {
    return;
  }
  configNotFound.value = notFound;
  failed.value = hasFailed;
  if (hasFailed) {
    checker.value?.checkOffline();
  }
  currentPage.value = page;
  config.value = merge(defaults, newConfig);
  filterServices(filter.value);

  document.title =
    config.value.documentTitle ||
    [config.value.title, config.value.subtitle].filter(Boolean).join(" | ");

  if (config.value.stylesheet) {
    let stylesheet = "";
    let addtionnal_styles = config.value.stylesheet;
    if (!Array.isArray(config.value.stylesheet)) {
      addtionnal_styles = [addtionnal_styles];
    }
    for (const file of addtionnal_styles) {
      stylesheet += `@import "${file}";`;
    }
    createStylesheet(stylesheet);
  }
}

function getConfig(source = "assets/config.yml", chain = []) {
  const { url, ...item } =
    typeof source === "string" ? { url: source } : source;
  const address = new URL(url, window.location.href).href;
  if (chain.includes(address)) {
    throw Error(`externalConfig loops back to ${url}`);
  }
  const options = fetchOptions({ item, init: { cache: "no-cache" } });
  const request = fetch(url, options).catch((error) => {
    throw Error(`Couldn't reach ${url}`, { cause: error });
  });

  return request.then((response) => {
    if (!chain.length && (response.status == 404 || response.redirected)) {
      return null;
    }

    if (!response.ok) {
      throw Error(`HTTP ${response.status} for ${url}`);
    }

    return response
      .text()
      .then((body) => {
        if (chain.length && /^\s*<[!a-z]/i.test(body)) {
          throw Error(
            `externalConfig ${url} returned a web page, likely a login page`,
          );
        }
        return parse(body, { merge: true, maxAliasCount: 1000 });
      })
      .then(function (loadedConfig) {
        if (
          chain.length &&
          (typeof loadedConfig !== "object" || Array.isArray(loadedConfig))
        ) {
          throw Error(`externalConfig ${url} didn't return a configuration`);
        }
        if (loadedConfig?.externalConfig) {
          return getConfig(loadedConfig.externalConfig, [...chain, address]);
        }
        return loadedConfig ?? {};
      });
  });
}

function matchesFilter(entry) {
  const needle = filter.value.toLowerCase();
  return ["name", "subtitle", "tag", "keywords"].some((key) =>
    `${entry[key] ?? ""}`.toLowerCase().includes(needle),
  );
}

function navigateToFirstService(target) {
  try {
    const service = services.value[0].items[0];
    window.open(service.url, target || service.target || "_self");
  } catch {
    console.warn("fail to open service");
  }
}

function filterServices(value) {
  filter.value = value;

  if (!value) {
    services.value = config.value.services;
    return;
  }

  services.value = (config.value.services ?? [])
    .map((group) => ({
      ...group,
      items: (group.items ?? []).filter(
        (item) => matchesFilter(group) || matchesFilter(item),
      ),
    }))
    .filter((group) => group.items.length);
}

function handleErrors(title, content) {
  return {
    message: {
      title: title,
      style: "is-danger",
      content: content,
    },
  };
}

function createStylesheet(css) {
  let style = document.createElement("style");
  style.appendChild(document.createTextNode(css));
  document.head.appendChild(style);
}

// created: an async function in the Options API; called, not awaited, so the component stays synchronous (life.01, life.02)
buildDashboard();
window.onhashchange = buildDashboard; // life.05
loaded.value = true;
console.info(`Homer v${__APP_VERSION__}`);

onBeforeUnmount(() => {
  window.onhashchange = null;
});
</script>
