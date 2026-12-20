<script>
  // A controlled input: value from the parent, every keystroke through its handler (tpl.06, tpl.09).
  let { autoFocus, children, handler, minLength, name, normal, placeholder, required, type, value } = $props();

  // React calls focus() for autoFocus when the input mounts.
  function focusOnMount(node) {
    if (autoFocus) node.focus();
  }
</script>

<fieldset class="form-group">
  <input {@attach focusOnMount} class={`form-control ${normal ? '' : 'form-control-lg'}`} minlength={minLength} {name} oninput={handler} {placeholder} {required} {type} {value} />
  {@render children?.()}
</fieldset>
