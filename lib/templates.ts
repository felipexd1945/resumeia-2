export function tplModern(html: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:10.5pt;line-height:1.55;color:#1a1a2e;background:#fff}
.wrap{width:210mm;min-height:297mm;margin:0 auto}
.hdr{background:#0f172a;padding:30px 40px 26px;color:#fff}
.hdr h1{font-size:22pt;font-weight:700;letter-spacing:-.5px;margin-bottom:3px;color:#fff}
.hdr .sub{font-size:10.5pt;color:#94a3b8;margin-bottom:8px}
.hdr .ctt{font-size:9pt;color:#94a3b8}
.bdy{padding:28px 40px 36px}
.bdy h1{display:none}
.bdy h2{font-size:9.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:#e8a030;border-bottom:1.5px solid #e8a030;padding-bottom:5px;margin:22px 0 11px}
.bdy h2:first-child{margin-top:0}
.bdy h3{font-size:10.5pt;font-weight:700;color:#0f172a;margin:11px 0 2px}
.bdy h4{font-size:9.5pt;color:#64748b;margin-bottom:5px}
.bdy p{font-size:10pt;margin-bottom:5px}
.bdy ul{padding-left:16px;margin-bottom:8px}
.bdy li{font-size:10pt;margin-bottom:3px}
.bdy li::marker{color:#e8a030}
.bdy strong{color:#0f172a;font-weight:700}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.wrap{margin:0}@page{size:A4;margin:0}}
</style></head><body><div class="wrap">
<div class="hdr" id="h"></div>
<div class="bdy" id="b"></div>
</div><script>
(function(){
var raw=document.getElementById('raw-html').innerHTML;
var parser=new DOMParser();
var doc=parser.parseFromString('<div>'+raw+'</div>','text/html');
var nodes=Array.from(doc.body.firstChild.childNodes);
var hdr=document.getElementById('h');
var bdy=document.getElementById('b');
var hdrDone=false;
for(var i=0;i<nodes.length;i++){
  var n=nodes[i];
  if(n.tagName==='H1'){hdr.appendChild(n.cloneNode(true));continue;}
  if(!hdrDone&&(n.tagName==='P'||n.tagName==='H4')){
    var el=n.cloneNode(true);
    if(!hdr.querySelector('.sub')){el.className='sub';}
    else{el.className='ctt';}
    hdr.appendChild(el);
    if(hdr.querySelector('.ctt')){hdrDone=true;}
    continue;
  }
  hdrDone=true;
  bdy.appendChild(n.cloneNode(true));
}
})();
<\/script>
<div id="raw-html" style="display:none">${html}</div>
</body></html>`;
}

export function tplClassic(html: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Georgia,'Times New Roman',serif;font-size:10.5pt;line-height:1.6;color:#111;background:#fff}
.wrap{width:210mm;min-height:297mm;margin:0 auto;padding:25mm 22mm 22mm}
h1{font-size:20pt;font-weight:700;text-align:center;margin-bottom:5px}
h2{font-size:10pt;font-weight:700;text-transform:uppercase;letter-spacing:.1em;border-bottom:1px solid #999;padding-bottom:4px;margin:18px 0 10px}
h3{font-size:10.5pt;font-weight:700;margin:10px 0 2px}
h4{font-size:10pt;font-style:italic;color:#555;margin-bottom:5px}
p{font-size:10pt;margin-bottom:6px}
p:nth-child(2){text-align:center;font-size:9.5pt;color:#444;margin-bottom:16px;padding-bottom:14px;border-bottom:2px solid #111}
ul{padding-left:18px;margin-bottom:8px}
li{font-size:10pt;margin-bottom:3px}
strong{font-weight:700}
@media print{.wrap{padding:20mm 18mm 18mm}@page{size:A4;margin:0}}
</style></head><body>
<div class="wrap">${html}</div>
</body></html>`;
}

export function tplProfessional(html: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Calibri','Segoe UI',Arial,sans-serif;font-size:10pt;line-height:1.55;color:#1a1a1a;background:#fff}
.wrap{width:210mm;min-height:297mm;margin:0 auto;padding:18mm 20mm 18mm}
h1{font-size:17pt;font-weight:700;color:#1a1a1a;margin-bottom:2px}
h2{font-size:9pt;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:#1a3a5c;margin:18px 0 8px;padding-bottom:4px;border-bottom:1px solid #c8d8e8}
h2:first-of-type{margin-top:0}
h3{font-size:10pt;font-weight:700;color:#1a1a1a;margin:10px 0 1px}
h4{font-size:9.5pt;color:#666;margin-bottom:5px}
p{font-size:9.5pt;margin-bottom:5px}
p:nth-child(2){font-size:9.5pt;font-style:italic;color:#555;margin-bottom:7px}
p:nth-child(3){font-size:9pt;color:#333;margin-bottom:14px;padding-bottom:11px;border-bottom:2.5px solid #1a3a5c}
ul{padding-left:14px;margin-bottom:8px}
li{font-size:9.5pt;margin-bottom:3px}
li::marker{color:#1a3a5c}
strong{font-weight:700;color:#111}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.wrap{padding:15mm 18mm 15mm}@page{size:A4;margin:0}}
</style></head><body>
<div class="wrap">${html}</div>
</body></html>`;
}

export const TEMPLATES = [
  { id: 1, name: "Moderno",      desc: "Header escuro, destaques âmbar", accent: "#e8a030", build: tplModern },
  { id: 2, name: "Clássico",     desc: "Serif tradicional, centralizado", accent: "#111111", build: tplClassic },
  { id: 3, name: "Profissional", desc: "Margens padrão, linhas de seção", accent: "#1a3a5c", build: tplProfessional },
];
