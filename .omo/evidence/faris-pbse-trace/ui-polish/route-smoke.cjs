const {chromium}=require(process.env.LOCALAPPDATA+'/npm-cache/_npx/5c6d8c4f680fcd0a/node_modules/playwright')
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(process.cwd(),'.omo/evidence/faris-pbse-trace/ui-polish')
const phase=process.argv[2] || 'baseline'
const out=path.join(root,phase)
fs.mkdirSync(out,{recursive:true})
const routes=['/','/dashboard','/projects','/projects/detail','/projects/join','/contributions','/contributions/detail','/attest','/portfolio','/view','/settings']
async function run(){
const browser=await chromium.launch({executablePath:process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-win64/chrome-headless-shell.exe'})
const report={}
try{
 for(const [width,height] of [[1440,900],[390,844],[320,740]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 let errors=[]
 page.on('pageerror', e=>errors.push(e.message))
 for(const route of routes){
 errors=[]
 const response=await page.goto('http://localhost:5173'+route,{waitUntil:'load'})
 await page.waitForFunction(() => document.querySelector('#root')?.innerText.trim().length > 30)
 await page.evaluate(()=>document.fonts.ready)
 const name=(route.slice(1).replaceAll('/','-')||'landing')+'-'+width
 const details=await page.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,heading:[...document.querySelectorAll('h1,h2')].slice(0,3).map(x=>x.textContent),title:document.title}))
 await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'})
 await page.keyboard.press('Tab')
 const focus=await page.evaluate(()=>{const a=document.activeElement;return {tag:a.tagName,text:a.textContent.trim().slice(0,60),focusVisible:a.matches(':focus-visible'),outline:getComputedStyle(a).outlineStyle}})
 report[name]={status:response.status(),...details,focus,errors}
 if(route==='/' || route==='/settings')await page.screenshot({path:path.join(out,name+'-focus.png'),animations:'disabled'})
 }
 await page.close()
 }
} finally {
await browser.close()
fs.writeFileSync(path.join(out,'routes.json'),JSON.stringify(report,null,2))
}
}
run().catch(e=>{console.error(e);process.exitCode=1})


