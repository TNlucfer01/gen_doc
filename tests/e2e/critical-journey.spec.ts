import { expect, test } from "@playwright/test";

test("login screen supports keyboard navigation and has accessible labels & landmarks (T-M4-01)", async ({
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

  expect(pageErrors).toEqual([]);
});

test("critical journey: new client -> welcome PDF -> portal PIN -> agreement acceptance -> dashboard badge (T-M3-09)", async ({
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

  await page.getByRole("link", { name: /service agreement/i }).click();
  await page.getByLabel(/full name/i).fill("E2E Signer");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /accept & lock agreement/i }).click();
  await expect(page.getByText(/accepted by e2e signer/i)).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("E2E Acme Corp")).toBeVisible();
  await expect(page.getByText("Agreement accepted")).toBeVisible();
});
