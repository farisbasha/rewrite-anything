<script setup>
// components/article-helpers/list-pagination.component.js + list-pagination.html. $scope.$emit('setPageTo', n) up to
// <article-list> becomes the event `setPageTo` (rule comp.11).
defineProps({ totalPages: { type: Number, default: undefined }, currentPage: { type: Number, default: undefined } });
const emit = defineEmits(['setPageTo']);

function pageRange(total) {
  const pages = [];
  for (let i = 0; i < total; i++) {
    pages.push(i + 1);
  }
  return pages;
}

function changePage(number) {
  emit('setPageTo', number);
}
</script>

<template><list-pagination><nav>
  <ul class="pagination">

    <li class="page-item"
      :class="{active: pageNumber === currentPage }"
      v-for="pageNumber in pageRange(totalPages)" :key="pageNumber"
      @click="changePage(pageNumber)">

      <a class="page-link" href="" @click.prevent>{{ pageNumber }}</a>

    </li>

  </ul>
</nav>
</list-pagination></template>
