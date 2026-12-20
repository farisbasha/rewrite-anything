<script>
  import avatar from '../assets/smiley-cyrus.jpeg';

  let { alt, className, src } = $props();
</script>

<img alt={alt || 'placeholder'} class={className || ''} src={src || avatar} />
