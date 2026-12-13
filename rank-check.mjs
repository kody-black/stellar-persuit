import {chromium} from "playwright-core";
import {endpoint} from "./ranking/client.js";
import assert from "node:assert/strict";
import {jumping} from "./ridge-input.mjs";
const browser=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const rows=Array.from({length:100},(_,i)=>({name:["晚风","青岚","山月"][i]||"骑手"+i,score:31000-100*i,cs:10800+i}));
 let calls=0;
 await page.route(endpoint,async route=>{
 const data=route.request().postDataJSON();calls++;
 await route.fulfill({json:{rows}});
 });
 await page.goto("http://127.0.0.1:5173/");
 await page.waitForSelector("#trophy");
 assert.equal(calls,0);
 await page.tap("#trophy");await page.waitForSelector(".rank-line");
 assert.equal(await page.locator(".rank-line").count(),100);
 await page.screenshot({path:"/tmp/board18.jpg"});
 await page.keyboard.press("w");
 assert.equal(await page.getAttribute("body","data-mode"),"home");
 await page.keyboard.press("Escape");
 assert.ok(await page.isHidden("#board"));
 assert.deepEqual(errors,[]);
 console.log("board passed");
}finally{await browser.close()}
