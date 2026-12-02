<script lang="ts">
  import projectMetadata from '#data/projects.json';
  import portraitFull from '#images/self-portrait-v7.jpg?w=256&imagetools';
  import portraitFullRetina from '#images/self-portrait-v7.jpg?w=512&imagetools';
  import Panel from '#routes/Panel.svelte';
  import Project from '#routes/projects/Project.svelte';
  import ProjectArchive from '#routes/projects/ProjectArchive.svelte';
  import type { ProjectCategoryData } from '#routes/types.ts';
  import { keyBy } from 'es-toolkit';
  import type { PageProps } from './$types';

  // The projects shared by the homepage groups and archive
  let { data }: PageProps = $props();

  // Look up the archive category that supplies each featured panel's color
  const categoriesById = keyBy(
    projectMetadata.categoriesByColumn.flat() as ProjectCategoryData[],
    (category) => category.id
  );

  // Look up featured projects by the IDs listed in each group
  const projectsById = $derived(keyBy(data.projects, (project) => project.id));

  // The external LinkedIn profile URL, if it is listed in the contact data
  const linkedInUrl = $derived(
    data.contactLinks.find((contactLink) => contactLink.id === 'linkedin')?.direct_url
  );
</script>

<Panel as="section" class="home-intro" aria-labelledby="home-intro-title">
  <h2 id="home-intro-title">
    Web apps, tools, and experiments<strong>.</strong>
  </h2>
  <p>
    I'm Caleb, a web developer who lives for Christ by building rich experiences for people and
    businesses alike.
  </p>
  <img
    src={portraitFull}
    srcset="{portraitFullRetina} 2x"
    width={256}
    height={256}
    alt="Caleb Evans"
    class="home-intro-photo"
  />
</Panel>

{#each projectMetadata.groups as group (group.id)}
  <!-- Resolve the featured IDs in the configured order and skip missing entries -->
  {@const groupProjects = group.projects.flatMap((projectId) => projectsById[projectId] ?? [])}
  <section class="project-group" aria-labelledby={group.id}>
    <h2 id={group.id}>{group.title}</h2>
    <p>{group.description}</p>
    <div class="project-group-cards">
      {#each groupProjects as project (project.id)}
        <Project {project} panelColor={categoriesById[project.category]?.color ?? 'default'} />
      {/each}
    </div>
  </section>
{/each}

<div class="home-project-archive">
  <ProjectArchive projects={data.projects} title="All Projects">
    {#snippet description()}
      Below is my full collection of personal projects, consisting of single-page apps, CLI tools,
      and full-on libraries.
      <br />
      {#if linkedInUrl}
        For an overview of my professional work, see my
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={linkedInUrl}>LinkedIn</a>.
      {/if}
    {/snippet}
  </ProjectArchive>
</div>
