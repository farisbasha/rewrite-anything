<script setup>
// components/list-errors.component.js + list-errors.html (rule forms.09): one line per message, field first, in the
// API's key order (ng-repeat over an object keeps for...in order in 1.5.11).
defineProps({ errors: { type: Object, default: undefined } });
</script>

<template><list-errors><ul class="error-messages" :class="{ 'ng-hide': !errors }">
  <div v-for="(fieldErrors, field) in errors" :key="field">
    <li v-for="(error, index) in fieldErrors" :key="index">
      {{field}} {{error}}
    </li>
  </div>
</ul>
</list-errors></template>
