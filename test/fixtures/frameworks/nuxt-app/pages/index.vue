<script setup lang="ts">
const { data } = await useFetch('/api/items');
</script>

<template><ul><li v-for="i in data" :key="i.id">{{ i.name }}</li></ul></template>
