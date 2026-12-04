<script lang="ts">
  import ProjectArchive from '#routes/projects/ProjectArchive.svelte';
  import type { PageProps } from './$types';

  // The archive title and projects loaded for this page
  let { data }: PageProps = $props();
</script>

<ProjectArchive projects={data.projects} title={data.title}>
  {#snippet description()}
    This is a comprehensive collection of all the projects I've developed in my spare time,
    including web apps, Python tools, Chrome extensions, JavaScript libraries, and much more.
  {/snippet}
</ProjectArchive>
