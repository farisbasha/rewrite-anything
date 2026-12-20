<script>
  // <Route path="editor" element={<ArticleEditor />}><Route path=":slug" .../></Route>: one page with an optional slug.
  import ArticleEditorForm from '#lib/components/ArticleEditorForm.svelte';
  import ContainerRow from '#lib/components/ContainerRow.svelte';
</script>

<div class="editor-page">
  <ContainerRow type="page">
    <div class="col-md-10 offset-md-1 col-xs-12">
      <ArticleEditorForm />
    </div>
  </ContainerRow>
</div>
