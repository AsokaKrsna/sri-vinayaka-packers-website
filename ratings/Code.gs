// Run setupWebsite once from a private Google Sheet using your regular
// Gmail account. The form holds private quotes. Only approved ratings
// from the separate Website ratings tab are ever returned by doGet.
const SERVICES = [
  "Home",
  "Office",
  "Intercity",
  "Bike or a few items",
  "Other",
];
/** @type {Array<[string, string, number, boolean?]>} */
const QUESTIONS = [
  ["departure", "Pickup location", 100],
  ["delivery", "Delivery location", 100],
  ["move_type", "Service needed", 30],
  ["date", "Preferred date (YYYY-MM-DD)", 10, true],
  ["message", "What should we collect?", 2500],
  ["name", "Name", 90],
  ["phone", "Phone", 24],
  ["email", "Email", 254, true],
];

function setupWebsite() {
  setupRatings();
  const settings = PropertiesService.getScriptProperties();
  const owner = Session.getEffectiveUser().getEmail();
  if (!owner) throw new Error("Run setupWebsite from your Gmail account.");
  const existing = settings.getProperty("QUOTE_FORM");
  const form = existing
    ? FormApp.openById(existing)
    : FormApp.create("Sri Vinayaka quote requests");
  if (!existing) {
    form
      .setCollectEmail(false)
      .setLimitOneResponsePerUser(false)
      .setPublishingSummary(false)
      .setAllowResponseEdits(false)
      .setConfirmationMessage(
        "Thank you. We’ll call you to confirm the details and give you an estimate.",
      );
    const ids = {};
    for (const [key, title, , optional] of QUESTIONS) {
      const item =
        key === "move_type"
          ? form.addListItem().setChoiceValues(SERVICES)
          : key === "message"
            ? form.addParagraphTextItem()
            : form.addTextItem();
      item.setTitle(title).setRequired(!optional);
      ids[key] = item.getId();
    }
    if (form.supportsAdvancedResponderPermissions() && !form.isPublished())
      form.setPublished(true);
    settings.setProperties({
      QUOTE_FORM: form.getId(),
      QUESTION_IDS: JSON.stringify(ids),
    });
  }
  settings.setProperty("ALERT_TO", owner);
  // Direct entries into Google Forms trigger this handler. Calling
  // FormResponse.submit() from Apps Script doesn't fire that trigger.
  if (
    !ScriptApp.getProjectTriggers().some(
      (t) =>
        t.getHandlerFunction() === "onQuoteResponse" &&
        t.getTriggerSourceId() === form.getId(),
    )
  )
    ScriptApp.newTrigger("onQuoteResponse")
      .forForm(form)
      .onFormSubmit()
      .create();
  console.log(
    "Open your private quote responses at " + form.getEditUrl() + "#responses",
  );
}

function onQuoteResponse(event) {
  if (
    event.source.getId() ===
    PropertiesService.getScriptProperties().getProperty("QUOTE_FORM")
  )
    notifyOwner_(event.source);
}

function notifyOwner_(form) {
  // Never use a visitor-supplied email address, subject or link.
  MailApp.sendEmail(
    PropertiesService.getScriptProperties().getProperty("ALERT_TO"),
    "New quote request for Sri Vinayaka",
    "A customer has requested an estimate. Open the private responses to see the details and call them back.\n\n" +
      form.getEditUrl() +
      "#responses",
  );
}

function quoteFields_(data) {
  const fields = {};
  for (const [key, , limit, optional] of QUESTIONS) {
    const value = (data[key] || "").trim();
    if ((!optional && !value) || value.length > limit) return null;
    fields[key] = value;
  }
  if (
    !SERVICES.includes(fields.move_type) ||
    !/^[+0-9(). -]+$/.test(fields.phone) ||
    !/^\d{7,15}$/.test(fields.phone.replace(/\D/g, "")) ||
    (fields.email && !/^[^\s@]+@[^\s@]+$/.test(fields.email))
  )
    return null;
  if (fields.date) {
    const date = new Date(fields.date);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(fields.date) ||
      !isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== fields.date
    )
      return null;
  }
  return fields;
}

function saveQuote_(data) {
  const fields = quoteFields_(data);
  if (!fields || data.website || !/^[a-f0-9]{32}$/.test(data.id))
    return json_({ ok: false });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return json_({ ok: false });
  let form;
  const receipt = { ok: true, type: "quote", id: data.id };
  try {
    const settings = PropertiesService.getScriptProperties();
    // Use an opaque ID so a retry after a lost reply doesn't duplicate a
    // lead or alert. Keep only recent IDs, never contact details, here.
    const recent = JSON.parse(settings.getProperty("RECENT_QUOTES") || "[]");
    if (recent.includes(data.id)) return json_(receipt);
    form = FormApp.openById(settings.getProperty("QUOTE_FORM"));
    if (!form.isAcceptingResponses()) return json_({ ok: false });
    const ids = JSON.parse(settings.getProperty("QUESTION_IDS"));
    const response = form.createResponse();
    for (const [key, value] of Object.entries(fields)) {
      if (!value) continue;
      const item = form.getItemById(ids[key]);
      const question =
        key === "move_type"
          ? item.asListItem()
          : key === "message"
            ? item.asParagraphTextItem()
            : item.asTextItem();
      response.withItemResponse(question.createResponse(value));
    }
    if (!response.submit().getId()) return json_({ ok: false });
    try {
      settings.setProperty(
        "RECENT_QUOTES",
        JSON.stringify([data.id, ...recent.slice(0, 199)]),
      );
    } catch {
      console.error("Quote saved, but the retry ID could not be recorded.");
    }
  } catch {
    return json_({ ok: false });
  } finally {
    lock.releaseLock();
  }
  // A mail quota or delivery failure cannot undo the saved response.
  try {
    notifyOwner_(form);
  } catch {
    console.error(
      "Quote saved. Email alert failed. Check the owner account and remaining mail quota.",
    );
  }
  return json_(receipt);
}

const TAB = "Website ratings";
const HEADERS = [
  "Status",
  "Stars",
  "Comment",
  "Received",
  "Submission ID",
  "Consent",
];
const CONSENT = "public-v1";
const FEED = "approved-v1";

function setupRatings() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(TAB) || book.insertSheet(TAB);
  if (sheet.getLastRow() && !hasHeaders_(sheet)) {
    throw new Error("Start with a new spreadsheet to protect existing data.");
  }
  sheet
    .getRange(1, 1, 1, HEADERS.length)
    .setValues([HEADERS])
    .setBackground("#142552")
    .setFontColor("#fff9ea")
    .setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1, 125);
  sheet.setColumnWidth(2, 70);
  sheet.setColumnWidth(3, 415);
  sheet.setColumnWidth(4, 185);
  sheet.getRange("C2:C").setNumberFormat("@").setWrap(true);
  sheet.getRange("D2:D").setNumberFormat("yyyy-mm-dd hh:mm");
  sheet
    .getRange("A2:A")
    .setDataValidation(
      SpreadsheetApp.newDataValidation()
        .requireValueInList(["Pending", "Approved", "Rejected"], true)
        .setAllowInvalid(false)
        .build(),
    );
  sheet.hideColumns(5, 2);
  book.setActiveSheet(sheet);
  PropertiesService.getScriptProperties().setProperty("BOOK", book.getId());
  CacheService.getScriptCache().remove(FEED);
}

function hasHeaders_(sheet) {
  const labels = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  return HEADERS.every((label, index) => labels[index] === label);
}

function ratingsSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty("BOOK");
  const sheet = SpreadsheetApp.openById(id).getSheetByName(TAB);
  if (!sheet || !hasHeaders_(sheet)) throw new Error("Check ratings sheet");
  return sheet;
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

// Calculate from every approved vote. The feed includes only recent
// comments, with no row identifiers, timestamps or unpublished text.
function publicRatings_(rows) {
  let count = 0,
    sum = 0;
  const reviews = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const [status, rating, comment, , , consent] = rows[i];
    if (
      status !== "Approved" ||
      consent !== CONSENT ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    )
      continue;
    count++;
    sum += rating;
    if (typeof comment === "string" && comment.trim() && reviews.length < 12)
      reviews.push({ rating, comment: comment.trim().slice(0, 180) });
  }
  return { count, sum, reviews };
}

function doGet() {
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get(FEED);
    if (hit) return json_(JSON.parse(hit));
    const sheet = ratingsSheet_();
    const n = sheet.getLastRow() - 1;
    const rows = n ? sheet.getRange(2, 1, n, HEADERS.length).getValues() : [];
    const result = publicRatings_(rows);
    cache.put(FEED, JSON.stringify(result), 120);
    return json_(result);
  } catch {
    return json_({ error: "Unavailable" });
  }
}

function onEdit(event) {
  if (event.range.getSheet().getName() === TAB)
    CacheService.getScriptCache().remove(FEED);
}

function doPost(event) {
  const data = event && event.parameter;
  if (data && data.type === "quote") return saveQuote_(data);
  // A native form post without JavaScript has no generated receipt ID.
  if (data && !data.type && !data.id && data.departure && data.delivery) {
    const id = Utilities.getUuid().replace(/-/g, "");
    const saved = JSON.parse(saveQuote_({ ...data, id }).getContent()).ok;
    return HtmlService.createHtmlOutput(
      saved
        ? "<h1>Quote request sent</h1><p>Thank you. Sri Vinayaka will call to confirm the details.</p>"
        : "<h1>We couldn’t confirm your request</h1><p>Go back to try again or call +91 99664 16323.</p>",
    ).addMetaTag("viewport", "width=device-width, initial-scale=1");
  }
  if (
    !data ||
    data.consent !== CONSENT ||
    data.website ||
    !/^[1-5]$/.test(data.rating) ||
    !/^[a-f0-9]{32}$/.test(data.id) ||
    (data.comment || "").length > 180
  )
    return json_({ ok: false });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return json_({ ok: false });
  try {
    const sheet = ratingsSheet_();
    const n = sheet.getLastRow() - 1;
    // A retry after a lost network response must not create another vote.
    const duplicate =
      n &&
      sheet
        .getRange(2, 5, n, 1)
        .createTextFinder(data.id)
        .matchEntireCell(true)
        .findNext();
    if (!duplicate) {
      const comment = (data.comment || "").trim();
      // Force untrusted comments to be literal text, including formulas.
      const literal = comment ? "'" + comment : "";
      sheet.appendRow([
        "Pending",
        Number(data.rating),
        literal,
        new Date(),
        data.id,
        CONSENT,
      ]);
      SpreadsheetApp.flush();
    }
    return json_({ ok: true, id: data.id });
  } catch {
    return json_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}
