import { expect, test } from "@playwright/test";

test("creates a project and shows the simulation workspace", async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem("vibewriters-locale", "en"));
  await page.goto("/");
  await page.getByRole("button", { name: /New Story World/i }).click();
  await expect(page.getByText("Project created with default story agents.")).toBeVisible();
  await expect(page.getByRole("heading", { name: /The Glass Orchard · Main timeline/i })).toBeVisible();
  await page.getByRole("button", { name: /Run Scene Beats/i }).click();
  await expect(page.getByText("Simulation added new scene beats.")).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: /^Draft/i }).click();
  await expect(page.getByText("Markdown chapter drafted from this branch.")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Chapter One/i)).toBeVisible();
});
