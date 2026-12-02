const {chromium}=require(process.env.LOCALAPPDATA+'/npm-cache/_npx/5c6d8c4f680fcd0a/node_modules/playwright')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const base='http://localhost:5173'
const pod=base+'/fixture'
const uri=pod+'/portfolio.ttl'
const portfolio='@prefix schema: <https://schema.org/> . <#it> a schema:Collection; schema:name "Portofolio QA"; schema:description "Data sintetis." .'
const out=path.join(process.cwd(),'.omo/evidence/faris-pbse-trace/ui-polish/final')
async function run(){
 const browser=await chromium.launch({executablePath:process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-win64/chrome-headless-shell.exe'})
 const report={}
 try{
 for(const [width,height] of [[1440,900],[390,844],[320,740]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 await page.addInitScript(()=>{
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('Synthetic clipboard denial')}}})
 window.print=()=>{window.__qaPrintCalls=(window.__qaPrintCalls||0)+1}
 })
 await page.route(pod+'/**',route=>route.fulfill({status:200,contentType:'text/turtle',body:portfolio}))
 await page.goto(base)
 const cta=page.getByRole('link',{name:'Mulai Catat Kontribusi'})
 await cta.focus()
 await page.keyboard.press('Enter')
 await page.waitForURL(base+'/dashboard')
 await page.reload()
 await page.getByRole('heading',{name:'Selamat datang di TRACE'}).waitFor()
 await page.keyboard.press('Tab')
 assert.equal(await page.evaluate(()=>document.activeElement.textContent.trim()),'Langsung ke konten')
 await page.keyboard.press('Enter')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'trace-main')
 if(width<768){
 const mobile=page.getByRole('navigation',{name:'Navigasi bawah'})
 await mobile.getByRole('link',{name:'Konfirmasi'}).click()
 await page.waitForURL(base+'/attest')
 await mobile.locator('a[href="/attest"][aria-current="page"]').waitFor({timeout:3500})
 await page.getByRole('banner').getByRole('link',{name:'Hubungkan Pod'}).click()
 await page.waitForURL(base+'/settings')
 }
 await page.goto(base+'/view?uri='+encodeURIComponent(uri))
 await page.getByRole('heading',{name:'Portofolio QA'}).waitFor()
 await page.getByRole('button',{name:'Cetak / Simpan PDF'}).click()
 assert.equal(await page.evaluate(()=>window.__qaPrintCalls),1)
 await page.getByRole('button',{name:'Schema.org JSON-LD'}).click()
 await page.getByRole('button',{name:'Salin JSON-LD'}).click()
 await page.getByRole('status').getByText('Clipboard tidak tersedia. Pilih dan salin teks JSON-LD secara manual.',{exact:true}).waitFor()
 await page.screenshot({path:path.join(out,'public-dialog-copy-failure-'+width+'.png'),animations:'disabled'})
 await page.keyboard.press('Escape')
 await page.emulateMedia({media:'print'})
 assert.equal(await page.getByRole('banner').isVisible(),false)
 assert.equal(await page.getByRole('heading',{name:'Portofolio QA'}).isVisible(),true)
 report[width]={landingCTA:true,skipLinkFocus:true,mobileAttestAndPodNavigation:width<768?true:null,clipboardFailure:true,printInvoked:true,printControlHidden:true,presentationVisible:true}
 await page.close()
 }
 }finally{
 await browser.close()
 fs.writeFileSync(path.join(out,'interactions.json'),JSON.stringify(report,null,2))
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})


