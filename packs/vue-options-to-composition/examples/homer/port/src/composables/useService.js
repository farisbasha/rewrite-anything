// The Composition API form of the original's src/mixins/service.js (mixin.01 to mixin.08).
//
// Use it in two steps, because a mixin's `created` calls `this.fetchData`, which the card declares after the mixin was applied
// (mixin.10):
//
//   const props = defineProps({ item: Object, proxy: Object });          // the mixin's props (mixin.02)
//   const { serverError, load, fetch, start } = useService(props, { name: "Ping" });
//   const rtt = ref(null);                                                // the card's own data
//   function fetchData() { return load(fetch("/")); }
//   start({ fetchData });                                                 // the mixin's created, then beforeMount
//
// `start()` is the mixin's `created` (endpoint, then fetchData) and registers its `beforeMount` (the update scheduler); code
// after it in the card is the card's own `created`, which the Options API ran after the mixin's (mixin.04).
import { computed, inject, onBeforeMount, onBeforeUnmount, ref } from "vue";
import updateScheduler from "@/utils/updateScheduler.js";
import fetchOptions from "@/utils/fetchOptions.js";

// The scheduler (unchanged from the original) identifies what it is given by `_uid` or `$.uid`, names it with `$options.name`
// and `item.name` in its log, and calls the method with it as `this`. A card has no `this` here: each one gets a stable key
// object with those fields (mixin.06). Numbering starts at 1: the scheduler reads `_uid || $.uid`, so 0 would not count.
let lastKey = 0;
export function schedulerKey(name, item = () => undefined) {
  return {
    _uid: ++lastKey,
    $options: { name },
    get item() {
      return item();
    },
  };
}

export function useService(props, { name, autoUpdate = true } = {}) {
  // Inject global config from parent components. A function default is a factory in the Options API (inject.03).
  const config = inject("config", () => ({}), true);
  const globalConfig = computed(() => config() || {});

  // Every card declared `serverError: null` in its data; the mixin's methods write it (mixin.08).
  const serverError = ref(null);
  // Set in `created`, never shown: not reactive (state.04).
  let endpoint;
  const key = schedulerKey(name, () => props.item);

  function isValueShown(key) {
    return !(props.item.hide || []).includes(key);
  }

  function reachabilityStatus() {
    if (serverError.value === null || serverError.value === undefined) {
      return null;
    }
    return serverError.value
      ? { state: "offline", label: "offline" }
      : { state: "online", label: "online" };
  }

  async function load(...requests) {
    let failed = false;
    await Promise.all(
      requests.map((request) =>
        request.catch((e) => {
          console.error(e);
          failed = true;
        }),
      ),
    );
    serverError.value = failed;
  }

  function requireConfig(...keys) {
    const missing = keys.filter((key) => !props.item[key]);
    if (!missing.length) {
      return true;
    }
    console.error(
      `Missing ${missing.join(", ")} in config.yml for the "${props.item.name || props.item.type}" entry.`,
    );
    serverError.value = true;
    return false;
  }

  function connectionBadge() {
    return {
      key: "serverError",
      label: `Connection error to the ${props.item.type} API, check the url and credentials in config.yml`,
      value: serverError.value ? "?" : null,
      tone: "danger",
    };
  }

  function optional(request) {
    return request.catch((e) => {
      console.warn(e);
      return null;
    });
  }

  function serviceFetch(path, init, json = true) {
    const options = fetchOptions({
      proxy: props.proxy,
      item: props.item,
      init: { cache: "no-cache", ...init },
    });

    if (path.startsWith("/")) {
      path = path.slice(1);
    }

    let url = endpoint;

    if (path) {
      url = `${endpoint}/${path}`;
    }

    return fetch(url, options).then((response) => {
      let success = response.ok;
      if (Array.isArray(props.item.successCodes)) {
        success = props.item.successCodes.includes(response.status);
      }

      if (!success) {
        throw new Error(
          `Failed to fetch resource: (${response.status} error)`,
          { cause: response },
        );
      }

      return json ? response.json() : response.text();
    });
  }

  function getGlobalUpdateInterval() {
    const globalAutoUpdate = globalConfig.value.updateIntervalMs;

    // If auto-update is not configured globally, disable
    if (!globalAutoUpdate) {
      return 0;
    }

    return parseInt(globalAutoUpdate, 10) || 0;
  }

  function getUpdateInterval() {
    let intervalKey = "updateIntervalMs";

    if (!Object.hasOwn(props.item, intervalKey)) {
      const deprecatedKeys = [
        "checkInterval",
        "downloadInterval",
        "rateInterval",
        "torrentInterval",
        "updateInterval",
      ];

      for (const key of deprecatedKeys) {
        if (Object.hasOwn(props.item, key)) {
          console.warn(
            `[DEPRECATED] Service "${props.item.name || "unknown"}" uses deprecated config key "${key}". ` +
              `Please use "${intervalKey}" instead. Support for "${key}" will be removed in a future version.`,
          );
          intervalKey = key;
          break;
        }
      }
    }

    let interval = props.item[intervalKey];

    // Check if auto-update is explicitly disabled for this service
    if (interval === false || interval === 0) {
      return 0;
    }

    // Use service-specific interval if defined
    if (interval) {
      return parseInt(interval, 10) || 0;
    }

    // Use global auto-update configuration
    return getGlobalUpdateInterval();
  }

  function initAutoUpdate(method) {
    // The card's own option `autoUpdate: false` (mixin.07)
    if (autoUpdate === false) {
      return;
    }

    if (typeof method !== "function") {
      return;
    }

    const interval = getUpdateInterval();
    if (interval <= 0) {
      return;
    }
    updateScheduler.register(key, interval, method);
  }

  // The mixin's `created` and `beforeMount`. `autoUpdateMethod` is a getter: a card's own `created` ran after the mixin's and
  // could still pick the method, which the mixin read in `beforeMount` (mixin.05).
  function start({ fetchData, autoUpdateMethod } = {}) {
    // Custom service often consume info from an API using the item link (url) as a base url,
    // but sometimes the base url is different. An optional alternative URL can be provided with the "endpoint" key.
    endpoint = props.item.endpoint || props.item.url;

    if (endpoint && endpoint.endsWith("/")) {
      endpoint = endpoint.slice(0, -1);
    }

    if (typeof fetchData === "function") {
      fetchData();
    }

    onBeforeMount(() => {
      // Initialize auto-update if configured
      initAutoUpdate(autoUpdateMethod?.() ?? fetchData);
    });
  }

  onBeforeUnmount(() => {
    // Clean up auto-update registration
    updateScheduler.unregister(key);
  });

  return {
    config,
    globalConfig,
    serverError,
    endpoint: () => endpoint,
    isValueShown,
    reachabilityStatus,
    load,
    requireConfig,
    connectionBadge,
    optional,
    fetch: serviceFetch,
    getUpdateInterval,
    start,
  };
}
