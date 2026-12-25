<p>Don't panic, it's only a note.</p>

<script lang="ts">
  async function load() {
    return fetch('/api/note');
  }
</script>

<button onclick={load}>load</button>
