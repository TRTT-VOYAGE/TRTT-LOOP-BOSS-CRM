const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const BASE_URL = process.env.CRM_TEST_BASE_URL || "http://127.0.0.1:4173";
const STORAGE_KEY = "trtt.clientflow.crm.workspace.v1";

function syntheticSnapshot() {
  return {
    schemaVersion: 4,
    customers: [{
      id: "CF-BROWSER-ROUNDTRIP-1",
      name: "Synthetic Browser Fixture Ltd",
      contact: "Test Contact",
      email: "browser-fixture@example.test",
      phone: "+390000000000",
      type: "Company",
      status: "Lead",
      owner: "QA Fixture",
      updated: "2026-12-27",
      communicationPreferences: {
        emailMarketing: "unknown",
        smsMarketing: "unknown",
        updatedAt: ""
      }
    }],
    tasks: [],
    opportunities: [],
    segments: [],
    timeline: {
      "CF-BROWSER-ROUNDTRIP-1": [["Fixture created", "Synthetic browser test data only"]]
    },
    interactions: [{
      id: "CF-INT-BROWSER-ROUNDTRIP-1",
      customerId: "CF-BROWSER-ROUNDTRIP-1",
      type: "Email",
      summary: "Synthetic interaction must survive a real browser download and restore",
      occurredAt: "2026-12-27T10:00:00.000Z"
    }],
    audit: [{
      id: "CF-AUD-BROWSER-ROUNDTRIP-1",
      at: "2026-12-27T10:00:00.000Z",
      action: "create",
      entity: "customer",
      recordId: "CF-BROWSER-ROUNDTRIP-1"
    }]
  };
}

test("browser downloads a schema-v4 backup and restores its interaction into isolated local storage", async t => {
  const browser = await chromium.launch({ headless: true });
  const backupPath = path.join(os.tmpdir(), "clientflow-browser-roundtrip-" + process.pid + ".json");
  t.after(async () => {
    await browser.close();
    await fs.rm(backupPath, { force: true });
  });

  const sourceContext = await browser.newContext({ acceptDownloads: true });
  const sourcePage = await sourceContext.newPage();
  await sourcePage.addInitScript(({ key, snapshot }) => {
    window.localStorage.setItem(key, JSON.stringify(snapshot));
  }, { key: STORAGE_KEY, snapshot: syntheticSnapshot() });

  await sourcePage.goto(BASE_URL, { waitUntil: "load" });
  await sourcePage.locator('#primary-nav button.nav-parent[aria-controls="children-workspace"]').click();
  await sourcePage.locator('#primary-nav .nav-child[data-route="crm"]').click();
  await sourcePage.locator("#crm-backup").waitFor({ state: "visible" });

  const downloadPromise = sourcePage.waitForEvent("download");
  await sourcePage.locator("#crm-backup").click();
  const download = await downloadPromise;
  await download.saveAs(backupPath);

  const exported = JSON.parse(await fs.readFile(backupPath, "utf8"));
  assert.equal(exported.schemaVersion, 4);
  assert.equal(exported.interactions.length, 1);
  assert.equal(exported.interactions[0].id, "CF-INT-BROWSER-ROUNDTRIP-1");
  assert.equal(exported.customers[0].id, "CF-BROWSER-ROUNDTRIP-1");

  const restoreContext = await browser.newContext();
  const restorePage = await restoreContext.newPage();
  await restorePage.goto(BASE_URL, { waitUntil: "load" });
  await restorePage.locator('#primary-nav button.nav-parent[aria-controls="children-workspace"]').click();
  await restorePage.locator('#primary-nav .nav-child[data-route="crm"]').click();
  await restorePage.locator("#crm-import-trigger").click();
  await restorePage.locator("#crm-import-file").setInputFiles(backupPath);

  await restorePage.waitForFunction(() => {
    const toast = document.getElementById("toast");
    return toast && toast.textContent.includes("1 interactions added");
  });

  const restored = await restorePage.evaluate(key => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  assert.ok(restored, "restored workspace must be persisted in browser localStorage");
  assert.ok(restored.interactions.some(item => item.id === "CF-INT-BROWSER-ROUNDTRIP-1"));
  assert.ok(restored.customers.some(item => item.id === "CF-BROWSER-ROUNDTRIP-1"));

  await sourceContext.close();
  await restoreContext.close();
});
