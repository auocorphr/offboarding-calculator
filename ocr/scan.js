// 在瀏覽器內辨識照片中的欄位。影像和文字只留在記憶體，不傳送、不儲存。
const Scan=(()=>{
const base=new URL('.',document.currentScript.src).href;
const wipe=c=>{if(c.getContext)c.width=c.height=0},mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// 去除陰影：每個點除以周圍的平均亮度
function flat(src){const w=src.width,h=src.height,x=src.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,w,h),d=im.data,g=new Float32Array(w*h),I=new Float64Array((w+1)*(h+1));
 for(let y=0,i=0;y<h;y++){let s=0;for(let q=0;q<w;q++,i++){const v=.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2];g[i]=v;s+=v;I[(y+1)*(w+1)+q+1]=I[y*(w+1)+q+1]+s}}
 const r=Math.round(w/50);for(let y=0,i=0;y<h;y++){const a=Math.max(0,y-r),b=Math.min(h,y+r+1);for(let q=0;q<w;q++,i++){const l=Math.max(0,q-r),e=Math.min(w,q+r+1),m=(I[b*(w+1)+e]-I[a*(w+1)+e]-I[b*(w+1)+l]+I[a*(w+1)+l])/((b-a)*(e-l)),v=Math.max(0,Math.min(255,(g[i]/m-.45)/.45*255));d[i*4]=d[i*4+1]=d[i*4+2]=v}}
 x.putImageData(im,0,0);return src}
// 估計傾斜角：找出讓橫線最集中的角度
function skew(c){const w=600,h=Math.round(c.height*600/c.width),s=mk(w,h),x=s.getContext('2d');x.drawImage(c,0,0,w,h);const d=x.getImageData(0,0,w,h).data,pt=[];for(let y=0;y<h;y++)for(let q=0;q<w;q++)if(d[(y*w+q)*4]<140)pt.push(q,y);
 let best=0,bs=-1;const go=(from,to,st)=>{for(let a=from;a<=to;a+=st){const t=Math.tan(a*Math.PI/180),b=new Float64Array(h*2);for(let i=0;i<pt.length;i+=2){const k=Math.round(pt[i+1]-pt[i]*t+h/2);if(k>=0&&k<h*2)b[k]++}let z=0;for(const v of b)z+=v*v;if(z>bs){bs=z;best=a}}};go(-8,8,.5);const m=best;go(m-.4,m+.4,.1);return best}
// 移除表格線，避免干擾文字
function lines(c){const w=c.width,h=c.height,x=c.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,w,h),d=im.data,m=new Uint8Array(w*h),k=new Uint8Array(w*h);for(let i=0;i<m.length;i++)m[i]=d[i*4]<150?1:0;
 const L=Math.round(w/22),run=(n,len,at)=>{for(let a=0;a<n;a++){let s=0,gap=0;for(let b=0;b<=len;b++){const on=b<len&&at(a,b,0);if(on){gap=0}else if(b<len&&++gap<=2){}else{const e=b-gap;if(e-s>=L)for(let q=s;q<=e&&q<len;q++)at(a,q,1);s=b+1;gap=0}}}};
 run(h,w,(y,q,z)=>{const i=y*w+q;if(z){for(let o=-2;o<=2;o++)if(y+o>=0&&y+o<h)k[i+o*w]=1}else return m[i]||(y&&m[i-w])||(y<h-1&&m[i+w])});
 run(w,h,(q,y,z)=>{const i=y*w+q;if(z){for(let o=-2;o<=2;o++)if(q+o>=0&&q+o<w)k[i+o]=1}else return m[i]||(q&&m[i-1])||(q<w-1&&m[i+1])});
 for(let i=0;i<k.length;i++)if(k[i])d[i*4]=d[i*4+1]=d[i*4+2]=255;x.putImageData(im,0,0);return c}
function prep(src,W=2000){const s=Math.min(W/src.width,2.5),w=Math.round(src.width*s),h=Math.round(src.height*s),c=mk(w,h);c.getContext('2d',{willReadFrequently:true}).drawImage(src,0,0,w,h);flat(c);
 const a=skew(c),o=mk(w,h),x=o.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.translate(w/2,h/2);x.rotate(-a*Math.PI/180);x.drawImage(c,-w/2,-h/2);x.setTransform(1,0,0,1,0,0);wipe(c);return o}
let W=null;
const open=cb=>W??=(async()=>{const o={workerPath:base+'worker.min.js',corePath:base+'tesseract-core-simd-lstm.wasm.js',cacheMethod:'none',workerBlobURL:false,gzip:true,logger:m=>cb?.(m)};
 const data=Uint8Array.from(atob(self.SCAN_DATA),c=>c.charCodeAt(0));return Tesseract.createWorker([{code:'chi_tra',data}],1,o)})();

const GRADE=[11100,12540,13500,15840,16500,17280,17880,19047,20008,21009,22000,23100,24000,25250,26400,27600,28590,29500,30300,30900,31800,33300,34800,36300,38200,40100,42000,43900,45800,48200,50600];
// 各欄位：標題特徵字、數字格式、合理範圍
const F={yo:['舊',/^\d{1,2}\.\d{2}$/,v=>v<50],yn:['新',/^\d{1,2}\.\d{2}$/,v=>v<50],avg:['均平',/^\d{2,3},?\d{3}$/,v=>v>=15000],last:['固定薪',/^\d{2,3},?\d{3}$/,v=>v>=15000],ins:['級距保',/^\d{2},?\d{3}$/,v=>GRADE.includes(v)],age:['齡',/^\d{2}\.\d{2}$/,v=>v>=15&&v<90],end:['後最作',/^20\d\d\/\d\d\/\d\d$/,()=>true],sum:['合計',/^\d{1,2}\.\d{2}$/,v=>v<60]};
const val=(k,t)=>k==='end'?t.replaceAll('/','-'):t.replaceAll(',','');
const good=(k,t)=>F[k][1].test(t)&&F[k][2](+t.replaceAll(',',''))&&(k!=='end'||new Date(val(k,t)+'T00:00Z').toISOString?.call&&!isNaN(new Date(val(k,t)+'T00:00Z')));
function parse(data){const sy=[],nums=[];
 for(const b of data.blocks||[])for(const p of b.paragraphs)for(const l of p.lines){let n=null;for(const w of l.words)for(const c of w.symbols){const q={t:c.text,x0:c.bbox.x0,x1:c.bbox.x1,y0:c.bbox.y0,y1:c.bbox.y1};
   if(/[0-9.,/]/.test(q.t)){if(n&&q.x0-n.x1<1.1*(n.y1-n.y0)){n.t+=q.t;n.x1=q.x1;n.y0=Math.min(n.y0,q.y0);n.y1=Math.max(n.y1,q.y1)}else nums.push(n={...q})}else{n=null;sy.push(q)}}}
 return{sy,nums}}
// 同一標題可能在頁面出現多次：先列出所有候選，再選出欄位最齊全且最集中的一段（同一張表格）
const SOLE=['last','ins','age']; // 只會出現在基本資料表的欄位
function locate({sy,nums},w){const all=[];for(const k in F)for(const s of sy){if(!F[k][0].includes(s.t))continue;const sx=(s.x0+s.x1)/2,cy=(s.y0+s.y1)/2;
   for(const n of nums){const dx=n.x0-sx,y=(n.y0+n.y1)/2,dy=y-cy;if(dx<0||dx>w*.19||Math.abs(dy)>w*.024||!F[k][1].test(n.t))continue;all.push({...n,k,y,z:dx+Math.abs(dy)*3,sx:s.x0,sy:Math.min(s.y0,n.y0),ey:Math.max(s.y1,n.y1)})}}
 let top=-1e9,a=0,b=0;for(const p of all)for(const q of all){if(q.y<p.y)continue;const c=[...new Set(all.filter(e=>e.y>=p.y&&e.y<=q.y).map(e=>e.k))].reduce((t,k)=>t+(SOLE.includes(k)?2:1),0)-(q.y-p.y)/(w*.15);if(c>top){top=c;a=p.y;b=q.y}}
 const out={};for(const e of all)if(e.y>=a&&e.y<=b&&(!out[e.k]||e.z<out[e.k].z))out[e.k]=e;
 // 同一個數字只歸給距離最近的標題
 for(const k in out)for(const j in out)if(k!==j&&out[k]&&out[j]&&out[k].x0===out[j].x0&&out[k].y===out[j].y&&out[k].z>=out[j].z)delete out[k];
 // 排除左右離表格太遠的欄位
 for(const k in out){const o=Object.values(out),r=o.filter(e=>e!==out[k]),W=q=>Math.max(...q.map(e=>e.x1))-Math.min(...q.map(e=>e.sx));if(r.length>2&&W(r)<W(o)*.68)delete out[k]}
 return out}
// 一次整張辨識：回傳欄位位置
async function pass(src,w){const c=prep(src),clean=mk(c.width,c.height);clean.getContext('2d',{willReadFrequently:true}).drawImage(c,0,0);lines(clean);
 await w.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:'',preserve_interword_spaces:'1'});
 const r=await w.recognize(clean,{},{text:false,blocks:true}),hit=locate(parse(r.data),c.width);const s=c.width/src.width;wipe(c);return{hit,clean,n:Object.keys(hit).length,s}}
// 表格只占畫面一部分時（整頁 PDF、整個螢幕截圖），先找出表格範圍，放大後再辨識一次
async function read(src,cb){const w=await open(cb);let p=await pass(src,w);
 for(let t=0;t<2&&p.n>1;t++){const h=Object.values(p.hit),W=p.clean.width,x0=Math.min(...h.map(q=>q.sx)),x1=Math.max(...h.map(q=>q.x1)),y0=Math.min(...h.map(q=>q.sy)),y1=Math.max(...h.map(q=>q.ey)),m=(x1-x0)*.07+W*.01;
  if(x1-x0>W*.62)break;
  const X=Math.max(0,(x0-m)/p.s),Y=Math.max(0,(y0-m)/p.s),c=mk(Math.round(Math.min(src.width-X,(x1-x0+2*m)/p.s)),Math.round(Math.min(src.height-Y,(y1-y0+2*m)/p.s)));
  c.getContext('2d').drawImage(src,X,Y,c.width,c.height,0,0,c.width,c.height);const q=await pass(c,w);const u=e=>SOLE.filter(k=>e.hit[k]).length;if(x1-x0>W*.5?q.n<=p.n:u(q)<u(p)||q.n<4){wipe(c);wipe(q.clean);break}wipe(p.clean);if(t)wipe(src);p=q;src=c}
 const{hit,clean}=p,out={};
 await w.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.,/'});
 for(const k in hit){const h=hit[k],g=Math.round((h.y1-h.y0)*.45),x=h.x0-g,y=h.y0-g,W=h.x1-h.x0+2*g,H=h.y1-h.y0+2*g,z=64/H*1.0,crop=mk(Math.round(W*z),64),q=crop.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,crop.width,64);q.imageSmoothingQuality='high';q.drawImage(clean,x,y,W,H,0,0,crop.width,64);
  const t=(await w.recognize(crop,{},{text:true})).data.text.replace(/\s/g,'').replace(/^[.,/]+|[.,/]+$/g,'');
  out[k]={a:h.t,b:t,crop,ok:val(k,h.t)===val(k,t)&&good(k,t),v:val(k,t)}}
 const s=out.sum,n=out.yn,o=out.yo;if(s?.ok&&n?.ok){const d=+s.v-n.v-(o?.ok?+o.v:0);out.none=!o&&Math.abs(d)<.011;if(Math.abs(d)>.011){n.ok=false;if(o)o.ok=false}}
 wipe(clean);
 if(!SOLE.some(k=>out[k]))for(const k in out)out[k].ok=false; // 無法確認是哪一張表格
 return out}
const close=async()=>{const w=W;W=null;if(w)await(await w).terminate()};
return{read,prep,lines,open,close,mk}})();
