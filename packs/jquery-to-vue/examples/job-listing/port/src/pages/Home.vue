<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { type Job, request } from '../api';
import BootstrapCarousel from '../components/BootstrapCarousel.vue';
import PublicNav from '../components/PublicNav.vue';
import SiteFooter from '../components/SiteFooter.vue';

/** The original's `truncateString`: it keeps one character more than it says (slice to n + 1), then adds "...". */
function truncateString(s: string, n: number) {
  if (s.length <= n) return s;
  return `${s.slice(0, n + 1)}...`;
}

// `$.ajax` GET /jobs in the ready handler, one card appended per job (dom.01, dom.10); a failed request shows no card (ajax.01)
const jobs = ref<Job[]>([]);
onMounted(async () => {
  const list = await request<Job[]>('GET', '/jobs');
  if (list?.length) jobs.value = list;
});
</script>

<template>
  <PublicNav />
  <main>
    <div class="bd-example">
      <BootstrapCarousel />
    </div>
    <div class="container">
      <div id="job_listing" class="row">
            <div v-for="job in jobs" :key="job.id" class="col-md-6" style="width: 30rem;">
              <div class="card">
                <div class="card-body">
                  <h4 class="card-title">{{ job.title }}</h4>
                  <p class="card-text">{{ truncateString(job.description, 90) }}</p>
                  <p class="card-text">
                    <span>#</span><span class="price">{{ job.amount }}</span>
                    <span class="date">{{ job.posted_date }}</span>
                  </p>
                  <a :href="`single.html?id=${job.id}`" class="btn btn-view">View</a>
                </div>
              </div>
            </div>
      </div>
    </div>
  </main>
  <SiteFooter />
</template>
