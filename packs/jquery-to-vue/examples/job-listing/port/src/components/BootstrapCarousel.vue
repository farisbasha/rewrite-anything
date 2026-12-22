<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';

/**
 * Bootstrap 4's carousel (`data-ride="carousel"`, carousel.01), rendered from an index: the arrows and the indicators move
 * `active`, and it slides on its own every 5 s (Bootstrap's `interval` default); a slide by hand restarts that interval. The
 * interval is cleared when the component goes (plugins.08).
 */
const SLIDES = ['images/home1.jpg', 'images/home2.jpg', 'images/home3.jpg'];
const active = ref(0);
// Bootstrap's `removeClass('active')` leaves an empty `class` attribute on an indicator that had it; one that never had it has
// none. A `:class` binding would write `class=""` on all of them, so the attributes come from an object (`v-bind`).
const touched = ref(new Set<number>([0]));
const indicator = (n: number): Record<string, string> =>
  n === active.value ? { class: 'active' } : touched.value.has(n) ? { class: '' } : {};

let timer: number | undefined;
const go = (to: number) => {
  touched.value = new Set(touched.value).add(active.value);
  active.value = (to + SLIDES.length) % SLIDES.length;
};
const cycle = () => {
  window.clearInterval(timer);
  timer = window.setInterval(() => go(active.value + 1), 5000);
};
const slide = (to: number) => {
  go(to);
  cycle();
};
onMounted(cycle);
onUnmounted(() => window.clearInterval(timer));
</script>

<template>
      <div id="carouselExampleCaptions" class="carousel slide" data-ride="carousel">
        <ol class="carousel-indicators">
          <li v-for="(_, n) in SLIDES" :key="n" data-target="#carouselExampleCaptions" :data-slide-to="n" v-bind="indicator(n)" @click="slide(n)"></li>
        </ol>
        <div class="carousel-inner">
          <div v-for="(src, n) in SLIDES" :key="src" :class="n === active ? 'carousel-item active' : 'carousel-item'">
            <img :src="src" class="d-block w-100" alt="display image">
          </div>
        </div>
        <a class="carousel-control-prev" href="#carouselExampleCaptions" role="button" data-slide="prev" @click.prevent="slide(active - 1)">
          <span class="carousel-control-prev-icon" aria-hidden="true"></span>
          <span class="sr-only">Previous</span>
        </a>
        <a class="carousel-control-next" href="#carouselExampleCaptions" role="button" data-slide="next" @click.prevent="slide(active + 1)">
          <span class="carousel-control-next-icon" aria-hidden="true"></span>
          <span class="sr-only">Next</span>
        </a>
      </div>
</template>
