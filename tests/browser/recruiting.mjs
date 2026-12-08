import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

// Local-only fixtures. The service key is used exclusively to create and clean up test identities.
const supabaseUrl = "http://127.0.0.1:54321";
const appUrl = "http://127.0.0.1:3100";
const anonKey = process.env.E2E_ANON_KEY;
const serviceKey = process.env.E2E_SERVICE_ROLE_KEY;
assert.ok(
  anonKey && serviceKey,
  "Provide keys from the disposable local Supabase stack.",
);
const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const fixtureIds = [];
const run = randomUUID().slice(0, 8);
const browser = await chromium.launch({ channel: "chrome", headless: true });

async function builder(label) {
  const name = label + " " + run;
  const email = label.toLowerCase() + "-" + run + "@example.test";
  const password = randomUUID();
  const account = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  assert.ifError(account.error);
  fixtureIds.push(account.data.user.id);
  const jar = new Map();
  const client = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll: (items) => {
        for (const { name, value } of items) jar.set(name, value);
      },
    },
  });
  const session = await client.auth.signInWithPassword({ email, password });
  assert.ifError(session.error);
  const context = await browser.newContext({ baseURL: appUrl });
  await context.addCookies(
    Array.from(jar, ([name, value]) => ({ name, value, url: appUrl })),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  return { id: account.data.user.id, name, client, page, context };
}
async function send(page, message) {
  await page
    .getByRole("textbox", { name: "Message", exact: true })
    .fill(message);
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await page.getByRole("log").getByText(message, { exact: true }).waitFor();
}

try {
  const owner = await builder("Maker");
  const applicant = await builder("Applicant");
  const outsider = await builder("Observer");
  const outsiderRequest = await outsider.client.rpc("request_connection", {
    target: owner.id,
  });
  assert.ifError(outsiderRequest.error);
  const sideThread = await owner.client.rpc("accept_connection", {
    request_id: outsiderRequest.data.id,
  });
  assert.ifError(sideThread.error);
  const fixture = await owner.client
    .from("projects")
    .insert({
      owner_id: owner.id,
      name: "Recruiting " + run,
      tagline: "A local integration fixture",
    })
    .select("id")
    .single();
  assert.ifError(fixture.error);
  const projectPath = "/projects/" + fixture.data.id;
  await owner.page.goto(projectPath);
  await owner.page.getByRole("button", { name: "Add a role" }).click();
  await owner.page.getByLabel("Role title").fill("Founding designer");
  await owner.page
    .getByLabel("Skills, separated by commas")
    .fill("Design, Figma");
  await owner.page.getByLabel("Time commitment").fill("5 hours per week");
  await owner.page.getByRole("button", { name: "Publish role" }).click();
  await owner.page
    .getByRole("heading", { name: "Founding designer", exact: true })
    .waitFor();
  const visitor = await browser.newPage({ baseURL: appUrl });
  await visitor.goto(projectPath);
  await visitor
    .getByRole("heading", { name: "Founding designer", exact: true })
    .waitFor();
  await visitor.getByRole("link", { name: "Sign in to apply" }).waitFor();
  await applicant.page.goto(projectPath);
  await applicant.page
    .getByRole("button", { name: "Apply for this role" })
    .click();
  const intro = "I can design and test an interactive prototype for this team.";
  await applicant.page.getByLabel("Your introduction").fill(intro);
  await applicant.page
    .getByRole("button", { name: "Submit application" })
    .click();
  await applicant.page
    .getByText("Application pending", { exact: false })
    .waitFor();
  await owner.page.reload();
  await owner.page.getByText(intro, { exact: true }).waitFor();
  await owner.page.getByRole("button", { name: "Reply privately" }).click();
  await owner.page.waitForURL(/\/messages\?conversation=/);
  const thread = new URL(owner.page.url()).searchParams.get("conversation");
  assert.ok(
    thread && thread !== sideThread.data,
    "Reply opens the applicant's thread",
  );
  await owner.page
    .getByRole("heading", { name: applicant.name, exact: true })
    .waitFor();
  const first = "Can we review a prototype together?";
  await send(owner.page, first);
  await applicant.page.reload();
  await applicant.page.getByRole("link", { name: "Open conversation" }).click();
  await applicant.page
    .getByRole("log")
    .getByText(first, { exact: true })
    .waitFor();
  await send(applicant.page, "Yes, I can share a prototype tomorrow.");
  const privateThread = await outsider.context.request.get(
    "/api/conversation?id=" + thread,
  );
  assert.equal(privateThread.status(), 404);
  await outsider.page.goto(projectPath);
  assert.equal(
    await outsider.page.getByText(intro, { exact: true }).count(),
    0,
  );

  await owner.page.goto(projectPath);
  await owner.page
    .getByText("1 recruiting conversation with replies from both people")
    .waitFor();
  await owner.page.getByRole("button", { name: "Accept to team" }).click();
  await owner.page
    .getByRole("region", { name: "Team", exact: true })
    .getByText(applicant.name, { exact: true })
    .waitFor();
  await applicant.page.goto(projectPath);
  const milestone = "Shared our first interactive prototype";
  await applicant.page.getByLabel("Team update").fill(milestone);
  await applicant.page.getByRole("button", { name: "Publish update" }).click();
  await applicant.page.getByText(milestone, { exact: true }).waitFor();
  await visitor.reload();
  await visitor.getByText(milestone, { exact: true }).waitFor();

  await applicant.page
    .getByRole("button", { name: "Follow project", exact: true })
    .click();
  await applicant.page
    .getByRole("button", { name: "Following project", exact: true })
    .waitFor();
  await applicant.page.goto("/");
  const update = applicant.page
    .getByRole("article")
    .filter({ hasText: milestone });
  await update
    .getByRole("button", { name: "Bookmark post", exact: true })
    .click();
  await update
    .getByRole("button", { name: "Remove bookmark", exact: true })
    .waitFor();
  const postId = (await update.getAttribute("id")).replace(/^post-/, "");
  for (const collection of ["bookmarks", "following"]) {
    const page = await applicant.context.request.get("/api/" + collection);
    assert.equal(page.status(), 200, collection + " should load");
    const result = await page.json();
    assert.ok(
      result.posts.some((post) => post.id === postId && post.bookmarked),
      collection + " contains the saved team update",
    );
    assert.ok(
      result.projects.some((project) => project.id === fixture.data.id),
      collection + " includes project context",
    );
  }

  // Connection requests use the same pairwise thread, including after recruitment.
  await applicant.page.goto("/cofounders");
  await applicant.page
    .getByRole("button", { name: "Directory", exact: true })
    .click();
  const makerCard = applicant.page.getByRole("article").filter({
    has: applicant.page.getByRole("link", { name: owner.name, exact: true }),
  });
  await makerCard.getByRole("button", { name: "Connect", exact: true }).click();
  await makerCard
    .getByRole("button", { name: "Request sent", exact: true })
    .waitFor();
  await owner.page.goto("/cofounders");
  await owner.page.getByRole("button", { name: "Accept", exact: true }).click();
  await owner.page.getByText("No pending requests.", { exact: true }).waitFor();
  const duplicate = await owner.client
    .from("conversations")
    .select("id")
    .eq("participant_low", [owner.id, applicant.id].sort()[0])
    .eq("participant_high", [owner.id, applicant.id].sort()[1]);
  assert.ifError(duplicate.error);
  assert.deepEqual(duplicate.data, [{ id: thread }]);
  await applicant.page.goto("/messages?conversation=" + thread);
  await applicant.page
    .getByRole("button", { name: "Report message or block builder" })
    .first()
    .click();
  await applicant.page
    .getByLabel("What happened?")
    .fill("Please review this message from the fixture.");
  await applicant.page.getByRole("button", { name: "Send report" }).click();
  await applicant.page
    .getByText("Report sent for moderator review", { exact: true })
    .waitFor();
  await applicant.page
    .getByRole("button", { name: "Report profile or block builder" })
    .click();
  await applicant.page
    .getByRole("button", { name: "Block " + owner.name, exact: true })
    .click();
  await applicant.page
    .getByRole("button", { name: "Confirm block", exact: true })
    .click();
  await applicant.page.getByText("Builder blocked", { exact: true }).waitFor();
  const blockedThread = await owner.context.request.get(
    "/api/conversation?id=" + thread,
  );
  assert.equal(blockedThread.status(), 404);
  await applicant.page.goto("/safety");
  await applicant.page
    .getByRole("button", { name: "Unblock", exact: true })
    .click();
  await applicant.page.getByText("You haven't blocked anyone.").waitFor();
  assert.equal(
    (
      await owner.context.request.get("/api/conversation?id=" + thread)
    ).status(),
    200,
  );
  await outsider.page.goto("/safety");
  await outsider.page
    .getByRole("button", { name: "Delete account", exact: true })
    .click();
  await outsider.page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await outsider.page
    .getByRole("button", { name: "Permanently delete account" })
    .click();
  await outsider.page.waitForURL(/\/login$/);
  const erased = await admin.auth.admin.getUserById(outsider.id);
  assert.ok(erased.error && !erased.data.user);
  fixtureIds.splice(fixtureIds.indexOf(outsider.id), 1);
  console.log(
    "Passed public discovery, application, replies, membership, build log, connection, reporting, blocking, account deletion and privacy checks.",
  );
} finally {
  await browser.close();
  for (const id of fixtureIds) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error)
      throw new Error(
        "Could not clean up local integration fixture: " + error.message,
      );
  }
}
