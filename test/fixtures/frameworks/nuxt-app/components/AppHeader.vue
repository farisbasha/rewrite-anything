<script setup lang="ts">
const me = await $fetch('/api/me');
</script>

<!-- useFetch('/api/never-called') is only a comment -->
<template><header>{{ me }}</header></template>
