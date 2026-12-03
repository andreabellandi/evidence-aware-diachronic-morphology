import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,copyFile,access} from "node:fs/promises";
import {chromium} from "playwright";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const vendor=new URL("./vendor/oxigraph/",import.meta.url);
await mkdir(vendor,{recursive:true});
for(const f of ["web.js","web_bg.wasm"]){
  const source=new URL("../node_modules/oxigraph/"+f,import.meta.url);
  await access(source);
  await copyFile(source,new URL(f,vendor));
}
const port=18765,base="http://127.0.0.1:"+port+"/";
const server=spawn("python3",["-m","http.server",String(port),"--bind","127.0.0.1","--directory","docs"],{cwd:root,stdio:"ignore"});
let browser;
try{
  let listening=false;
  for(let i=0;i<50;i++){try{const r=await fetch(base);if(r.ok){listening=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}
  assert(listening,"Local server not available");
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage();
  const errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  await page.goto(base,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector("#runtime")?.textContent.startsWith("Ready"),{},{timeout:120000});
  console.log("Engine:",await page.locator("#runtime").innerText());
  assert.match(await page.locator("#runtime").innerText(),/40,466 RDF triples/);
  await page.locator('nav a[href="#explore"]').click();
  await page.locator("#search").fill("navigazione");
  await page.locator("#candidates button").filter({hasText:"navigazione"}).first().click();
  await page.waitForFunction(()=>document.querySelector("#candidate-detail")?.textContent.includes("Concordance alignments (3)"));
  assert.match(await page.locator("#candidate-detail").innerText(),/Source-reported genealogy \(2\)/);
  assert.match(await page.locator("#candidate-detail").innerText(),/Physical surface matches \(3\)/);
  await page.locator('nav a[href="#sparql"]').click();
  await page.locator("#task").selectOption("Q23");
  await page.locator("#run").click();
  await page.waitForFunction(()=>document.querySelector("#query-status")?.textContent.startsWith("MATCH"),{},{timeout:35000});
  assert.match(await page.locator("#query-results").innerText(),/54649/);
  assert.match(await page.locator("#query-results").innerText(),/59532/);
  await page.locator("#replay").click();
  await page.waitForFunction(()=>document.querySelector("#replay-status")?.textContent.includes("26/26 qualified matches"),{},{timeout:130000});
  assert.match(await page.locator("#replay-status").innerText(),/8 reduced matches.*18 unsupported/);
  console.log(await page.locator("#replay-status").innerText());
  await page.locator('nav a[href="#integrity"]').click();
  for(const [mutation,phrase] of [["baseline","No violation"],["remove","Violation detected"],["weak","Violation detected"],["baseline","No violation"]]){
    await page.locator("#mutation").selectOption(mutation);
    await page.locator("#validate").click();
    await page.waitForFunction(p=>document.querySelector("#lab-status")?.textContent.startsWith(p),phrase,{timeout:35000});
    console.log("Lab",mutation,await page.locator("#lab-status").innerText());
  }
  assert.deepEqual(errors,[]);
  console.log("PASS: real Chromium + Oxigraph WASM, explorer, Q23, 26-task replay and integrity lab");
} finally{await browser?.close();server.kill();}
