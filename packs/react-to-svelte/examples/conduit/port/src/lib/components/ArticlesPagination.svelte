<script>
  // <ReactPaginate> (react-paginate 8.3.0) written out in Svelte from the library's source, with the props the original
  // passes and the library's defaults: pageRangeDisplayed 2, marginPagesDisplayed 3, aria labels, rel values (lib.02).
  // The selected page lives here, as in the library, and starts at 0 whenever the component is created (lib.03).
  import { useAuth } from '../context/auth.svelte.js';
  import getArticles from '../services/getArticles';

  let { articlesCount, location, tagName, updateArticles, username } = $props();

  const pageRangeDisplayed = 2;
  const marginPagesDisplayed = 3;
  const totalPages = $derived(Math.ceil(articlesCount / 3));
  const auth = useAuth();
  let selected = $state(0);

  const handlePageChange = ({ selected: page }) => {
    getArticles({ headers: $state.snapshot(auth.headers), location, page, username, tagName })
      .then(updateArticles)
      .catch(console.error);
  };

  function pageChange(next) {
    if (selected === next) return;
    selected = next;
    handlePageChange({ selected: next });
  }

  function click(e, next) {
    e.preventDefault();
    if (next !== undefined) pageChange(next);
  }

  const previous = (e) => click(e, selected > 0 ? selected - 1 : undefined);
  const nextPage = (e) => click(e, selected < totalPages - 1 ? selected + 1 : undefined);
  const pageSelected = (e, index) => click(e, selected === index ? undefined : index);
  const breakClick = (e, index) => {
    const forward = selected + pageRangeDisplayed;
    const backward = selected - pageRangeDisplayed;
    click(e, selected < index ? (forward >= totalPages ? totalPages - 1 : forward) : backward < 0 ? 0 : backward);
  };

  function relOf(index) {
    if (selected - 1 === index) return 'prev';
    if (selected === index) return 'canonical';
    if (selected + 1 === index) return 'next';
    return undefined;
  }

  // The library's pagination(): every page when they fit, else margins, the range around the selected page and breaks.
  const items = $derived.by(() => {
    const pageCount = totalPages;
    if (pageCount <= pageRangeDisplayed) {
      return Array.from({ length: pageCount }, (_, index) => ({ type: 'page', index }));
    }

    let leftSide = pageRangeDisplayed / 2;
    let rightSide = pageRangeDisplayed - leftSide;
    if (selected > pageCount - pageRangeDisplayed / 2) {
      rightSide = pageCount - selected;
      leftSide = pageRangeDisplayed - rightSide;
    } else if (selected < pageRangeDisplayed / 2) {
      leftSide = selected;
      rightSide = pageRangeDisplayed - leftSide;
    }

    const pagesBreaking = [];
    for (let index = 0; index < pageCount; index++) {
      const page = index + 1;
      if (page <= marginPagesDisplayed || page > pageCount - marginPagesDisplayed) {
        pagesBreaking.push({ type: 'page', index });
        continue;
      }
      const adjustedRightSide = selected === 0 && pageRangeDisplayed > 1 ? rightSide - 1 : rightSide;
      if (index >= selected - leftSide && index <= selected + adjustedRightSide) {
        pagesBreaking.push({ type: 'page', index });
        continue;
      }
      if (pagesBreaking.length > 0 && pagesBreaking[pagesBreaking.length - 1].type !== 'break') {
        pagesBreaking.push({ type: 'break', index, label: index < selected ? 'Jump backward' : 'Jump forward' });
      }
    }

    return pagesBreaking.map((item, i) => {
      const before = pagesBreaking[i - 1];
      const after = pagesBreaking[i + 1];
      if (item.type === 'break' && before?.type === 'page' && after?.type === 'page' && after.index - before.index <= 2) {
        return { type: 'page', index: item.index };
      }
      return item;
    });
  });

  const isPreviousDisabled = $derived(selected === 0);
  const isNextDisabled = $derived(selected === totalPages - 1);
</script>

{#if totalPages !== 0}
  <ul class="pagination pagination-sm" role="navigation" aria-label="Pagination">
    <li class={`page-item${isPreviousDisabled ? ' disabled' : ''}`}>
      <!-- svelte-ignore a11y_missing_attribute, a11y_click_events_have_key_events -->
      <a class={`page-link${isPreviousDisabled ? ' ' : ''}`} tabindex={isPreviousDisabled ? '-1' : '0'} role="button" onkeypress={previous} aria-disabled={isPreviousDisabled ? 'true' : 'false'} aria-label="Previous page" rel="prev" onclick={previous}><i class="ion-arrow-left-b"></i></a>
    </li>
    {#each items as item (item.type + item.index)}
      {#if item.type === 'page'}
        <li class={selected === item.index ? 'page-item active' : 'page-item'}>
          <!-- svelte-ignore a11y_missing_attribute -->
          <a rel={relOf(item.index)} role="button" class="page-link" tabindex={selected === item.index ? '-1' : '0'} aria-label={selected === item.index ? `Page ${item.index + 1} is your current page` : `Page ${item.index + 1}`} aria-current={selected === item.index ? 'page' : undefined} onkeypress={(e) => pageSelected(e, item.index)} onclick={(e) => pageSelected(e, item.index)}>{item.index + 1}</a>
        </li>
      {:else}
        <li class="page-item">
          <!-- svelte-ignore a11y_missing_attribute -->
          <a class="page-link" role="button" tabindex="0" aria-label={item.label} onkeypress={(e) => breakClick(e, item.index)} onclick={(e) => breakClick(e, item.index)}>...</a>
        </li>
      {/if}
    {/each}
    <li class={`page-item${isNextDisabled ? ' disabled' : ''}`}>
      <!-- svelte-ignore a11y_missing_attribute, a11y_click_events_have_key_events -->
      <a class={`page-link${isNextDisabled ? ' ' : ''}`} tabindex={isNextDisabled ? '-1' : '0'} role="button" onkeypress={nextPage} aria-disabled={isNextDisabled ? 'true' : 'false'} aria-label="Next page" rel="next" onclick={nextPage}><i class="ion-arrow-right-b"></i></a>
    </li>
  </ul>
{/if}
