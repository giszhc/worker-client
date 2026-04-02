var E=Object.defineProperty;var k=(a,o,r)=>o in a?E(a,o,{enumerable:!0,configurable:!0,writable:!0,value:r}):a[o]=r;var g=(a,o,r)=>k(a,typeof o!="symbol"?o+"":o,r);(function(){const o=document.createElement("link").relList;if(o&&o.supports&&o.supports("modulepreload"))return;for(const e of document.querySelectorAll('link[rel="modulepreload"]'))n(e);new MutationObserver(e=>{for(const t of e)if(t.type==="childList")for(const s of t.addedNodes)s.tagName==="LINK"&&s.rel==="modulepreload"&&n(s)}).observe(document,{childList:!0,subtree:!0});function r(e){const t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),e.crossOrigin==="use-credentials"?t.credentials="include":e.crossOrigin==="anonymous"?t.credentials="omit":t.credentials="same-origin",t}function n(e){if(e.ep)return;e.ep=!0;const t=r(e);fetch(e.href,t)}})();class W{constructor(o,r){g(this,"worker");g(this,"namespace");g(this,"pending",new Map);g(this,"id",0);g(this,"timeout");this.namespace=(r==null?void 0:r.namespace)||`wc_${Math.random().toString(36).slice(2)}`,this.timeout=(r==null?void 0:r.timeout)??5e3;const n=`
      const namespace = "${this.namespace}";
      const methods = {};

      /**
       * 注入用户定义的方法
       * 注意：函数通过 toString 转换
       */
      ${Object.entries(o).map(([t,s])=>`methods["${t}"] = ${s.toString()};`).join(`
`)}

      /**
       * Worker 内消息监听
       */
      self.onmessage = async (e) => {
        const msg = e.data;

        // ❌ 非本库消息，忽略
        if (!msg || msg.namespace !== namespace) return;

        const { type, payload, messageId } = msg;

        // ❌ 方法不存在
        if (!methods[type]) return;

        try {
          // ✅ 执行方法
          const result = await methods[type](...payload);

          // ✅ 返回结果
          self.postMessage({
            namespace,
            replyTo: messageId,
            payload: result
          });
        } catch (err) {
          // ❌ 执行错误
          self.postMessage({
            namespace,
            replyTo: messageId,
            error: err?.message || 'error'
          });
        }
      };
    `,e=new Blob([n],{type:"application/javascript"});return this.worker=new Worker(URL.createObjectURL(e)),this.worker.onmessage=t=>{const s=t.data;if(s.namespace!==this.namespace)return;const i=this.pending.get(s.replyTo);if(!i)return;const{resolve:l,reject:u,timer:m}=i;m&&clearTimeout(m),this.pending.delete(s.replyTo),s.error?u(new Error(s.error)):l(s.payload)},new Proxy(this,{get:(t,s)=>s in t?t[s]:(...i)=>t.call(s,...i)})}call(o,...r){const n=String(++this.id);return new Promise((e,t)=>{const s=setTimeout(()=>{this.pending.delete(n),t(new Error(`Worker call timeout: ${String(o)}`))},this.timeout);this.pending.set(n,{resolve:e,reject:t,timer:s}),this.worker.postMessage({namespace:this.namespace,type:o,payload:r,messageId:n})})}getKey(){return this.namespace}destroy(){this.worker.terminate(),this.pending.forEach(({reject:o})=>{o(new Error("Worker destroyed"))}),this.pending.clear()}}let w,d,f,p;function c(a,o="info"){const r=document.getElementById("logContent"),n=new Date().toLocaleTimeString(),e=document.createElement("div");e.className="log-entry";let t="log-info";for(o==="success"&&(t="log-success"),o==="error"&&(t="log-error"),e.innerHTML=`<span class="log-time">[${n}]</span><span class="${t}">${a}</span>`,r.insertBefore(e,r.firstChild);r.children.length>50;)r.removeChild(r.lastChild)}function $(){d=new ol.source.Vector({features:[],strategy:ol.loadingstrategy.bbox});const a=new ol.layer.WebGLPoints({source:d,style:{"circle-radius":["interpolate",["linear"],["get","size"],0,3,10,8],"circle-fill-color":"#ff3f3f","circle-stroke-color":"rgba(255, 255, 255, 0.95)","circle-stroke-width":2}});w=new ol.Map({target:"map",layers:[new ol.layer.Tile({source:new ol.source.OSM}),a],view:new ol.View({center:ol.proj.fromLonLat([116.4,39.9]),zoom:10,constrainResolution:!0})});let o=performance.now(),r=0,n=o;function e(t){if(r++,t-n>=1e3){const s=Math.round(r*1e3/(t-n));document.getElementById("fps").textContent=s,r=0,n=t}requestAnimationFrame(e)}requestAnimationFrame(e),c("地图初始化完成（WebGL 渲染）","success")}async function x(a){const o=performance.now();c(`开始生成 ${a.toLocaleString()} 个随机点...`),f=new W({generateRandomPoints:(n,e)=>{const t=[],s=["rgba(255, 99, 132, 0.9)","rgba(54, 162, 235, 0.9)","rgba(255, 206, 86, 0.9)","rgba(75, 192, 192, 0.9)","rgba(153, 102, 255, 0.9)","rgba(255, 159, 64, 0.9)","rgba(46, 204, 113, 0.9)","rgba(231, 76, 60, 0.9)","rgba(52, 152, 219, 0.9)","rgba(241, 196, 15, 0.9)"];for(let i=0;i<n;i++){const l=e.minLon+Math.random()*(e.maxLon-e.minLon),u=e.minLat+Math.random()*(e.maxLat-e.minLat),m=4+Math.random()*6,y=s[Math.floor(Math.random()*s.length)],h=Math.sin(i)*Math.cos(i)+Math.sqrt(i);t.push({coordinates:[l,u],properties:{id:i,size:m,color:y,category:Math.floor(Math.random()*5),density:h}})}return t}},{namespace:"dataGenerator"}),p=f.getKey(),c(`Worker 已创建 (Namespace: ${p})`,"info");const r={minLon:73,maxLon:135,minLat:18,maxLat:54};try{const n=await f.generateRandomPoints(a,r),e=performance.now(),t=((e-o)/1e3).toFixed(2);return c(`✅ 数据生成完成！耗时：${t}秒，速度：${Math.round(a/(e-o)*1e3)} 点/秒`,"success"),{points:n,bounds:r,duration:t}}catch(n){throw c(`❌ 数据生成失败：${n.message}`,"error"),n}}function C(a){const o=performance.now();c(`⚠️ 注意：即将在主线程生成 ${a.toLocaleString()} 个点，页面可能会卡顿...`);const r=["rgba(255, 99, 132, 0.9)","rgba(54, 162, 235, 0.9)","rgba(255, 206, 86, 0.9)","rgba(75, 192, 192, 0.9)","rgba(153, 102, 255, 0.9)","rgba(255, 159, 64, 0.9)","rgba(46, 204, 113, 0.9)","rgba(231, 76, 60, 0.9)","rgba(52, 152, 219, 0.9)","rgba(241, 196, 15, 0.9)"],n={minLon:73,maxLon:135,minLat:18,maxLat:54},e=[];for(let i=0;i<a;i++){const l=n.minLon+Math.random()*(n.maxLon-n.minLon),u=n.minLat+Math.random()*(n.maxLat-n.minLat),m=4+Math.random()*6,y=r[Math.floor(Math.random()*r.length)],h=Math.sin(i)*Math.cos(i)+Math.sqrt(i);if(e.push({coordinates:[l,u],properties:{id:i,size:m,color:y,category:Math.floor(Math.random()*5),density:h}}),i%1e4===0&&i>0){const B=performance.now();for(;performance.now()-B<1;);}}const t=performance.now(),s=((t-o)/1e3).toFixed(2);return c(`✅ 直接生成完成！耗时：${s}秒，速度：${Math.round(a/(t-o))} 点/秒`,"success"),{points:e,bounds:n,duration:s}}async function M(a,o){var e,t,s;const r=performance.now();if(c(`开始加载 ${a.length.toLocaleString()} 个点到地图...`),a.length>0){const i=a[0];c(`示例数据 - color: ${((e=i.properties)==null?void 0:e.color)||"undefined"}, size: ${(t=i.properties)==null?void 0:t.size}`,"info"),(s=i.properties)!=null&&s.color||c("⚠️ 警告：颜色属性丢失，将在加载时使用默认颜色","error")}d.clear();const n=a.map(i=>{const l=new ol.Feature({geometry:new ol.geom.Point(ol.proj.fromLonLat(i.coordinates))});return l.setProperties({size:i.properties.size,color:i.properties.color,id:i.properties.id,c:"rgba(241, 196, 15, 0.9)"}),l});c(`准备添加 ${n.length.toLocaleString()} 个要素到 WebGL 图层...`),typeof requestIdleCallback<"u"?requestIdleCallback(()=>{d.addFeatures(n),L(a,r)}):setTimeout(()=>{d.addFeatures(n),L(a,r)},0)}function L(a,o){const n=((performance.now()-o)/1e3).toFixed(2);document.getElementById("progress").style.display="none",document.getElementById("totalPoints").textContent=a.length.toLocaleString(),document.getElementById("loadTime").textContent=`${n}秒`,c(`✅ 地图加载完成！耗时：${n}秒`,"success"),w.getView().fit(ol.extent.boundingExtent(a.map(e=>ol.proj.fromLonLat(e.coordinates))),{padding:[50,50,50,50],duration:500})}async function S(){const a=document.getElementById("pointCount");let o=parseInt(a.value);if(o<1e3||o>1e6){alert("点数必须在 1000 到 1000000 之间");return}f&&(f.destroy(),c("已清理旧的 Worker 实例")),document.getElementById("loading").style.display="flex";const r=document.getElementById("generateWithWorkerBtn"),n=document.getElementById("generateDirectBtn");r.disabled=!0,n.disabled=!0;try{const{points:e,bounds:t}=await x(o);console.log(e),await M(e,t),c(`🎉 Worker 方式完成！总计 ${e.length.toLocaleString()} 个点`,"success")}catch(e){c(`❌ 操作失败：${e.message}`,"error")}finally{document.getElementById("loading").style.display="none",r.disabled=!1,n.disabled=!1}}async function T(){const a=document.getElementById("pointCount");let o=parseInt(a.value);if(o<1e3||o>1e6){alert("点数必须在 1000 到 1000000 之间");return}document.getElementById("loading").style.display="flex";const r=document.getElementById("generateDirectBtn"),n=document.getElementById("generateWithWorkerBtn");r.disabled=!0,n.disabled=!0;try{const{points:e,bounds:t}=C(o);await M(e,t),c(`🎉 直接生成方式完成！总计 ${e.length.toLocaleString()} 个点`,"success")}catch(e){c(`❌ 操作失败：${e.message}`,"error")}finally{document.getElementById("loading").style.display="none",r.disabled=!1,n.disabled=!1}}function P(){d&&(d.clear(),document.getElementById("totalPoints").textContent="0",document.getElementById("loadTime").textContent="0ms",c("地图已清空"))}function v(){alert(p?`当前 Worker Namespace: ${p}

这是 WorkerClient 自动生成的唯一标识符，用于隔离不同的 Worker 实例。`:"暂无活跃的 Worker 实例")}let b=!1;function I(){b||(b=!0,$(),c("应用程序已启动","success"),document.getElementById("generateWithWorkerBtn").addEventListener("click",S),document.getElementById("generateDirectBtn").addEventListener("click",T),document.getElementById("clearMapBtn").addEventListener("click",P),document.getElementById("toggleWorkerInfoBtn").addEventListener("click",v))}document.addEventListener("DOMContentLoaded",I);(document.readyState==="complete"||document.readyState==="interactive")&&setTimeout(I,0);
