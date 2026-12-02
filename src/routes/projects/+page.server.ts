import { getProjects } from '#lib/entries.server.ts';

export async function load() {
  return {
    id: 'projects',
    title: 'Projects',
    description:
      "Apps and programs crafted by Caleb Evans, developer of quality software for Christ's glory",
    projects: await getProjects()
  };
}
