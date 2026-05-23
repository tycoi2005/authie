import { createProject, listProjects } from "@/db/repository";

if (!listProjects().length) {
  const workspace = createProject({
    title: "The Glass Orchard",
    premise: "A cartographer discovers that every false map she draws becomes true somewhere in the kingdom.",
    language: "en",
    genre: "Fantasy mystery",
    tone: "Lyrical, tense, intimate",
    structure: "Three acts with branching midpoint reversals",
    world: {
      rules: "Maps can alter geography, but every change takes memory from someone who used the old road.",
      locations: "A salt-glass orchard, a tidal archive, a city built around a sealed bridge.",
      factions: "Royal surveyors, memory brokers, bridge cultists.",
      timelineNotes: "",
    },
  });
  console.log(`Seeded ${workspace.project.title}`);
} else {
  console.log("Database already has projects");
}
