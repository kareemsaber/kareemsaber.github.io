import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import inventory from "../scripts/public-assets.json";

const slugs = ["charting-software", "flight-plan-simulator", "pdcs", "dynamic", "real-estate-crm"];
const routes = ["/", "/about/", "/work/", ...slugs.map(slug => `/work/${slug}/`)];
const widths = [1920, 1440, 1024, 768, 390, 320];
const review = process.env.PORTFOLIO_REVIEW_TEST === "1";
const demos = [
  { name: "Charting Software", slug: "charting-software", frame: "Aerodrome workspace", preview: "0:23", duration: 23 },
  { name: "Flight Plan Simulator", slug: "flight-plan-simulator", frame: "3D replay", preview: "0:12", duration: 12 },
].filter(({ slug }) => review || (inventory.approvedApplicationAssets as string[]).includes(`media/${slug}-demo.mp4`));

for (const width of widths) {
  test(`all eight pages render at ${width}px without overflow or broken assets`, async ({ page }) => {
    test.setTimeout(85_000);
    await page.setViewportSize({ width, height: 960 });
    const badResponses: string[] = [];
    const errors: string[] = [];
    page.on("response", response => {
      if (response.status() >= 400) badResponses.push(response.url());
    });
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() !== "error") return;
      const source = message.location().url;
      // The Windows test host injects this vendor script outside the application.
      if (source.includes(".kaspersky-labs.com/") && message.text() === "Permissions policy violation: unload is not allowed in this document.") return;
      errors.push(message.text());
    });
    const titles = new Set<string>();
    for (const route of routes) {
      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(response?.ok(), route).toBeTruthy();
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://kareemsaber.github.io${route}`);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S/);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/branding\/social/);
      titles.add(await page.title());

      const images = page.locator("main img");
      for (const image of await images.all()) {
        await image.scrollIntoViewIfNeeded();
        await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(1);
    }
    expect(titles.size).toBe(routes.length);
    expect(badResponses).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("home, work, case studies, context links, CV and contact connect", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Explore my work" }).click();
  await expect(page).toHaveURL(/#selected-work$/);
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Projects", exact: true }).click();
  await expect(page).toHaveURL(/\/work\/$/);
  const caseNames = ["Charting Software", "Flight Plan Simulator", "PDCS", "Dynamic", "Real Estate CRM"];
  for (let index = 0; index < caseNames.length; index++) {
    const name = caseNames[index];
    const link = index < 2
      ? page.getByRole("link", { name: `Read the ${name} case study` })
      : page.locator(".project-row").filter({ has: page.getByRole("heading", { name, exact: true }) }).getByRole("link");
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/work/${slugs[index]}/$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(caseNames[index]);
    await expect(page.getByRole("link", { name: /Next case study/ })).toHaveAttribute("href", `/work/${slugs[(index + 1) % slugs.length]}/`);
    await page.getByRole("link", { name: "Technology", exact: true }).click();
    await expect(page).toHaveURL(/#technology$/);
    await page.getByText("Technical challenge", { exact: true }).click();
    await expect(page.locator("details")).toHaveAttribute("open", "");
    await page.getByRole("link", { name: "All projects" }).click();
  }

  await page.getByRole("link", { name: "About", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Professional experience." })).toBeAttached();
  const download = page.waitForEvent("download");
  await page.locator("main").getByRole("link", { name: "Download CV" }).click();
  expect((await download).suggestedFilename()).toBe("karim-saber-cv.pdf");
  const cv = await request.get("/cv/karim-saber-cv.pdf");
  expect(cv.headers()["content-type"]).toBe("application/pdf");
  expect((await cv.body()).subarray(0, 5).toString()).toBe("%PDF-");

  await page.getByRole("link", { name: "Contact", exact: true }).click();
  await expect(page).toHaveURL(/#contact$/);
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/karim-saber-2ba62924a/");
  await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/kareemsaber");
});

test("dark mode covers project pages and persists across navigation and reload", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Dark mode" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  const light = await page.locator("#selected-work").evaluate(node => getComputedStyle(node).backgroundColor);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  const dark = await page.locator("#selected-work").evaluate(node => getComputedStyle(node).backgroundColor);
  expect(dark).not.toBe(light);
  await page.goto("/work/charting-software/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)])).toEqual([]);
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("keyboard focus, reduced motion and WCAG A/AA rules", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  const motion = await page.locator(".hero-copy").evaluate(node => getComputedStyle(node).animationDuration);
  expect(parseFloat(motion)).toBeLessThan(.001);

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(results.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]), `${route} at ${width}px`).toEqual([]);
    }
  }
});

test("static sitemap, indexing mode, 404 and private paths", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain(review ? "Disallow: /" : "Allow: /");
  const sitemap = await request.get("/sitemap.xml");
  const xml = await sitemap.text();
  for (const route of routes) expect(xml).toContain(`<loc>https://kareemsaber.github.io${route}</loc>`);
  expect((await request.get("/nonexistent/")).status()).toBe(404);
  expect((await request.get("/reference/Karim_Saber_Updated_CV.pdf")).status()).toBe(404);
  expect((await request.get("/.private/task_plan.md")).status()).toBe(404);
  if (!review) {
    expect((await request.get("/__review/charting-software-demo.mp4")).status()).toBe(404);
    expect((await request.get("/__owner/")).status()).toBe(404);
  }
});

test("videos load on demand, play and seek, and screenshots open in a keyboard-accessible viewer", async ({ page, request }) => {
  test.skip(!demos.length, "Candidate application footage belongs to the owner-review export.");
  test.setTimeout(60_000);
  const mediaRequests: string[] = [];
  page.on("request", request => {
    if (request.url().endsWith(".mp4")) mediaRequests.push(request.url());
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: /^Preview/ })).toHaveCount(0);
  await page.goto("/work/", { waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: /^Preview/ })).toHaveCount(0);
  expect(mediaRequests).toHaveLength(0);

  for (const project of demos) {
    await page.goto(`/work/${project.slug}/`);
    const preview = page.getByRole("button", { name: `Preview ${project.preview} · ${project.name} preview` });
    await preview.click();
    const previewDialog = page.getByRole("dialog");
    await expect(previewDialog).toBeVisible();
    await expect(previewDialog.getByRole("heading")).toHaveText(`${project.name} preview`);
    await expect(previewDialog.getByRole("button", { name: "Close media" })).toBeFocused();
    const previewVideo = previewDialog.locator("video");
    await expect.poll(() => previewVideo.evaluate(video => (video as HTMLVideoElement).duration)).toBeCloseTo(project.duration, 0);
    await page.keyboard.press("Escape");
    await expect(previewDialog).toBeHidden();
    await expect(preview).toBeFocused();

    await page.goto(`/work/${project.slug}/`);
    await page.getByRole("button", { name: "Play demonstration" }).click();
    const player = page.getByRole("dialog").locator("video");
    await expect(player).toHaveJSProperty("controls", true);
    await expect.poll(() => player.evaluate(video => (video as HTMLVideoElement).duration)).toBeGreaterThan(40);
    await player.evaluate(async node => {
      const video = node as HTMLVideoElement;
      await video.play();
    });
    await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).currentTime)).toBeGreaterThan(.2);
    await player.evaluate(node => { (node as HTMLVideoElement).currentTime = 25; });
    await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).currentTime)).toBeGreaterThan(24);
    await player.evaluate(node => { (node as HTMLVideoElement).pause(); });
    await expect(player).toHaveJSProperty("paused", true);
    await page.getByRole("button", { name: "Close media" }).click();
    await expect(player).toHaveCount(0);

    const shot = page.getByRole("button", { name: `Open ${project.frame} full screen` });
    await shot.click();
    await expect(page.getByRole("dialog").getByRole("img", { name: project.frame })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(shot).toBeFocused();

    const source = mediaRequests.find(url => url.endsWith(`${project.slug}-demo.mp4`));
    expect(source).toBeTruthy();
    const range = await request.get(source!, { headers: { Range: "bytes=0-255" } });
    expect(range.status()).toBe(206);
    expect((await range.body()).byteLength).toBe(256);
  }
});
