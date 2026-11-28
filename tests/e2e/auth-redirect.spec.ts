import { expect, test } from "@playwright/test";

test("protected founder routes redirect unauthenticated visitor to /login (TC-F13-03)", async ({
  page,
}) => {
  for (const path of ["/", "/clients", "/templates", "/settings"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});

test("login page displays refused-account error state", async ({ page }) => {
  await page.goto("/login?error=FORBIDDEN");
  await expect(page.getByRole("alert", { name: "Sign-in status" })).toContainText(
    "This account isn't allowed.",
  );
});

test("login page displays cancelled Google sign-in state", async ({ page }) => {
  await page.goto("/login?error=access_denied");
  await expect(page.getByRole("alert", { name: "Sign-in status" })).toContainText(
    "Google sign-in was cancelled.",
  );
});
