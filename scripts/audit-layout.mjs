import { chromium } from "playwright-core"; import os from "node:os"; import path from "node:path"; import fs from "node:fs";
const exe=path.join(os.homedir(),".cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell");
const browser=await chromium.launch({executablePath:exe,args:["--no-sandbox"]});
const pages=["/","/dashboard","/pipeline","/calendar","/money","/pricing","/audience","/media-kit","/negotiate","/utm","/settings","/placements/new","/placements/demo-northwind","/placements/demo-fernway/invoice","/placements/demo-northwind/report","/proof/northwind-quiet-tools-demo"];
let bad=0;
for(const [label,w,h] of [["desktop",1280,900],["mobile",390,844]]){
 const ctx=await browser.newContext({viewport:{width:w,height:h}}); const page=await ctx.newPage(); const errs=[];
 page.on("pageerror",e=>errs.push(String(e))); page.on("console",m=>{if(m.type()==="error")errs.push(m.text())});
 for(const url of pages){
  await page.goto("http://localhost:3210"+url,{waitUntil:"networkidle"});
  const r=await page.evaluate(()=>{
   const iw=window.innerWidth;
   const els=[...document.querySelectorAll("main .card,main .pipe-card,main .cal-week,main .ledger,main .invoice-sheet,main .panel-dark,main .logo-wall,header .topbar-inner")];
   const outside=els.map(el=>{const b=el.getBoundingClientRect();return {cls:el.className,left:Math.round(b.left),right:Math.round(b.right)}}).filter(x=>x.left<-1||x.right>iw+1);
   return {scroll:document.documentElement.scrollWidth,iw,outside,title:document.title,robots:document.querySelector('meta[name="robots"]')?.content||""};
  });
  const ok=r.scroll<=r.iw+1&&r.outside.length===0; if(!ok)bad++;
  console.log(`${ok?"OK ":"BAD"} ${label} ${url} scroll=${r.scroll}/${r.iw} outside=${JSON.stringify(r.outside)} robots=${r.robots.slice(0,28)}`);
 }
 console.log(label,"console/page errors",errs.length,errs.slice(0,2)); if(errs.length)bad++;
 await ctx.close();
}
// Logo sheet: sizes + light/dark/mono/print
const ctx=await browser.newContext({viewport:{width:1100,height:900}}); const page=await ctx.newPage();
const html=`<body style="margin:0;font-family:Georgia,serif;background:#ffffff;color:#171a14;padding:36px">
<h1 style="margin:0 0 6px">PartnerProof logo</h1><p style="font-family:monospace">Issue page + highlighted sponsor slot + proof-stamp check</p>
<div style="display:flex;gap:28px;align-items:end;margin:28px 0">${[16,24,32,48,72,112].map(s=>`<figure style="margin:0;text-align:center"><img src="http://localhost:3210/logo/partnerproof-mark.svg" width="${s}" height="${s}" alt="PartnerProof mark ${s}px"><figcaption style="font-family:monospace;font-size:12px">${s}px</figcaption></figure>`).join("")}</div>
<img src="http://localhost:3210/logo/partnerproof-lockup-light.svg" width="520" alt="PartnerProof light lockup" style="display:block;margin:18px 0">
<img src="http://localhost:3210/logo/partnerproof-lockup-dark.svg" width="520" alt="PartnerProof dark lockup" style="display:block;margin:18px 0">
<div style="background:#fff;padding:14px;display:inline-block"><img src="http://localhost:3210/logo/partnerproof-lockup-mono.svg" width="520" alt="PartnerProof mono print lockup"></div>
<p style="font-family:monospace">favicon <img src="http://localhost:3210/logo/favicon.svg" width="32" height="32" alt="PartnerProof favicon"> · OG 1200x630 asset in repo</p></body>`;
await page.setContent(html,{waitUntil:"networkidle"});
await page.screenshot({path:"docs/screenshots/logo-sheet.png",fullPage:true});
await browser.close(); console.log("audit bad count",bad); process.exit(bad?1:0);
