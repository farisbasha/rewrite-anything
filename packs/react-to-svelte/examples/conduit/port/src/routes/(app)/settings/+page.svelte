<script>
  import ContainerRow from '#lib/components/ContainerRow.svelte';
  import SettingsForm from '#lib/components/SettingsForm.svelte';
</script>

<div class="settings-page">
  <ContainerRow type="page">
    <div class="col-md-6 offset-md-3 col-xs-12">
      <h1 class="text-xs-center">Your Settings</h1>
      <SettingsForm />
    </div>
  </ContainerRow>
</div>
