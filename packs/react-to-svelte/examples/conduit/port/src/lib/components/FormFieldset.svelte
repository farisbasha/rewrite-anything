<script>
  // A controlled input: `bind:value` to the parent's field, and the parent's handler when it does more than set it (tpl.06, tpl.09).
  let { autoFocus, children, handler, minLength, name, normal, placeholder, required, type, value = $bindable() } = $props();

  // React calls focus() for autoFocus when the input mounts.
  function focusOnMount(node) {
    if (autoFocus) node.focus();
  }
</script>

<fieldset class="form-group">
  <input {@attach focusOnMount} class={`form-control ${normal ? '' : 'form-control-lg'}`} minlength={minLength} {name} oninput={handler} {placeholder} {required} {type} bind:value />
  {@render children?.()}
</fieldset>
