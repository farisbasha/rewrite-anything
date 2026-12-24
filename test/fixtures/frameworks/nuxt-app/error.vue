<script setup lang="ts">
defineProps<{ error: { statusCode: number } }>();
</script>

<template><h1>{{ error.statusCode }}</h1></template>
