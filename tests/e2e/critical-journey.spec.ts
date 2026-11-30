import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoSeriousAxeViolations(page: Page, contextLabel: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const seriousOrCritical = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(
    seriousOrCritical,
    `Serious/critical axe violations on ${contextLabel}: ${JSON.stringify(seriousOrCritical, null, 2)}`,
  ).toEqual([]);
}

test("login screen passes axe WCAG 2.2 AA scan & keyboard navigation (T-M4-01)", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.goto("/login");

  const heading = page.getByRole("heading", { level: 1, name: /sign in/i });
  await expect(heading).toBeVisible();

  const googleButton = page.getByRole("button", { name: /continue with google/i });
  await expect(googleButton).toBeVisible();
  await googleButton.focus();
  await expect(googleButton).toBeFocused();

  await expectNoSeriousAxeViolations(page, "/login");
  expect(pageErrors).toEqual([]);
});

test("unknown portal token returns generic 404 without PIN leak & Google OAuth initiates cleanly (TC-F05-04, TC-F13-01)", async ({
  page,
  request,
}) => {
  test.skip(
    !process.env.DATABASE_URL,
    "Requires live DATABASE_URL to check portal token lookup and Better Auth runtime.",
  );

  const portalRes = await page.goto("/p/nonexistent-token-e2e-check");
  expect(portalRes?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This link is not available" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/pin/i);
  await expectNoSeriousAxeViolations(page, "/p/nonexistent-token-e2e-check");

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    const socialRes = await request.post("/api/auth/sign-in/social", {
      headers: { Origin: "http://localhost:3000" },
      data: { provider: "google", callbackURL: "/" },
    });
    expect(socialRes.status()).toBe(200);
    const body = (await socialRes.json()) as { url?: string; redirect?: boolean };
    expect(body.url).toContain("https://accounts.google.com/o/oauth2/v2/auth");
    expect(body.url).toContain(encodeURIComponent(process.env.GOOGLE_CLIENT_ID));
  }
});

test("critical journey: new client -> welcome PDF -> portal PIN -> agreement acceptance -> dashboard badge + axe checks (T-M3-09, T-M4-01)", async ({
  page,
  context,
}) => {
  test.skip(
    !process.env.DATABASE_URL || !process.env.E2E_SESSION_COOKIE,
    "Requires live DATABASE_URL + E2E_SESSION_COOKIE (seeded session) to execute full DB journey.",
  );

  await context.addCookies([
    {
      name: "better-auth.session_token",
      value: process.env.E2E_SESSION_COOKIE ?? "",
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
  ]);

  await page.goto("/");
  await expectNoSeriousAxeViolations(page, "dashboard");

  await page.goto("/clients/new");
  await page.getByLabel(/client name/i).fill("E2E Acme Corp");
  await page.getByLabel(/project name/i).fill("Onboarding Launch");
  await page.getByRole("button", { name: /create client/i }).click();

  const pinLocator = page.getByTestId("one-time-portal-pin");
  await expect(pinLocator).toBeVisible();
  const portalPin = (await pinLocator.textContent())?.trim() ?? "";
  expect(portalPin).toMatch(/^\d{6}$/);

  const portalUrl = await page.locator("#created-portal-url").inputValue();
  expect(portalUrl).toContain("/p/");

  await page.getByRole("link", { name: /open client workspace/i }).click();
  await expectNoSeriousAxeViolations(page, "client workspace");

  await page
    .getByRole("link", { name: /welcome document/i })
    .first()
    .click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: /download pdf/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);

  await page.goto(portalUrl);
  await page.getByLabel(/portal pin/i).fill(portalPin);
  await page.getByRole("button", { name: /unlock portal/i }).click();
  await expectNoSeriousAxeViolations(page, "client portal home");

  await page.getByRole("link", { name: /service agreement/i }).click();
  await page.getByLabel(/full name/i).fill("E2E Signer");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /accept & lock agreement/i }).click();
  await expect(page.getByText(/accepted by e2e signer/i)).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("E2E Acme Corp")).toBeVisible();
  await expect(page.getByText("Agreement accepted")).toBeVisible();
});
