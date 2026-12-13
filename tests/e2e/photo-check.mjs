import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function checkDownload(page, name, selector) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.click(selector),
  ]);
  assert.match(file.suggestedFilename(), /^Geminids-\d+\.png$/);
  const path = "/tmp/" + name + ".png";
  await file.saveAs(path);
  const data = await readFile(path);
  assert.equal(data.toString("ascii", 1, 4), "PNG");
  assert.equal(data.readUInt32BE(16), 1920);
  assert.equal(data.readUInt32BE(20), 1080);
  assert.ok(data.length > 100000);
}

export async function saveFinish(page, name, selector = "#clean") {
  await page.click("#share");
  await page.click("#pictures");
  await checkDownload(page, name, selector);
  await page.click("#dismiss");
}
