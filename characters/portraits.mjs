import fs from 'node:fs'
import os from 'node:os'
import {createServer} from 'vite'
const {chromium}=await import(os.homedir()+'/Documents/Higgsfield/roblox-shorts/node_modules/playwright-core/index.mjs')
const server=await createServer({configFile:false,optimizeDeps:{entries:['characters/portrait-test.html']},server:{host:'127.0.0.1',port:5289}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log(e.message))
 await page.goto(server.resolvedUrls.local[0]+'characters/portrait-test.html')
 for(const id of ['laura','semi-professional-fit'].filter(id=>!process.argv[2]||id===process.argv[2])){
  const {data,preview,meshes}=await page.evaluate(id=>window.run(id),id)
  const dir='characters/'+id+'/'
  const manifest=JSON.parse(fs.readFileSync(dir+'sculpted/manifest.json'))
  manifest.meshes=meshes
  fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2))
  for(const [file,url] of [[id+'.glb',data],['faces.png',preview]])fs.writeFileSync(dir+file,Buffer.from(url.split(',')[1],'base64'))
  console.log(id,meshes.length)
 }
}finally{await browser.close();await server.close()}
