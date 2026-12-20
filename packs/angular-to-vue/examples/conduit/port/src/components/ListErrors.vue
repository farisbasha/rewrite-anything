<script setup lang="ts">
// shared/components/list-errors.component. The input setter becomes a computed (comp.03). An empty list is still drawn as an
// empty <ul>: `@if (errorList)` tests an array, which is always truthy.
import { computed } from 'vue';
import type { Errors } from '../api/types';
import { errorLines } from '../lib/pipes';

const props = defineProps<{ errors: Errors | null }>();
const errorList = computed(() => errorLines(props.errors));
</script>

<template>
  <app-list-errors>
    <ul class="error-messages">
      <li v-for="error in errorList" :key="error">{{ error }}</li>
    </ul>
  </app-list-errors>
</template>
