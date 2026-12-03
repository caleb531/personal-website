<script lang="ts">
  import navigation from '#data/navigation.json';
  import navCloseIconUrl from '#images/nav-close.svg';
  import navOpenIconUrl from '#images/nav-open.svg';
  import { noopTransition } from '#routes/transitions.ts';
  import { afterNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { Path } from '$app/types';
  import { prefersReducedMotion } from 'svelte/motion';
  import { slide } from 'svelte/transition';
  import type { LayoutData } from './$types';

  // The time in milliseconds to open or close the mobile menu
  const menuSlideDuration = 250;

  // Whether the mobile navigation panel is expanded
  let isNavOpen = $state(false);

  // The menu toggle to focus when Escape closes the panel
  let toggleButton: HTMLButtonElement;

  // Use zero before measuring so the prerendered page includes the links;
  // Svelte updates this width when CSS shows or hides the toggle
  let toggleWidth = $state(0);

  // Whether CSS is showing the toggle at the mobile breakpoint
  const isMobileLayout = $derived(toggleWidth > 0);

  // Collapse the panel when a route changes, including browser Back and Forward
  afterNavigate(closeNavigation);

  // Close the menu on desktop so it starts closed when the viewport narrows
  $effect(() => {
    if (!isMobileLayout) {
      closeNavigation();
    }
  });

  // Close the mobile navigation panel
  function closeNavigation() {
    isNavOpen = false;
  }

  // Close the panel when focus moves outside the navigation
  function handleFocusOut(event: FocusEvent & { currentTarget: HTMLElement }) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      closeNavigation();
    }
  }

  // Return focus to the toggle before hiding the focused navigation link
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && isNavOpen) {
      event.preventDefault();
      toggleButton.focus();
      closeNavigation();
    }
  }

  // Slide the container so the list keeps its margin and padding during motion;
  // CSS uses flow-root for the mobile container to keep the margin inside it
  function slideMenu(node: Element) {
    return prefersReducedMotion.current || getComputedStyle(node).display !== 'flow-root'
      ? noopTransition(node)
      : slide(node, { duration: menuSlideDuration });
  }
</script>

<svelte:window onkeydown={handleKeyDown} />

<nav class="site-header-nav" onfocusout={handleFocusOut}>
  <!-- The tabindex lets Safari focus the button when clicked; the mobile list
  is mounted on demand, so only reference it while the menu is open -->
  <button
    bind:this={toggleButton}
    bind:offsetWidth={toggleWidth}
    type="button"
    class="site-header-nav-toggle"
    aria-label="Toggle Navigation"
    aria-controls={isNavOpen ? 'site-header-nav-list' : undefined}
    aria-expanded={isNavOpen}
    tabindex={0}
    onclick={() => (isNavOpen = !isNavOpen)}
  >
    <img class="nav-toggle-icon-open" src={navOpenIconUrl} alt="" aria-hidden="true" />
    <img class="nav-toggle-icon-close" src={navCloseIconUrl} alt="" aria-hidden="true" />
  </button>
  <!-- Share one list across layouts; remove it after the mobile menu closes -->
  {#if !isMobileLayout || isNavOpen}
    <div class="site-header-nav-container" class:is-mobile={isMobileLayout} transition:slideMenu>
      <ul class="site-header-nav-list" id="site-header-nav-list">
        {#each navigation as link (link.url)}
          <!-- Get the LinkedIn URL from the same contact data as the contact page -->
          {@const href =
            link.url === '<dynamic>'
              ? (page.data as LayoutData).contactLinks.find(
                  (contactLink) => contactLink.id === 'linkedin'
                )?.direct_url
              : resolve(link.url as Path)}
          {#if href}
            <li>
              <!-- eslint-disable svelte/no-navigation-without-resolve -->
              <a
                {href}
                aria-current={link.url === page.url.pathname ? 'page' : null}
                tabindex={0}
                onclick={closeNavigation}
              >
                {link.title}
              </a>
              <!-- eslint-enable svelte/no-navigation-without-resolve -->
            </li>
          {/if}
        {/each}
      </ul>
    </div>
  {/if}
</nav>
