import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ndjson = (text: string) =>
  [{ t: "start" }, ...text.match(/.{1,12}/gs)!.map((v) => ({ t: "text", v })), { t: "done", stop: "end_turn", model: "m", usage: {} }].map((e) => JSON.stringify(e)).join("\n") + "\n";

async function mockApi(page: Page, opts: { required?: boolean } = {}) {
  await page.route("**/api/auth/status", (r) => r.fulfill({ json: { required: Boolean(opts.required), signedIn: false, configured: true } }));
  await page.route("**/api/agents/chat", async (route) => {
    const body = route.request().postDataJSON();
    if (body.mode === "plan") {
      return route.fulfill({ json: { plan: { summary: "Menu data and copy first.", reviewer: "qa-engineer", experts: [
        { agentId: "menu-data-nutrition-steward", task: "Item data" },
        { agentId: "bilingual-content-editor", task: "EN/ES copy" },
      ] } } });
    }
    const text = {
      chat: `Hi from **${body.agentId}**.\n\n- point one\n- point two`,
      expert: `${body.agentId} answer.`,
      review: "No blockers. Minor: add alt text.",
      synthesize: "**Answer**: ship it.\n\n**Next steps**\n1. Add the item (menu-data-nutrition-steward)",
    }[body.mode as string]!;
    return route.fulfill({ status: 200, contentType: "application/x-ndjson", body: ndjson(text) });
  });
}

test("lists the team with names, roles and model badges", async ({ page, isMobile }) => {
  await mockApi(page);
  await page.goto("/staff/agents/");
  if (isMobile) await page.getByRole("button", { name: "Show the team list" }).click();
  const nav = page.getByRole("navigation", { name: "Agents" });
  await expect(nav.getByRole("button")).toHaveCount(13); // 12 agents + Ask the whole team
  await expect(nav.getByRole("button", { name: /Sable/ })).toContainText("sonnet");
  await expect(nav.getByRole("button", { name: /Marisol/ })).toContainText("opus");
  await expect(nav.getByRole("button", { name: /Lucía/ })).toContainText("haiku");
});

test("one-on-one chat streams an answer", async ({ page }) => {
  await mockApi(page);
  await page.goto("/staff/agents/#qa-engineer");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Odette");
  await page.getByLabel("Your message").fill("What's on the release checklist?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator(".msg--assistant")).toContainText("point two");
  await expect(page.locator(".msg--assistant strong")).toHaveText("qa-engineer");
  await expect(page.getByRole("button", { name: "Read this answer aloud" })).toBeVisible();
});

test("ask the whole team: plan, parallel experts, review, synthesis", async ({ page }) => {
  await mockApi(page);
  await page.goto("/staff/agents/");
  await page.getByRole("button", { name: /We want to add a seasonal guava pastelito/ }).click();
  await expect(page.locator(".step--expert")).toHaveCount(2);
  await expect(page.locator(".step--expert").first()).toContainText("menu-data-nutrition-steward answer.");
  await expect(page.locator(".step").filter({ hasText: "reviews the answers" })).toContainText("No blockers");
  await expect(page.locator(".step--final")).toContainText("ship it");
  await expect(page.locator(".step__state.is-done")).toHaveCount(5);
});

test("shows the staff sign-in when the password gate is on", async ({ page }) => {
  await mockApi(page, { required: true });
  await page.goto("/staff/agents/");
  await expect(page.getByRole("dialog", { name: "Staff sign-in" })).toBeVisible();
});

for (const path of ["/", "/staff/agents/", "/resources/", "/guide/"]) {
  for (const scheme of ["light", "dark"] as const) {
    test(`no axe violations on ${path} (${scheme})`, async ({ page }) => {
      await mockApi(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
    });
  }
}
