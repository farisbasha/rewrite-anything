<script setup lang="ts">
const route = useRoute();
const { data } = await useAsyncData('user', () => $fetch(`/api/items/${route.params.id}`));
</script>

<template><p>{{ data }}</p></template>
