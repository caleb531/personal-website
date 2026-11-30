<script lang="ts">
  import { noopTransition, type TransitionType } from '#routes/transitions.ts';
  import type { PanelColor } from '#routes/types.ts';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  // The panel's semantic element, color, and optional header content
  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    // The element to render for this panel
    as: 'article' | 'section';
    // The color variant; default uses the slate palette
    color?: PanelColor;
    // The heading or other title markup for the panel
    title?: Snippet;
    // Supporting information displayed alongside the title
    headerMeta?: Snippet;
    // The transition applied to the panel element
    transition?: TransitionType;
  }

  // Forward attributes such as class and aria-labelledby to the panel element
  let {
    as,
    color = 'default',
    title,
    headerMeta,
    transition = noopTransition,
    class: className,
    children,
    ...attributes
  }: Props = $props();
</script>

<svelte:element
  this={as}
  {...attributes}
  class={['panel', className]}
  data-panel-color={color === 'default' ? 'slate' : color}
  transition:transition
>
  {#if title || headerMeta}
    <header class="panel-header">
      {@render title?.()}
      <div class="panel-header-meta">
        {@render headerMeta?.()}
      </div>
    </header>
  {/if}
  {@render children?.()}
</svelte:element>
