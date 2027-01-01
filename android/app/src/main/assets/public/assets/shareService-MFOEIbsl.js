const r="https://play.google.com/store/apps/details?id=com.habibisanctuary.app",l=r,n="Download";function a(){return`<a href="${r}">${n}</a>`}function s(o){return o.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}async function h(o,t=!0){const e=t?`${o.trim()}

${n}: ${r}`:o.trim();try{if(typeof navigator<"u"&&navigator.clipboard&&"write"in navigator.clipboard&&typeof ClipboardItem<"u"&&t){const i=`${s(o.trim()).replace(/\n/g,"<br>")}<br><br>${a()}`,c=new ClipboardItem({"text/plain":new Blob([e],{type:"text/plain"}),"text/html":new Blob([i],{type:"text/html"})});return await navigator.clipboard.write([c]),!0}}catch{}try{return await navigator.clipboard.writeText(e),!0}catch{return!1}}class u{constructor(){this.activePayload=null,this.listeners=new Set}subscribe(t){return this.listeners.add(t),t(this.activePayload),()=>{this.listeners.delete(t)}}notify(){this.listeners.forEach(t=>t(this.activePayload))}open(t){const e={...t,url:r};this.activePayload=e,this.notify()}close(){this.activePayload=null,this.notify()}getPayload(){return this.activePayload}getWhatsAppUrl(t){const e=[`*${t.title}*`,t.arabic?`
"${t.arabic}"
`:"",t.text,t.source?`
— _${t.source}_`:t.author?`
— _${t.author}_`:"",`

*${n}:* ${r}`].filter(Boolean).join(`
`);return`https://api.whatsapp.com/send?text=${encodeURIComponent(e.trim())}`}getTelegramUrl(t){const e=[t.title,t.arabic?`
${t.arabic}
`:"",t.text,t.source?`— ${t.source}`:t.author?`— ${t.author}`:"",`
${n}`].filter(Boolean).join(`
`);return`https://t.me/share/url?url=${encodeURIComponent(r)}&text=${encodeURIComponent(e)}`}getTwitterUrl(t){const e=[t.arabic?`${t.arabic}
`:"",t.text.length>160?`${t.text.slice(0,155)}...`:t.text,t.source?`— ${t.source}`:"",`
${n}`].filter(Boolean).join(" ");return`https://twitter.com/intent/tweet?text=${encodeURIComponent(e)}&url=${encodeURIComponent(r)}`}getFacebookUrl(t){return`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(r)}&quote=${encodeURIComponent(`${t.text}

${n}`)}`}getLinkedInUrl(t){return`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(r)}`}getEmailUrl(t){const e=encodeURIComponent(`Habibi Sanctuary: ${t.title}`),i=encodeURIComponent(`${t.title}

${t.arabic?t.arabic+`

`:""}${t.text}

${t.source||t.author||""}

${n}: ${r}`);return`mailto:?subject=${e}&body=${i}`}async triggerNativeShare(t){if(typeof navigator<"u"&&navigator.share)try{return await navigator.share({title:t.title,text:[t.arabic?`${t.arabic}
`:"",t.text,t.source?`
— ${t.source}`:"",`

${n}`].filter(Boolean).join(" "),url:r}),!0}catch(e){return e.name!=="AbortError"&&console.warn("Native share error:",e),!1}return!1}}const $=new u;export{l as C,n as D,r as P,h as c,$ as s};
