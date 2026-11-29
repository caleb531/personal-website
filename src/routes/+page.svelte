<script lang="ts">
  import projectMetadata from '#data/projects.json';
  import portraitFull from '#images/self-portrait-v7.jpg?w=256&imagetools';
  import portraitFullRetina from '#images/self-portrait-v7.jpg?w=512&imagetools';
  import Panel from '#routes/Panel.svelte';
  import Project from '#routes/projects/Project.svelte';
  import ProjectArchive from '#routes/projects/ProjectArchive.svelte';
  import type { PanelColor } from '#routes/types.ts';
  import { keyBy } from 'es-toolkit';
  import type { PageProps } from './$types';

  // The projects shared by the homepage groups and archive
  let { data }: PageProps = $props();

  // The colors to cycle through in each featured group
  const featuredPanelColors: PanelColor[] = ['blue', 'green', 'purple'];

  // Look up featured projects by the IDs listed in each group
  const projectsById = $derived(keyBy(data.projects, (project) => project.id));
</script>

<Panel as="section" class="home-intro" aria-labelledby="home-intro-title">
  <h2 id="home-intro-title">
    Web apps, tools, and experiments<span>.</span>
  </h2>
  <p>
    Hi, I'm Caleb, a web developer who lives for Christ by building enjoyable apps &amp; useful
    tools. Take a look around!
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
  <!-- Resolve the projects first so the color sequence follows the visible cards -->
  {@const groupProjects = group.projects.flatMap((projectId) => projectsById[projectId] ?? [])}
  <section class="project-group" aria-labelledby={group.id}>
    <h2 id={group.id}>{group.title}</h2>
    <p>{group.description}</p>
    <div class="project-group-cards">
      {#each groupProjects as project, index (project.id)}
        <Project {project} panelColor={featuredPanelColors[index % featuredPanelColors.length]} />
      {/each}
    </div>
  </section>
{/each}

<div class="home-project-archive">
  <ProjectArchive
    projects={data.projects}
    title="All Projects"
    description="Most of these projects were built by hand, before ‘vibe coding’ had a name."
  />
</div>
