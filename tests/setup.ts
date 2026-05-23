import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach } from "vitest";
import { closeDbForTests } from "@/db/client";

let testDir = "";

beforeEach(() => {
  testDir = fs.mkdtempSync(path.join(os.tmpdir(), "vibewriters-"));
  process.env.TEST_DATABASE_URL = path.join(testDir, "test.sqlite");
  process.env.AI_PROVIDER = "mock";
});

afterEach(() => {
  closeDbForTests();
  delete process.env.TEST_DATABASE_URL;
  fs.rmSync(testDir, { recursive: true, force: true });
});
