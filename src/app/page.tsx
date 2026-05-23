"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Background, Controls, MiniMap, ReactFlow, type Edge, type Node } from "@xyflow/react";
import {
  BookOpen,
  GitBranch,
  GitFork,
  Plus,
  RefreshCw,
  ScrollText,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import type { WorkspacePayload } from "@/components/workspace/types";
import { copy, localeNames, type CopyKey, type Locale } from "@/lib/i18n";
import type { BeatNode, Project, StoryAgent, TimelineBranch } from "@/lib/types";

type ProjectForm = {
  title: string;
  premise: string;
  language: Locale;
  genre: string;
  tone: string;
  structure: string;
  rules: string;
  locations: string;
  factions: string;
};

const starterProject: ProjectForm = {
  title: "The Glass Orchard",
  premise: "A cartographer discovers that every false map she draws becomes true somewhere in the kingdom.",
  language: "en",
  genre: "Fantasy mystery",
  tone: "Lyrical, tense, intimate",
  structure: "Three acts with branching midpoint reversals",
  rules: "Maps can alter geography, but every change takes memory from someone who used the old road.",
  locations: "A salt-glass orchard, a tidal archive, a city built around a sealed bridge.",
  factions: "Royal surveyors, memory brokers, bridge cultists.",
};

const roleOptions = [
  "visible_character",
  "invisible_force",
  "worldkeeper",
  "critic",
  "writer",
  "custom",
];

export default function Home() {
  const [locale, setLocale] = useState<Locale>("en");
  const [projects, setProjects] = useState<Project[]>([]);
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [selectedBeatId, setSelectedBeatId] = useState<string | null>(null);
  const [compareBranchId, setCompareBranchId] = useState<string>("");
  const [projectForm, setProjectForm] = useState(starterProject);
  const [simInstruction, setSimInstruction] = useState("Force the protagonist to choose between truth and belonging.");
  const [stepCount, setStepCount] = useState(3);
  const [focusAgentIds, setFocusAgentIds] = useState<string[]>([]);
  const [forkName, setForkName] = useState("Darker alternate path");
  const [chapterTitle, setChapterTitle] = useState("Chapter One: The Map That Lied");
  const [styleInstruction, setStyleInstruction] = useState("Close third person, sensory, emotionally precise.");
  const [agentDraft, setAgentDraft] = useState({
    name: "Dream of the Orchard",
    role: "invisible_force",
    visibility: "invisible",
    description: "A recurring dream that rewards curiosity and punishes certainty.",
    goals: "Bend choices toward forgotten places.",
    constraints: "Never appear as a speaking person.",
  });
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const t = (key: CopyKey) => copy[locale][key];

  useEffect(() => {
    const savedLocale = window.localStorage.getItem("vibewriters-locale");
    if (savedLocale === "en" || savedLocale === "vi") {
      setLocale(savedLocale);
      applyLocaleDefaults(savedLocale);
    }
    void loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeLocale(nextLocale: Locale) {
    setLocale(nextLocale);
    window.localStorage.setItem("vibewriters-locale", nextLocale);
    applyLocaleDefaults(nextLocale);
  }

  function applyLocaleDefaults(nextLocale: Locale) {
    const c = copy[nextLocale];
    setProjectForm({
      title: c.starterTitle,
      premise: c.starterPremise,
      language: nextLocale,
      genre: c.starterGenre,
      tone: c.starterTone,
      structure: c.starterStructure,
      rules: c.starterRules,
      locations: c.starterLocations,
      factions: c.starterFactions,
    });
    setSimInstruction(c.starterInstruction);
    setForkName(c.darkerPath);
    setChapterTitle(c.starterChapter);
    setStyleInstruction(c.starterStyle);
    setAgentDraft((current) => ({
      ...current,
      name: c.dreamName,
      description: c.dreamDescription,
    }));
  }

  useEffect(() => {
    if (!workspace) return;
    setSelectedBeatId((current) => current || workspace.beats.at(-1)?.id || null);
    setCompareBranchId((current) => current || workspace.branches.find((branch) => branch.id !== workspace.branch.id)?.id || "");
  }, [workspace]);

  const selectedBeat = useMemo(
    () => [...(workspace?.allBeats || [])].find((beat) => beat.id === selectedBeatId) || workspace?.beats.at(-1),
    [selectedBeatId, workspace],
  );

  const selectedSnapshots = useMemo(() => {
    if (!workspace || !selectedBeat) return [];
    return workspace.snapshotsByBeat[selectedBeat.id] || workspace.snapshots;
  }, [selectedBeat, workspace]);

  const graph = useMemo(() => buildGraph(workspace, selectedBeatId), [workspace, selectedBeatId]);

  async function loadProjects() {
    const res = await fetch("/api/projects", { cache: "no-store" });
    const data = (await res.json()) as { projects: Project[] };
    setProjects(data.projects);
    if (data.projects[0]) await loadProject(data.projects[0].id);
  }

  async function loadProject(projectId: string) {
    const res = await fetch(`/api/projects/${projectId}`, { cache: "no-store" });
    const data = (await res.json()) as WorkspacePayload;
    setWorkspace(data);
    setSelectedBeatId(data.beats.at(-1)?.id || null);
  }

  async function loadBranch(branchId: string) {
    const res = await fetch(`/api/branches/${branchId}`, { cache: "no-store" });
    const data = (await res.json()) as WorkspacePayload;
    setWorkspace(data);
    setSelectedBeatId(data.beats.at(-1)?.id || null);
  }

  function runTask(task: () => Promise<void>) {
    setMessage("");
    startTransition(() => {
      void task().catch((error) => setMessage(error instanceof Error ? error.message : "Something went wrong"));
    });
  }

  async function createProject() {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: projectForm.title,
        premise: projectForm.premise,
        language: projectForm.language,
        genre: projectForm.genre,
        tone: projectForm.tone,
        structure: projectForm.structure,
        world: {
          rules: projectForm.rules,
          locations: projectForm.locations,
          factions: projectForm.factions,
          timelineNotes: "",
        },
      }),
    });
    const data = (await res.json()) as WorkspacePayload;
    setWorkspace(data);
    setProjects((current) => [data.project, ...current.filter((item) => item.id !== data.project.id)]);
    setMessage(t("projectCreated"));
  }

  async function simulate() {
    if (!workspace) return;
    const parentBeatId = workspace.beats.some((beat) => beat.id === selectedBeatId)
      ? selectedBeatId
      : workspace.beats.at(-1)?.id;
    const res = await fetch(`/api/projects/${workspace.project.id}/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        branchId: workspace.branch.id,
        parentBeatId,
        instruction: simInstruction,
        stepCount,
        focusAgentIds,
      }),
    });
    const data = (await res.json()) as WorkspacePayload;
    setWorkspace(data);
    setSelectedBeatId(data.beats.at(-1)?.id || null);
    setMessage(t("simulationAdded"));
  }

  async function forkSelectedBeat() {
    if (!selectedBeat) return;
    const res = await fetch(`/api/beats/${selectedBeat.id}/fork`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: forkName }),
    });
    const data = (await res.json()) as WorkspacePayload;
    setWorkspace(data);
    setSelectedBeatId(selectedBeat.id);
    setMessage(t("forkCreated"));
  }

  async function addAgent() {
    if (!workspace) return;
    const res = await fetch(`/api/projects/${workspace.project.id}/agents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...agentDraft, outputSchema: "{}" }),
    });
    const data = (await res.json()) as { agents: StoryAgent[] };
    setWorkspace({ ...workspace, agents: data.agents });
    setMessage(t("agentAdded"));
  }

  async function draftChapter() {
    if (!workspace) return;
    const beatIds = workspace.beats.filter((beat) => beat.stepIndex > 0).map((beat) => beat.id);
    if (!beatIds.length) {
      setMessage(t("draftNeedsBeat"));
      return;
    }
    const res = await fetch(`/api/branches/${workspace.branch.id}/chapters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ beatIds, chapterTitle, styleInstruction }),
    });
    await res.json();
    await loadBranch(workspace.branch.id);
    setMessage(t("chapterDrafted"));
  }

  return (
    <main className="min-h-screen">
      <header className="border-b border-zinc-200 bg-white/70 px-5 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-normal text-ink">{t("appName")}</h1>
            <p className="text-sm text-zinc-600">{t("tagline")}</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              className="min-h-9 rounded-md border border-zinc-300 bg-white px-3 text-sm"
              value={workspace?.project.id || ""}
              onChange={(event) => runTask(() => loadProject(event.target.value))}
            >
              <option value="">{t("selectProject")}</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
            <select
              className="min-h-9 rounded-md border border-zinc-300 bg-white px-3 text-sm"
              value={locale}
              onChange={(event) => changeLocale(event.target.value as Locale)}
              aria-label={t("language")}
            >
              <option value="en">{localeNames.en}</option>
              <option value="vi">{localeNames.vi}</option>
            </select>
            <Button variant="ghost" onClick={() => runTask(loadProjects)} title={t("refreshProjects")}>
              <RefreshCw size={16} />
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-4 p-4 xl:grid-cols-[360px_minmax(520px,1fr)_420px]">
        <section className="grid content-start gap-4">
          <Panel icon={<Sparkles size={18} />} title={t("projectSetup")}>
            <div className="grid gap-3">
              <Field label={t("title")}>
                <Input value={projectForm.title} onChange={(event) => setProjectForm({ ...projectForm, title: event.target.value })} />
              </Field>
              <Field label={t("premise")}>
                <Textarea value={projectForm.premise} onChange={(event) => setProjectForm({ ...projectForm, premise: event.target.value })} />
              </Field>
              <Field label={t("language")}>
                <select
                  className="min-h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm"
                  value={projectForm.language}
                  onChange={(event) => setProjectForm({ ...projectForm, language: event.target.value as Locale })}
                >
                  <option value="en">{localeNames.en}</option>
                  <option value="vi">{localeNames.vi}</option>
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t("genre")}>
                  <Input value={projectForm.genre} onChange={(event) => setProjectForm({ ...projectForm, genre: event.target.value })} />
                </Field>
                <Field label={t("tone")}>
                  <Input value={projectForm.tone} onChange={(event) => setProjectForm({ ...projectForm, tone: event.target.value })} />
                </Field>
              </div>
              <Field label={t("structure")}>
                <Input value={projectForm.structure} onChange={(event) => setProjectForm({ ...projectForm, structure: event.target.value })} />
              </Field>
              <Field label={t("worldRules")}>
                <Textarea value={projectForm.rules} onChange={(event) => setProjectForm({ ...projectForm, rules: event.target.value })} />
              </Field>
              <Button disabled={isPending} variant="primary" onClick={() => runTask(createProject)}>
                <Plus size={16} /> {t("newStoryWorld")}
              </Button>
            </div>
          </Panel>

          <Panel icon={<Users size={18} />} title={t("agents")}>
            {workspace ? (
              <div className="grid gap-3">
                <div className="grid gap-2">
                  {workspace.agents.map((agent) => (
                    <label key={agent.id} className="flex items-start gap-2 rounded-md border border-zinc-200 bg-white p-2 text-sm">
                      <input
                        className="mt-1"
                        type="checkbox"
                        checked={focusAgentIds.includes(agent.id)}
                        onChange={(event) =>
                          setFocusAgentIds((current) =>
                            event.target.checked ? [...current, agent.id] : current.filter((id) => id !== agent.id),
                          )
                        }
                      />
                      <span>
                        <span className="block font-medium text-zinc-900">{agent.name}</span>
                        <span className="text-xs text-zinc-500">{agent.role.replaceAll("_", " ")} · {agent.visibility}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="grid gap-2 border-t border-zinc-200 pt-3">
                  <Input value={agentDraft.name} onChange={(event) => setAgentDraft({ ...agentDraft, name: event.target.value })} />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      className="min-h-10 rounded-md border border-zinc-300 bg-white px-2 text-sm"
                      value={agentDraft.role}
                      onChange={(event) => setAgentDraft({ ...agentDraft, role: event.target.value })}
                    >
                      {roleOptions.map((role) => (
                        <option key={role} value={role}>{role.replaceAll("_", " ")}</option>
                      ))}
                    </select>
                    <select
                      className="min-h-10 rounded-md border border-zinc-300 bg-white px-2 text-sm"
                      value={agentDraft.visibility}
                      onChange={(event) => setAgentDraft({ ...agentDraft, visibility: event.target.value })}
                    >
                      <option value="visible">visible</option>
                      <option value="invisible">invisible</option>
                      <option value="system">system</option>
                    </select>
                  </div>
                  <Textarea value={agentDraft.description} onChange={(event) => setAgentDraft({ ...agentDraft, description: event.target.value })} />
                  <Button disabled={isPending} onClick={() => runTask(addAgent)}>
                    <Plus size={16} /> {t("addAgent")}
                  </Button>
                </div>
              </div>
            ) : (
              <EmptyLine text={t("createProjectForAgents")} />
            )}
          </Panel>
        </section>

        <section className="grid min-h-[760px] content-start gap-4">
          <Panel icon={<GitBranch size={18} />} title={workspace ? `${workspace.project.title} · ${workspace.branch.name}` : t("timeline")}>
            {workspace ? (
              <div className="grid gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="min-h-9 rounded-md border border-zinc-300 bg-white px-3 text-sm"
                    value={workspace.branch.id}
                    onChange={(event) => runTask(() => loadBranch(event.target.value))}
                  >
                    {workspace.branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>{branch.name}</option>
                    ))}
                  </select>
                  <Input className="max-w-60" value={forkName} onChange={(event) => setForkName(event.target.value)} />
                  <Button disabled={isPending || !selectedBeat} onClick={() => runTask(forkSelectedBeat)}>
                    <GitFork size={16} /> {t("fork")}
                  </Button>
                </div>
                <div className="h-[470px] overflow-hidden rounded-md border border-zinc-200 bg-[#fdfbf7]">
                  <ReactFlow
                    nodes={graph.nodes}
                    edges={graph.edges}
                    fitView
                    onNodeClick={(_event: unknown, node: Node) => setSelectedBeatId(node.id)}
                    nodesDraggable={false}
                    nodesConnectable={false}
                  >
                    <Background color="#d4d4d8" gap={20} />
                    <MiniMap pannable zoomable />
                    <Controls />
                  </ReactFlow>
                </div>
              </div>
            ) : (
              <EmptyLine text={t("noTimeline")} />
            )}
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel icon={<Sparkles size={18} />} title={t("simulate")}>
              {workspace ? (
                <div className="grid gap-3">
                  <Field label={t("instruction")}>
                    <Textarea value={simInstruction} onChange={(event) => setSimInstruction(event.target.value)} />
                  </Field>
                  <Field label={t("steps")}>
                    <Input type="number" min={1} max={8} value={stepCount} onChange={(event) => setStepCount(Number(event.target.value))} />
                  </Field>
                  <Button disabled={isPending} variant="primary" onClick={() => runTask(simulate)}>
                    <Sparkles size={16} /> {t("runSceneBeats")}
                  </Button>
                </div>
              ) : (
                <EmptyLine text={t("createProjectBeforeSimulation")} />
              )}
            </Panel>

            <Panel icon={<GitFork size={18} />} title={t("compare")}>
              {workspace ? (
                <div className="grid gap-3">
                  <select
                    className="min-h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm"
                    value={compareBranchId}
                    onChange={(event) => setCompareBranchId(event.target.value)}
                  >
                    <option value="">{t("noBranch")}</option>
                    {workspace.branches
                      .filter((branch) => branch.id !== workspace.branch.id)
                      .map((branch) => (
                        <option key={branch.id} value={branch.id}>{branch.name}</option>
                      ))}
                  </select>
                  <CompareView current={workspace.branch} branches={workspace.branches} beats={workspace.allBeats} compareBranchId={compareBranchId} t={t} />
                </div>
              ) : (
                <EmptyLine text={t("branchesAfterProject")} />
              )}
            </Panel>
          </div>
        </section>

        <section className="grid content-start gap-4">
          <Panel icon={<ScrollText size={18} />} title={t("beatState")}>
            {selectedBeat ? (
              <div className="grid gap-3">
                <div className="rounded-md bg-zinc-950 p-3 text-white">
                  <h2 className="text-base font-semibold">{selectedBeat.title}</h2>
                  <p className="mt-2 text-sm text-zinc-200">{selectedBeat.summary}</p>
                </div>
                <div className="grid gap-2">
                  {selectedSnapshots.map(({ agent, snapshot }) => (
                    <details key={agent.id} className="rounded-md border border-zinc-200 bg-white p-3" open={agent.visibility === "visible"}>
                      <summary className="cursor-pointer text-sm font-semibold text-zinc-900">
                        {agent.name} <span className="font-normal text-zinc-500">· {agent.visibility}</span>
                      </summary>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-zinc-700">{snapshot?.publicCard || agent.description}</p>
                      <p className="mt-2 whitespace-pre-wrap border-t border-zinc-100 pt-2 text-xs leading-5 text-zinc-500">{snapshot?.privateHistory}</p>
                    </details>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyLine text={t("selectBeat")} />
            )}
          </Panel>

          <Panel icon={<BookOpen size={18} />} title={t("manuscript")}>
            {workspace ? (
              <div className="grid gap-3">
                <Field label={t("chapterTitle")}>
                  <Input value={chapterTitle} onChange={(event) => setChapterTitle(event.target.value)} />
                </Field>
                <Field label={t("style")}>
                  <Textarea value={styleInstruction} onChange={(event) => setStyleInstruction(event.target.value)} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={isPending} variant="primary" onClick={() => runTask(draftChapter)}>
                    <BookOpen size={16} /> {t("draft")}
                  </Button>
                  <a
                    className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
                    href={`/api/branches/${workspace.branch.id}/export.md`}
                  >
                    {t("exportMd")}
                  </a>
                </div>
                <div className="max-h-[360px] overflow-auto rounded-md border border-zinc-200 bg-white p-3">
                  {workspace.chapters[0] ? (
                    <pre className="whitespace-pre-wrap text-xs leading-5 text-zinc-800">{workspace.chapters[0].markdown}</pre>
                  ) : (
                    <EmptyLine text={t("draftedMarkdown")} />
                  )}
                </div>
              </div>
            ) : (
              <EmptyLine text={t("noManuscript")} />
            )}
          </Panel>

          {message ? <p className="rounded-md border border-tide/20 bg-tide/10 px-3 py-2 text-sm text-tide">{message}</p> : null}
          {isPending ? <p className="text-sm text-zinc-500">{t("working")}</p> : null}
        </section>
      </div>
    </main>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white/86 p-4 shadow-panel">
      <div className="mb-3 flex items-center gap-2 text-zinc-900">
        {icon}
        <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-zinc-700">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function EmptyLine({ text }: { text: string }) {
  return <p className="rounded-md border border-dashed border-zinc-300 p-3 text-sm text-zinc-500">{text}</p>;
}

function buildGraph(workspace: WorkspacePayload | null, selectedBeatId: string | null): { nodes: Node[]; edges: Edge[] } {
  if (!workspace) return { nodes: [], edges: [] };
  const branchIndex = new Map(workspace.branches.map((branch, index) => [branch.id, index]));
  const nodes: Node[] = workspace.allBeats.map((beat) => {
    const y = (branchIndex.get(beat.branchId) || 0) * 115;
    return {
      id: beat.id,
      position: { x: beat.stepIndex * 245, y },
      data: { label: `${beat.stepIndex}. ${beat.title}` },
      style: {
        width: 210,
        minHeight: 54,
        padding: 10,
        borderColor: beat.id === selectedBeatId ? "#0f766e" : "rgba(24,24,27,.15)",
        background: beat.branchId === workspace.branch.id ? "#ecfdf5" : "#ffffff",
        color: "#18181b",
        fontSize: 12,
      },
    };
  });
  const edges: Edge[] = workspace.allBeats
    .filter((beat) => beat.parentBeatId)
    .map((beat) => ({
      id: `${beat.parentBeatId}-${beat.id}`,
      source: beat.parentBeatId as string,
      target: beat.id,
      animated: beat.branchId === workspace.branch.id,
      style: { stroke: beat.branchId === workspace.branch.id ? "#0f766e" : "#a1a1aa" },
    }));
  return { nodes, edges };
}

function CompareView({
  current,
  branches,
  beats,
  compareBranchId,
  t,
}: {
  current: TimelineBranch;
  branches: TimelineBranch[];
  beats: BeatNode[];
  compareBranchId: string;
  t: (key: CopyKey) => string;
}) {
  const other = branches.find((branch) => branch.id === compareBranchId);
  const currentBeats = beats.filter((beat) => beat.branchId === current.id).slice(-3);
  const otherBeats = other ? beats.filter((beat) => beat.branchId === other.id).slice(-3) : [];
  return (
    <div className="grid grid-cols-2 gap-2 text-xs">
      <BranchDigest title={current.name} beats={currentBeats} emptyText={t("noSimulatedBeats")} />
      <BranchDigest title={other?.name || t("noBranch")} beats={otherBeats} emptyText={t("noSimulatedBeats")} />
    </div>
  );
}

function BranchDigest({ title, beats, emptyText }: { title: string; beats: BeatNode[]; emptyText?: string }) {
  return (
    <div className="rounded-md border border-zinc-200 bg-white p-2">
      <h3 className="mb-2 font-semibold text-zinc-900">{title}</h3>
      {beats.length ? (
        <ul className="grid gap-2">
          {beats.map((beat) => (
            <li key={beat.id} className="text-zinc-600">
              <strong className="text-zinc-800">{beat.title}</strong>
              <span className="block">{beat.summary}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-zinc-500">{emptyText || "No simulated beats."}</p>
      )}
    </div>
  );
}
