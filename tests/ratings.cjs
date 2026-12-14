// Exercise the Apps Script and the real form together without a Google
// account. All spreadsheet rows and network responses live in memory.
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");
const endpoint = readFileSync("get-a-quote.html", "utf8").match(
  /action="(https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec)"/,
)[1];
const rows = [
  ["Status", "Stars", "Comment", "Received", "Submission ID", "Consent"],
];
const cache = new Map();
const sheet = {
  getLastRow: () => rows.length,
  getLastColumn: () => Math.max(...rows.map((row) => row.length)),
  setFrozenRows() {},
  setColumnWidth() {},
  hideColumns() {},
  getRange(row, col, n, width) {
    return {
      getValues: () =>
        rows
          .slice(row - 1, row - 1 + n)
          .map((r) => r.slice(col - 1, col - 1 + width)),
      setValues: function (values) {
        assert.equal(row, 1);
        assert.equal(n, 1);
        rows[0] = Array.from(values[0]);
        return this;
      },
      setBackground() {
        return this;
      },
      setFontColor() {
        return this;
      },
      setFontWeight() {
        return this;
      },
      setNumberFormat() {
        return this;
      },
      setWrap() {},
      setDataValidation() {},
      createTextFinder(id) {
        return {
          matchEntireCell: () => ({
            findNext: () => rows.find((r) => r[col - 1] === id),
          }),
        };
      },
    };
  },
  appendRow(row) {
    for (const column of [2, 6]) {
      if (row[column])
        assert(row[column].startsWith("'"), "sheet cells must be text");
      row[column] = row[column].slice(1);
    }
    rows.push(row);
  },
};
const env = {
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: () => "test",
      setProperty() {},
    }),
  },
  SpreadsheetApp: {
    openById: () => ({ getSheetByName: () => sheet }),
    getActiveSpreadsheet: () => ({
      getSheetByName: () => sheet,
      getId: () => "test",
      setActiveSheet() {},
    }),
    newDataValidation: () => ({
      requireValueInList() {
        return this;
      },
      setAllowInvalid() {
        return this;
      },
      build() {},
    }),
    flush() {},
  },
  LockService: {
    getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
  },
  CacheService: {
    getScriptCache: () => ({
      get: (k) => cache.get(k),
      put: (k, v) => cache.set(k, v),
      remove: (k) => cache.delete(k),
    }),
  },
  ContentService: {
    MimeType: { JSON: "json" },
    createTextOutput: (text) => ({ setMimeType: () => JSON.parse(text) }),
  },
};
vm.runInNewContext(readFileSync("ratings/Code.gs", "utf8"), env);
// The owner upgrades the existing sheet before replacing the web app version.
const original = ["Approved", 4, "Old entry", 0, "prior", "public-v1"];
rows.push([...original, "custom data"]);
assert.throws(() => env.setupRatings(), /column G/);
assert.equal(rows[1][6], "custom data");
rows[1].pop();
env.setupRatings();
env.setupRatings();
assert.deepEqual(rows[1], original);
assert.equal(rows[0][6], "Display name");
rows.pop();
const vote = {
  id: "a".repeat(32),
  rating: "2",
  comment: "=1+1",
  consent: "public-v1",
};
for (const invalid of [
  { rating: "0" },
  { rating: "6" },
  { rating: "3.5" },
  { comment: "x".repeat(181) },
  { id: "" },
  { consent: "" },
  { website: "spam" },
  { displayName: "No name consent" },
  ...["", "   ", "long".repeat(11), "a\nb"].map((displayName) => ({
    displayName,
    consent: "public-v2",
  })),
]) {
  assert.equal(env.doPost({ parameter: { ...vote, ...invalid } }).ok, false);
}
assert.equal(rows.length, 1);
assert.equal(env.doPost({ parameter: vote }).ok, true);
assert.equal(env.doPost({ parameter: vote }).ok, true);
assert.equal(rows.length, 2);
assert.equal(rows[1][0], "Pending");
assert.deepEqual(env.doGet(), {
  count: 0,
  sum: 0,
  reviews: [],
  displayNames: true,
});
assert.equal(
  env.doPost({
    parameter: {
      ...vote,
      id: "e".repeat(32),
      consent: "public-v2",
      displayName: "=1+1",
    },
  }).ok,
  true,
);
assert.equal(rows.pop()[6], "=1+1");
rows[1][0] = "Rejected";
rows.push(
  ["Approved", 5, "private feedback"],
  ["Approved", 5, "", 0, "b", "public-v1"],
  [
    "Approved",
    1,
    "<strong>Plain text</strong>",
    0,
    "c",
    "public-v1",
    "Private note",
  ],
);
const refresh = () =>
  env.onEdit({
    range: { getSheet: () => ({ getName: () => "Website ratings" }) },
  });
refresh();
assert.deepEqual(env.doGet(), {
  count: 2,
  sum: 6,
  displayNames: true,
  reviews: [{ rating: 1, comment: "<strong>Plain text</strong>" }],
});

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const width of [1366, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 820 } });
      const errors = [],
        submitted = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/*", (route) => {
        const request = route.request(),
          url = new URL(request.url());
        if (url.origin === base.origin) return route.continue();
        if (url.href !== endpoint) {
          if (url.hostname.endsWith("pageclip.co"))
            errors.push("Pageclip received a public review");
          return route.abort();
        }
        const headers = { "Access-Control-Allow-Origin": "*" };
        if (request.method() === "GET")
          return route.fulfill({ headers, json: env.doGet() });
        const parameter = Object.fromEntries(
          new URLSearchParams(request.postData()),
        );
        submitted.push(parameter);
        const result = env.doPost({ parameter });
        // Lose a response after the row has been inserted.
        if (submitted.length === 1) return route.abort();
        return route.fulfill({ headers, json: result });
      });
      await page.goto(
        new URL(width === 390 ? "about.html#reviews" : "#reviews", base).href,
      );
      await page.getByText("★ 3.0 / 5").waitFor();
      assert.match(
        await page.locator(".website-score").textContent(),
        /2 website ratings/,
      );
      assert.equal(await page.locator("blockquote strong").count(), 0);
      assert.equal(await page.locator(".quotes figure").count(), 5);
      assert.equal(
        await page
          .locator(".quotes figure")
          .first()
          .locator(".stars")
          .textContent(),
        "★☆☆☆☆",
      );
      assert.equal(
        await page.locator(".quotes figcaption").first().textContent(),
        "Anonymous",
      );
      await page.locator("[data-write]").click();
      assert.match(await page.locator("#privacy").textContent(), /published/);
      assert.equal(
        await page.locator('#feedback [name="website"]').isVisible(),
        false,
      );
      await page.getByRole("radio", { name: "3 stars" }).check();
      const nameField = page.getByLabel("Your name");
      const displayName = width === 390 ? "శ్రీ" : "Asha <b>R</b>";
      await nameField.fill("   ");
      assert.equal(await nameField.evaluate((el) => el.checkValidity()), false);
      await nameField.fill(" " + displayName + " ");
      const comment = width === 390 ? "" : "A public comment";
      await page.locator("#feedback textarea").fill(comment);
      const button = page.getByRole("button", { name: "Share review" });
      const before = rows.length;
      await button.click();
      await page.locator(".email-review").waitFor();
      await button.click();
      await page.getByText(/awaiting approval/).waitFor();
      assert.equal(rows.length, before + 1);
      assert.deepEqual(submitted[0], submitted[1]);
      assert.equal(env.doGet().count, 2);
      assert.equal(rows.at(-1)[0], "Pending");
      assert.equal(rows.at(-1)[6], displayName);
      assert.equal(rows.at(-1)[5], "public-v2");
      assert(!JSON.stringify(env.doGet()).includes(displayName));
      rows.at(-1)[0] = "Approved";
      refresh();
      await page.reload();
      await page.getByText("3 website ratings").waitFor();
      if (comment) {
        assert.equal(
          await page.locator(".quotes figcaption").first().textContent(),
          displayName,
        );
        assert.equal(await page.locator(".quotes figcaption b").count(), 0);
      } else {
        assert(!JSON.stringify(env.doGet()).includes(displayName));
      }
      assert.equal(
        await page.locator(".quotes figure").count(),
        comment ? 6 : 5,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      rows.pop();
      refresh();
      assert.deepEqual(errors, []);
      await page.close();
      console.log(
        "Public moderation, retries, consent and rating count passed",
        width,
      );
    }
  } finally {
    await browser.close();
  }
})();
