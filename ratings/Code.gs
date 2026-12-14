// Install in a NEW, private Google Sheet via Extensions → Apps Script.
// Only setupRatings needs to be run manually. Keep this sheet dedicated
// to reviews. Never mix in quote enquiries or past private feedback.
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
