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
  `,f.appendChild(p),f.appendChild(m),d.appendChild(f),requestAnimationFrame(()=>{f.style.opacity=`1`,f.style.transform=`translateY(0) scale(1)`});let h=()=>{f.style.opacity=`0`,f.style.transform=`translateY(-20px) scale(0.9)`,setTimeout(()=>{f.parentNode&&(d.removeChild(f),d.children.length===0&&(document.body.removeChild(d),e=null))},300)};return f.addEventListener(`click`,h),u>0&&setTimeout(h,u),h},o=(e,t=2500)=>a(e,t,{kind:`success`}),s=(e,t=3e3)=>a(e,t,{kind:`error`}),c=(e,t=2500)=>a(e,t,{kind:`warning`}),l=(e,t=2e3)=>a(e,t,{kind:`info`}),u={"75px-Di.png":``,"75px-Dusk.png":``,"75px-Mi.png":``,"acrobat.png":`townsfolk`,"alchemist.png":`townsfolk`,"alsaahir.png":`townsfolk`,"amnesiac.png":`townsfolk`,"apocalypse.png":`townsfolk`,"artist.png":`townsfolk`,"atheist.png":`townsfolk`,"balloonist.png":`townsfolk`,"banshee.png":`townsfolk`,"banxian.png":`townsfolk`,"bianlianshi.png":`townsfolk`,"bingbi.png":`townsfolk`,"bounty_hunter.png":`townsfolk`,"cannibal.png":`townsfolk`,"chambermaid.png":`townsfolk`,"chef.png":`townsfolk`,"choirboy.png":`townsfolk`,"chongfei.png":`townsfolk`,"clockmaker.png":`townsfolk`,"courtier.png":`townsfolk`,"cult_leader.png":`townsfolk`,"dagengren.png":`townsfolk`,"daoke.png":`townsfolk`,"daoshi.png":`townsfolk`,"day_dreamer.png":`townsfolk`,"dianxiaoer.png":`townsfolk`,"dreamer.png":`townsfolk`,"empath.png":`townsfolk`,"engineer.png":`townsfolk`,"exorcist.png":`townsfolk`,"fangshi.png":`townsfolk`,"farmer.png":`townsfolk`,"fengshuishi.png":`townsfolk`,"fisherman.png":`townsfolk`,"flowergirl.png":`townsfolk`,"fool.png":`townsfolk`,"fortune_teller.png":`townsfolk`,"gambler.png":`townsfolk`,"geling.png":`townsfolk`,"general.png":`townsfolk`,"genius.png":`townsfolk`,"gossip.png":`townsfolk`,"grandmother.png":`townsfolk`,"heshang.png":`townsfolk`,"high_priestess.png":`townsfolk`,"huntsman.png":`townsfolk`,"innkeeper.png":`townsfolk`,"investigator.png":`townsfolk`,"jinyiwei.png":`townsfolk`,"juggler.png":`townsfolk`,"king.png":`townsfolk`,"knight.png":`townsfolk`,"langzhong.png":`townsfolk`,"librarian.png":`townsfolk`,"limao.png":`townsfolk`,"lycanthrope.png":`townsfolk`,"magician.png":`townsfolk`,"martyr.png":`townsfolk`,"mathematician.png":`townsfolk`,"mayor.png":`townsfolk`,"minstrel.png":`townsfolk`,"monk.png":`townsfolk`,"newspaper_boy.png":`townsfolk`,"nightwatchman.png":`townsfolk`,"noble.png":`townsfolk`,"nun.png":`townsfolk`,"oracle.png":`townsfolk`,"pacifist.png":`townsfolk`,"pagan.png":`townsfolk`,"philosopher.png":`townsfolk`,"pixie.png":`townsfolk`,"poppy_grower.png":`townsfolk`,"preacher.png":`townsfolk`,"princess.png":`townsfolk`,"professor.png":`townsfolk`,"pumpkin.png":`townsfolk`,"qianke.png":`townsfolk`,"qintianjian.png":`townsfolk`,"ranfangfangzhu.png":`townsfolk`,"ravenkeeper.png":`townsfolk`,"sage.png":`townsfolk`,"sailor.png":`townsfolk`,"savant.png":`townsfolk`,"seamstress.png":`townsfolk`,"shiguan.png":`townsfolk`,"shugenja.png":`townsfolk`,"slayer.png":`townsfolk`,"snake_charmer.png":`townsfolk`,"soldier.png":`townsfolk`,"steward.png":`townsfolk`,"tea_lady.png":`townsfolk`,"tixingguan.png":`townsfolk`,"town_crier.png":`townsfolk`,"undertaker.png":`townsfolk`,"village_idiot.png":`townsfolk`,"virgin.png":`townsfolk`,"wandering_singer.png":`townsfolk`,"washerwoman.png":`townsfolk`,"wudaozhe.png":`townsfolk`,"xionghaizi.png":`townsfolk`,"xizi.png":`townsfolk`,"xuncha.png":`townsfolk`,"yanshi.png":`townsfolk`,"yinluren.png":`townsfolk`,"yinyangshi.png":`townsfolk`,"yishi.png":`townsfolk`,"yongjiang.png":`townsfolk`,"zhen.png":`townsfolk`,"zhifu.png":`townsfolk`,"barber.png":`outsider`,"butler.png":`outsider`,"damsel.png":`outsider`,"disappointed.png":`outsider`,"drunk.png":`outsider`,"golem.png":`outsider`,"goon.png":`outsider`,"hatter.png":`outsider`,"heretic.png":`outsider`,"hermit.png":`outsider`,"jiubao.png":`outsider`,"klutz.png":`outsider`,"lost_dreamer.png":`outsider`,"lunatic.png":`outsider`,"moonchild.png":`outsider`,"mutant.png":`outsider`,"nichen.png":`outsider`,"ogre.png":`outsider`,"plague_doctor.png":`outsider`,"politician.png":`outsider`,"puzzlemaster.png":`outsider`,"recluse.png":`outsider`,"rulianshi.png":`outsider`,"saint.png":`outsider`,"shaxing.png":`outsider`,"shijie.png":`outsider`,"shusheng.png":`outsider`,"shutong.png":`outsider`,"snitch.png":`outsider`,"snowman.png":`outsider`,"sweetheart.png":`outsider`,"tinker.png":`outsider`,"zealot.png":`outsider`,"assassin.png":`minion`,"baron.png":`minion`,"boffin.png":`minion`,"boomdandy.png":`minion`,"cerenovus.png":`minion`,"devils_advocate.png":`minion`,"evil_twin.png":`minion`,"fearmonger.png":`minion`,"ganshiren.png":`minion`,"goblin.png":`minion`,"godfather.png":`minion`,"gold_dreamer.png":`minion`,"gudiao.png":`minion`,"harpy.png":`minion`,"huapi.png":`minion`,"humeiniang.png":`minion`,"jinweijun.png":`minion`,"jinweijun2.png":`minion`,"marionette.png":`minion`,"mastermind.png":`minion`,"mengpo.png":`minion`,"mezepheles.png":`minion`,"niangjiushi.png":`minion`,"organ_grinder.png":`minion`,"poisoner.png":`minion`,"psychopath.png":`minion`,"scarlet_woman.png":`minion`,"spy.png":`minion`,"summoner.png":`minion`,"vizier.png":`minion`,"wanou.png":`minion`,"widow.png":`minion`,"witch.png":`minion`,"wizard.webp":`minion`,"wraith.png":`minion`,"xaan.png":`minion`,"yangguren.png":`minion`,"baojun.png":`demon`,"dianyuzhang.png":`demon`,"fang_gu.png":`demon`,"guhuoniao.png":`demon`,"hundun.webp":`demon`,"imp.png":`demon`,"jianning.png":`demon`,"kaixinhou.png":`demon`,"kazali.png":`demon`,"kill_dreamer.png":`demon`,"legion.png":`demon`,"leviathan.png":`demon`,"lil_monsta.png":`demon`,"lleech.png":`demon`,"lord_of_typhon.png":`demon`,"no_dashii.png":`demon`,"ojo.png":`demon`,"po.png":`demon`,"pukka.png":`demon`,"qimo.png":`demon`,"qiongqi.png":`demon`,"riot.png":`demon`,"risen.png":`demon`,"shabaloth.png":`demon`,"taotie.png":`demon`,"taowu.png":`demon`,"the_risen.png":`demon`,"vigormortis.png":`demon`,"virilus.png":`demon`,"vortox.png":`demon`,"yaggababble.png":`demon`,"yanluo.png":`demon`,"yuan.png":`demon`,"zombuul.png":`demon`,"apprentice.png":`traveler`,"barista.png":`traveler`,"beggar.png":`traveler`,"bishop.png":`traveler`,"bone_collector.png":`traveler`,"bureaucrat.png":`traveler`,"butcher.png":`traveler`,"cacklejack.png":`traveler`,"deviant.png":`traveler`,"drugster.png":`traveler`,"gangster.png":`traveler`,"gnome.png":`traveler`,"gunslinger.png":`traveler`,"harlot.png":`traveler`,"jiaohuazi.png":`traveler`,"jiutoushe.png":`traveler`,"judge.png":`traveler`,"matron.png":`traveler`,"meishuguanzhang.png":`traveler`,"nailong.png":`traveler`,"scapegoat.png":`traveler`,"thief.png":`traveler`,"trade_dealer.png":`traveler`,"voudon.png":`traveler`,"angel.png":`fabled`,"bootlegger.png":`fabled`,"bootlegger2.png":`fabled`,"buddhist.png":`fabled`,"deusexfiasco.png":`fabled`,"deus_ex_fiasco2.png":`fabled`,"djinn.png":`fabled`,"doomsayer.png":`fabled`,"duchess.png":`fabled`,"fabled_charactor.png":`fabled`,"ferryman.png":`fabled`,"fibbin.png":`fabled`,"fiddler.png":`fabled`,"gardener.png":`fabled`,"hells_librarian.png":`fabled`,"onion.webp":`fabled`,"qilin.png":`fabled`,"revolutionary.png":`fabled`,"sentinel.png":`fabled`,"spirit_of_ivory.png":`fabled`,"stormcatcher.png":`fabled`,"toymaker.png":`fabled`,"zuiyingdeshangdi.png":`fabled`,"bigwig_loric.png":`Loric`,"bootlegger_loric.png":`Loric`,"gardener_loric.png":`Loric`,"stormcatcher_loric.png":`Loric`,"tor_loric.png":`Loric`,"hindu_loric.png":`Loric`,"zenomancer_loric.png":`Loric`,"pope_loric.webp":`Loric`,"godofug_loric.png":`Loric`,"knaves_loric.png":`Loric`,"ventriloquist_loric.png":`Loric`,"boss.png":`血染德扑`,"poker.png":`血染德扑`,"九头蛇.png":`血染德扑`,"叠码仔.png":`血染德扑`,"契魔.png":`血染德扑`,"瘾君子.png":`血染德扑`,"经销商.png":`血染德扑`};function d(e){let t=u[e];return t===void 0?(console.warn(`Unknown image file: ${e}`),`/imgs/icons/${e}`):t?`/imgs/icons/${t}/${e}`:`/imgs/icons/${e}`}export{o as a,l as i,d as n,a as o,s as r,c as s,u as t};