var e=null,t=0,n=()=>(e||(e=document.createElement(`div`),e.className=`mui-alert-wrapper`,e.style.cssText=`
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 9999;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      gap: 8px;
    `,document.body.appendChild(e)),e),r=e=>{let t=document.createElement(`span`);t.style.cssText=`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    margin-right: 6px;
    margin-top: 2px;
    flex-shrink: 0;
  `;let n={success:{html:`<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8 0C3.6 0 0 3.6 0 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm3.5 6.1L7.1 10.4c-.2.2-.4.3-.7.3s-.5-.1-.7-.3L3.5 8.2c-.4-.4-.4-1 0-1.4s1-.4 1.4 0L6.4 8.3l3.7-3.7c.4-.4 1-.4 1.4 0s.4 1 0 1.5z"/>
      </svg>`,color:`#52c41a`},error:{html:`<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8 0C3.6 0 0 3.6 0 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm3.5 10.1c.4.4.4 1 0 1.4-.2.2-.4.3-.7.3s-.5-.1-.7-.3L8 9.4l-2.1 2.1c-.2.2-.4.3-.7.3s-.5-.1-.7-.3c-.4-.4-.4-1 0-1.4L6.6 8 4.5 5.9c-.4-.4-.4-1 0-1.4s1-.4 1.4 0L8 6.6l2.1-2.1c.4-.4 1-.4 1.4 0s.4 1 0 1.4L9.4 8l2.1 2.1z"/>
      </svg>`,color:`#ff4d4f`},warning:{html:`<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8.7.1c-.4-.2-.9-.2-1.3 0-.2.1-.4.2-.5.4L.2 13.2c-.2.4-.2.8 0 1.2.1.2.3.3.5.4.2.1.4.1.6.1h13.4c.2 0 .4 0 .6-.1.2-.1.4-.2.5-.4.2-.4.2-.8 0-1.2L8.2.5c-.1-.2-.3-.3-.5-.4zM9 12H7v-2h2v2zm0-3H7V5h2v4z"/>
      </svg>`,color:`#faad14`},info:{html:`<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8 0C3.6 0 0 3.6 0 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm1 12H7V7h2v5zm0-6H7V4h2v2z"/>
      </svg>`,color:`#1890ff`}},r=n[e]||n.success;return t.innerHTML=r.html,t.style.color=r.color,t},i=e=>{let t={success:`#52c41a40`,error:`#ff4d4f40`,warning:`#faad1440`,info:`#1890ff40`};return t[e]||t.success},a=(a,o=2500,s)=>{let c=s?.kind??`success`,l=s?.zIndex??9999,u=o,d=n();d.style.zIndex=String(l);let f=document.createElement(`div`);f.className=`mui-alert-item`,f.setAttribute(`data-alert-id`,String(++t)),f.style.cssText=`
    max-width: 500px;
    width: fit-content;
    border: 1px solid ${i(c)};
    border-radius: 6px;
    box-shadow: 0 3px 6px -4px rgba(0,0,0,.12), 0 6px 16px 0 rgba(0,0,0,.08), 0 9px 28px 8px rgba(0,0,0,.05);
    font-size: 14px;
    font-weight: 400;
    padding: 10px 16px;
    display: inline-flex;
    align-items: flex-start;
    gap: 8px;
    cursor: pointer;
    pointer-events: auto;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    line-height: 1.5715;
    background-color: #ffffff;
    color: #000000d9;
    opacity: 0;
    transform: translateY(-30px) scale(0.9);
    transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    box-sizing: border-box;
  `;let p=r(c),m=document.createElement(`span`);m.textContent=a,m.style.cssText=`
    flex: 1;
    min-width: 0;
    text-align: left;
    word-wrap: break-word;
    word-break: break-word;
    white-space: normal;
  `,f.appendChild(p),f.appendChild(m),d.appendChild(f),requestAnimationFrame(()=>{f.style.opacity=`1`,f.style.transform=`translateY(0) scale(1)`});let h=()=>{f.style.opacity=`0`,f.style.transform=`translateY(-20px) scale(0.9)`,setTimeout(()=>{f.parentNode&&(d.removeChild(f),d.children.length===0&&(document.body.removeChild(d),e=null))},300)};return f.addEventListener(`click`,h),u>0&&setTimeout(h,u),h},o=(e,t=2500)=>a(e,t,{kind:`success`}),s=(e,t=3e3)=>a(e,t,{kind:`error`}),c=(e,t=2500)=>a(e,t,{kind:`warning`}),l=(e,t=2e3)=>a(e,t,{kind:`info`});export{c as a,a as i,l as n,o as r,s as t};