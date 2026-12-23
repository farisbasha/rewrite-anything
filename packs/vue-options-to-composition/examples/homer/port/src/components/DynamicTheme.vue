<template>
  <DynamicStyle>
    :root, body #app.light {
    {{ getVars(themes.light) }}
    } @media (prefers-color-scheme: light), (prefers-color-scheme:
    no-preference) { :root, body #app {
    {{ getVars(themes.light) }}
    } } body #app.dark {
    {{ getVars(themes.dark) }}
    } @media (prefers-color-scheme: dark) { :root, body #app {
    {{ getVars(themes.dark) }}
    } }
  </DynamicStyle>
</template>

<script setup>
defineOptions({ name: "DynamicTheme" });

defineProps({
  themes: Object,
});

function getVars(theme) {
  let vars = [];
  for (const themeVars in theme) {
    let value = theme[themeVars];
    if (!value) {
      value = "initial";
    } else if (themeVars == "background-image") {
      value = `url(${theme[themeVars]})`;
    }
    vars.push(`--${themeVars}: ${value}`);
  }
  return vars.join(";");
}
</script>
