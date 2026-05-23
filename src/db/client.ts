import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

let sqlite: Database.Database | null = null;

export function databasePath() {
  return (
    process.env.TEST_DATABASE_URL ||
    process.env.DATABASE_URL ||
    path.join(process.cwd(), "data", "vibewriters.sqlite")
  );
}

export function rawDb() {
  if (sqlite) return sqlite;
  const file = databasePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  ensureSchema(sqlite);
  return sqlite;
}

export function db() {
  return drizzle(rawDb(), { schema });
}

export function closeDbForTests() {
  sqlite?.close();
  sqlite = null;
}

export function ensureSchema(conn: Database.Database) {
  conn.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      premise TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      genre TEXT NOT NULL,
      tone TEXT NOT NULL,
      structure TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS world_bibles (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      rules TEXT NOT NULL,
      locations TEXT NOT NULL,
      factions TEXT NOT NULL,
      timeline_notes TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS story_agents (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      visibility TEXT NOT NULL,
      description TEXT NOT NULL,
      goals TEXT NOT NULL,
      constraints TEXT NOT NULL,
      output_schema TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agent_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      visibility TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS timeline_branches (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      name TEXT NOT NULL,
      parent_branch_id TEXT,
      forked_from_beat_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS beat_nodes (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      parent_beat_id TEXT,
      step_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      event_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS simulation_runs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      parent_beat_id TEXT,
      instruction TEXT NOT NULL,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      output_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agent_snapshots (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      beat_id TEXT NOT NULL,
      public_card TEXT NOT NULL,
      private_history TEXT NOT NULL,
      state_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS beat_agent_states (
      id TEXT PRIMARY KEY,
      beat_id TEXT NOT NULL,
      agent_id TEXT NOT NULL,
      snapshot_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chapter_drafts (
      id TEXT PRIMARY KEY,
      branch_id TEXT NOT NULL,
      title TEXT NOT NULL,
      beat_ids TEXT NOT NULL,
      markdown TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_agents_project ON story_agents(project_id);
    CREATE INDEX IF NOT EXISTS idx_beats_branch ON beat_nodes(branch_id);
    CREATE INDEX IF NOT EXISTS idx_beats_parent ON beat_nodes(parent_beat_id);
    CREATE INDEX IF NOT EXISTS idx_snapshots_agent_beat ON agent_snapshots(agent_id, beat_id);
    CREATE INDEX IF NOT EXISTS idx_states_beat ON beat_agent_states(beat_id);
  `);
  const projectColumns = conn.prepare("PRAGMA table_info(projects)").all() as Array<{ name: string }>;
  if (!projectColumns.some((column) => column.name === "language")) {
    conn.exec("ALTER TABLE projects ADD COLUMN language TEXT NOT NULL DEFAULT 'en'");
  }
}
