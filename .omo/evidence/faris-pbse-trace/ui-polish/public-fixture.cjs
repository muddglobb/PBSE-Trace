const {chromium}=require(process.env.LOCALAPPDATA+'/npm-cache/_npx/5c6d8c4f680fcd0a/node_modules/playwright')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const base='http://localhost:5173'
const pod=base+'/fixture'
const uri=pod+'/portfolio.ttl'
const work=pod+'/work.ttl'
const prefix='@prefix schema: <https://schema.org/> .\n'
const portfolio=prefix+`<#it> a schema:Collection; schema:name "Portofolio QA"; schema:description "Contoh dengan data sintetis."; schema:hasPart <${work}#it>.`
const contribution=prefix+`<#it> a schema:CreativeWork; schema:name "Catatan QA"; schema:description "Uji tampilan dan navigasi keyboard.".`
const out=path.join(process.cwd(),'.omo/evidence/faris-pbse-trace/ui-polish',process.argv[2] || 'baseline')
async function run(){
 const browser=await chromium.launch({executablePath:process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-win64/chrome-headless-shell.exe'})
 const report={}
 try{
 for(const [width,height] of [[1440,900],[390,844],[320,740]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write']})
 const requests=[]
 const errors=[]
 page.on('pageerror', e=>errors.push(e.message))
 await page.route(pod+'/**',async route=>{
 const url=route.request().url()
 requests.push({url,method:route.request().method()})
 const body=url===uri?portfolio:url===work?contribution:null
 await route.fulfill({status:body?200:404,contentType:'text/turtle',body:body||''})
 })
 await page.goto(base+'/view?uri='+encodeURIComponent(uri))
 await page.getByRole('heading',{name:'Portofolio QA'}).waitFor()
 await page.getByText('Catatan QA',{exact:true}).waitFor()
 await page.screenshot({path:path.join(out,'public-fixture-'+width+'.png'),animations:'disabled'})
 const open=page.getByRole('button',{name:'Schema.org JSON-LD'})
 await open.focus()
 await page.keyboard.press('Enter')
 const dialog=page.getByRole('dialog',{name:'Schema.org JSON-LD'})
 await dialog.waitFor()
 assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Tutup')
 const cycles=[]
 for(let i=0;i<8;i++){
 await page.keyboard.press('Tab')
 cycles.push(await page.evaluate(()=>({insideDialog:!!document.activeElement.closest('dialog'),tag:document.activeElement.tagName,text:document.activeElement.getAttribute('aria-label')||document.activeElement.textContent.trim().slice(0,40)})))
 }
 await page.screenshot({path:path.join(out,'public-dialog-'+width+'.png'),animations:'disabled'})
 const bounds=await dialog.boundingBox()
 assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height)
 await page.getByRole('button',{name:'Salin JSON-LD'}).click()
 await page.getByText('JSON-LD disalin.',{exact:true}).waitFor()
 const clipboard=await page.evaluate(()=>navigator.clipboard.readText())
 assert.equal(JSON.parse(clipboard)['@context'],'https://schema.org')
 await page.keyboard.press('Escape')
 await dialog.waitFor({state:'hidden'})
 await open.evaluate(el=>{if(document.activeElement!==el)throw new Error('Focus was not restored')})
 await page.emulateMedia({media:'print'})
 await page.screenshot({path:path.join(out,'public-print-'+width+'.png'),animations:'disabled'})
 report[width]={requests,errors,bounds,cycles,copy:true,escape:true,restoredFocus:true}
 await page.close()
 }
 }finally{
 await browser.close()
 fs.mkdirSync(out,{recursive:true})
 fs.writeFileSync(path.join(out,'public-fixture.json'),JSON.stringify(report,null,2))
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})

