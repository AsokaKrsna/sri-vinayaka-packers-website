// Local Google Forms and MailApp doubles. No messages or external requests.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const url = "http://127.0.0.1:3000/get-a-quote.html";
const endpoint = "https://script.google.com/macros/s/LOCAL_TEST/exec";
const owner = "owner@example.test";
const properties = new Map(),
  questions = [],
  saved = [],
  messages = [],
  triggers = [];
let mailAvailable = true,
  accepting = true;
const settings = {
  getProperty: (key) => properties.get(key),
  setProperty: (key, value) => properties.set(key, value),
  setProperties: (obj) =>
    Object.entries(obj).forEach(([k, v]) => properties.set(k, v)),
};
function addQuestion(kind) {
  const id = questions.length;
  const item = {
    setTitle(title) {
      this.title = title;
      return this;
    },
    setRequired(required) {
      this.required = required;
      return this;
    },
    setChoiceValues(options) {
      this.options = options;
      return this;
    },
    getId: () => id,
    ["as" + kind + "Item"]() {
      return this;
    },
    createResponse(value) {
      return [this.title, value];
    },
  };
  questions.push(item);
  return item;
}
const form = {
  getId: () => "test-form",
  isAcceptingResponses: () => accepting,
  getItemById: (i) => questions[i],
  getEditUrl: () => "https://docs.google.com/forms/d/example/edit",
  addListItem: () => addQuestion("List"),
  addTextItem: () => addQuestion("Text"),
  addParagraphTextItem: () => addQuestion("ParagraphText"),
  supportsAdvancedResponderPermissions: () => false,
  createResponse() {
    const values = {};
    return {
      withItemResponse([title, value]) {
        values[title] = value;
      },
      submit() {
        saved.push(values);
        return { getId: () => String(saved.length) };
      },
    };
  },
};
for (const name of [
  "setCollectEmail",
  "setLimitOneResponsePerUser",
  "setPublishingSummary",
  "setAllowResponseEdits",
  "setConfirmationMessage",
]) {
  form[name] = (value) => {
    if (name !== "setConfirmationMessage") assert.equal(value, false);
    return form;
  };
}
const env = {
  PropertiesService: { getScriptProperties: () => settings },
  Session: { getEffectiveUser: () => ({ getEmail: () => owner }) },
  FormApp: {
    create: () => form,
    openById: (id) => {
      assert.equal(id, form.getId());
      return form;
    },
  },
  MailApp: {
    sendEmail(...args) {
      if (!mailAvailable) throw Error("quota");
      messages.push(args);
    },
  },
  ScriptApp: {
    getProjectTriggers: () => triggers,
    newTrigger(name) {
      return {
        forForm(target) {
          assert.equal(target, form);
          return this;
        },
        onFormSubmit() {
          return this;
        },
        create() {
          triggers.push({
            getHandlerFunction: () => name,
            getTriggerSourceId: form.getId,
          });
        },
      };
    },
  },
  LockService: {
    getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
  },
  ContentService: {
    MimeType: { JSON: "json" },
    createTextOutput: (raw) => ({ setMimeType: () => JSON.parse(raw) }),
  },
};
vm.runInNewContext(readFileSync("ratings/Code.gs", "utf8"), env);
env.setupRatings = () => {};
env.setupWebsite();
env.setupWebsite();
assert.equal(questions.length, 8);
assert.equal(triggers.length, 1);
assert.equal(questions.filter((item) => item.required).length, 6);
env.onQuoteResponse({ source: form });
assert.equal(messages.length, 1);
assert.equal(messages[0][0], owner);
messages.length = 0;

const fields = {
  departure: "Poranki",
  delivery: "Hyderabad",
  name: "Test customer",
  move_type: "Home",
  phone: "+91 00000 00000",
  message: "Test inventory",
  date: "2034-03-30",
  email: "customer@example.test",
};
const quote = { ...fields, type: "quote", id: "b".repeat(32) };
const submit = (values) => env.doPost({ parameter: values });
for (const override of [
  { move_type: "invalid" },
  { website: "spam" },
  { name: " " },
  { date: "2034-02-30" },
  { phone: "1234" },
  { email: "oops" },
  { id: "" },
])
  assert.equal(submit({ ...quote, ...override }).ok, false);
accepting = false;
assert.equal(submit(quote).ok, false);
assert.equal(saved.length, 0);
assert.equal(messages.length, 0);
accepting = true;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const width of [1366, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 820 } });
      const errors = [],
        requests = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const before = saved.length;
      await page.route("**/*", async (route) => {
        const req = route.request();
        if (req.url() === url) {
          const html = readFileSync("get-a-quote.html", "utf8").replace(
            /action="https:\/\/send.pageclip.co\/[^"]+"/,
            'action="' + endpoint + '"',
          );
          return route.fulfill({ contentType: "text/html", body: html });
        }
        if (req.url().startsWith("http://127.0.0.1:3000/"))
          return route.continue();
        if (req.url() !== endpoint) {
          if (req.url().includes("pageclip.co"))
            errors.push("Google quote went to Pageclip");
          return route.abort();
        }
        assert.equal(req.method(), "POST");
        const body = Object.fromEntries(new URLSearchParams(req.postData()));
        requests.push(body);
        // Lose the browser receipt after Forms saved the submission.
        const result = submit(body);
        if (requests.length === 1) return route.abort();
        return route.fulfill({
          json: result,
          headers: { "Access-Control-Allow-Origin": "*" },
        });
      });
      await page.goto(url);
      assert.equal(
        await page.locator("[data-provider]").textContent(),
        "Google Forms",
      );
      for (const [key, value] of Object.entries(fields)) {
        if (key !== "move_type")
          await page.locator('#estimate [name="' + key + '"]').fill(value);
      }
      await page.getByRole("button", { name: "Request quote" }).click();
      await page.getByRole("button", { name: "Try again" }).click();
      await page.getByRole("heading", { name: "Quote request sent" }).waitFor();
      assert.deepEqual(requests[0], requests[1]);
      assert.equal(requests.length, 2);
      assert.equal(saved.length, before + 1);
      assert.equal(saved.at(-1)["Pickup location"], fields.departure);
      assert.equal(saved.at(-1)["What should we collect?"], fields.message);
      assert.equal(saved.at(-1).Phone, fields.phone);
      assert.equal(saved.at(-1).Email, fields.email);
      assert.equal(messages.length, saved.length);
      const [recipient, subject, body] = messages.at(-1);
      assert.equal(recipient, owner);
      assert(body.includes(form.getEditUrl() + "#responses"));
      assert.doesNotMatch(
        subject + body,
        /customer@example|Test customer|00000|Test inventory/,
      );
      assert.deepEqual(errors, []);
      await page.close();
    }
    mailAvailable = false;
    const before = messages.length;
    assert.equal(submit({ ...quote, date: "", email: "" }).ok, true);
    assert.equal(messages.length, before);
    assert.equal(saved.length, before + 1);
    console.log(
      "Passed setup, direct alerts, anonymous website quotes, lost receipts, retries and mail quota handling",
    );
  } finally {
    await browser.close();
  }
})();
