<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { type Job, request } from '../api';
import PublicNav from '../components/PublicNav.vue';
import SiteFooter from '../components/SiteFooter.vue';

const job = ref<Job | undefined>(undefined);
onMounted(async () => {
  // the original reads the id from the address by hand: the part after "?", without its first three characters ("id=")
  const jobId = window.location.href.split('?')[1].slice(3);
  const list = await request<Job[]>('GET', '/jobs');
  // biome-ignore lint/suspicious/noDoubleEquals: the original compares with ==, a number id against the string from the address
  if (list?.length) job.value = list.find((j) => j.id == jobId);
});
</script>

<!--
  Each field is written as the browser builds it from the original's `<p><h6>Label</h6>value</p>`: a heading cannot sit inside a
  paragraph, so the parser closes the paragraph before the heading and turns the stray `</p>` into a new empty one (dom.15).
-->
<template>
  <PublicNav />
  <main class="mt-3">
    <div class="container">
      <div class="wrapper pt-5 pb-5">
        <template v-if="job">
          <div class="row">
            <div class="col-md-8 offset-md-2"><h2>{{ job.title }}</h2></div>
          </div>
          <div class="row">
            <div class="col-md-8 offset-md-2">
              <p>
                {{ job.description }}
              </p>
            </div>
          </div>
          <div class="row">
            <div class="col-sm-6 col-md-4 offset-md-2">
              <p></p><h6>Posted Date</h6>{{ job.posted_date }}<p></p>
            </div>
            <div class="col-sm-6 col-md-4">
              <p></p><h6>Job Type</h6>{{ job.job_type }}<p></p>
            </div>
          </div>
          <div class="row">
            <div class="col-sm-6 col-md-4 offset-md-2">
                <p></p><h6>Industry</h6>{{ job.industry }}<p></p>
            </div>
            <div class="col-sm-6 col-md-4">
              <p></p><h6>Company</h6>{{ job.company }}<p></p>
            </div>
          </div>
          <div class="row">
            <div class="col-sm-6 col-md-4 offset-md-2">
              <p></p><h6>Location</h6>{{ job.location }}<p></p>
            </div>
            <div class="col-sm-6 col-md-4">
              <p></p><h6>Salary</h6>#{{ job.amount }}<p></p>
            </div>
          </div>
        </template>
      </div>
    </div>
  </main>
  <SiteFooter class="mt-3" />
</template>
