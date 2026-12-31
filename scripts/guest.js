// Build-time checks only. The static demo uses the same scenes as the live site.
export const desktopFiles=new Set(['direct.js','exa-client.js'])
export const retiredFiles=new Set(['automations.js','account.js','seat-picker.js','signals.js','connect.js','web-agents.js','chat.js','tools.js'])
export function guestPage(page){
 if (!page.includes('src="demo.js?')||[...desktopFiles,...retiredFiles].some(file=>page.includes('src="'+file))) {
   throw Error('Guest preview must use the recorded demo entry point.')
 }
 return page.replace('<title>Night Shift</title>','<title>Night Shift · Guest preview</title>')
}
export const privacyInfo=`const link=document.createElement('a')
link.href='https://night-shift.atakoylan.chatgpt.site/privacy.html#controls'
link.textContent='Manage previous reports at the original office'
document.getElementById('scope').replaceChildren(link)
`
