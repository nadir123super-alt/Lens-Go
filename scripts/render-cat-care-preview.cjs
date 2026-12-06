const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const {PNG}=require('pngjs');
const root=path.resolve(__dirname,'..');
function load(file,deps={}){const m={exports:{}};const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(code,{module:m,exports:m.exports,require:name=>deps[name],Math,Date});return m.exports;}
const companion=load('shared/catCompanion.ts');
const care=load('shared/catCareAnimation.ts',{'./catRoom':{CAT_ROOM_ANCHOR:{x:166,y:278}}});
const traits={fur:'#D39E56',marking:'#FAE6B8',facePatch:'muzzle',coat:'solid',hat:'none',hatColor:'#9B7E62',collar:'none',collarColor:'#B66B83'};
const room=PNG.sync.read(fs.readFileSync(path.join(root,'assets/images/personal-rooms/study.png')));
const icons={};for(const id of ['teaser-wand','fur-ball','cardboard-box'])icons[id]=PNG.sync.read(fs.readFileSync(path.join(root,`assets/images/achievement-items/v1/${id}.png`)));
const out=new PNG({width:1280,height:960,colorType:6});out.data.fill(255);
const rgba=hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16),255];
function pixel(img,x,y,color){if(x<0||y<0||x>=img.width||y>=img.height)return;const i=(y*img.width+x)*4;for(let c=0;c<4;c++)img.data[i+c]=color[c];}
function blit(dest,src,x0,y0,size,clipTop=0){for(let y=clipTop;y<size;y++)for(let x=0;x<size;x++){const sx=Math.floor(x*src.width/size),sy=Math.floor(y*src.height/size),si=(sy*src.width+sx)*4,a=src.data[si+3]/255;if(!a)continue;const x1=x0+x,y1=y0+y;if(x1<0||y1<0||x1>=dest.width||y1>=dest.height)continue;const di=(y1*dest.width+x1)*4;for(let c=0;c<3;c++)dest.data[di+c]=Math.round(src.data[si+c]*a+dest.data[di+c]*(1-a));dest.data[di+3]=255;}}
function catPng(sprite){const image=new PNG({width:32,height:32,colorType:6});for(let i=0;i<1024;i++){const n=parseInt(sprite.pixels[i],32),color=n?rgba(sprite.palette[n]):[0,0,0,0];for(let c=0;c<4;c++)image.data[i*4+c]=color[c];}return image;}
function render(id,phase){const image=PNG.sync.read(PNG.sync.write(room));const f=care.catCareFrame(id,phase);
 if(id==='cardboard-box')blit(image,icons[id],Math.round(f.propX),Math.round(f.propY),48);
 const frame=phase%6;let sprite;if(f.catAction==='stalk'&&f.heading!=='front')sprite=companion.renderCatSideStalk(traits,f.heading,frame);else if(f.catAction==='jump'&&f.heading!=='front')sprite=companion.renderCatSideJump(traits,f.heading,frame);else if(f.heading!=='front')sprite=companion.renderCatSideWalk(traits,f.heading,frame);else sprite=companion.renderCatFrame(traits,f.catAction,frame);
 const catX=Math.round(150+f.catX),catY=Math.round(246+f.catY),cat=catPng(sprite);
 if(id==='cardboard-box'&&phase>=14&&phase<=25)for(let y=22;y<32;y++)for(let x=0;x<32;x++)cat.data[(y*32+x)*4+3]=0;
 blit(image,cat,catX,catY,32);
 if(id==='cardboard-box'&&phase>=10&&phase<=31)blit(image,icons[id],Math.round(f.propX),Math.round(f.propY),48,24);
 if(id==='laser-pointer')for(let y=0;y<8;y++)for(let x=0;x<8;x++){const distance=(x-3.5)**2+(y-3.5)**2;if(distance<=12.25)pixel(image,Math.round(f.propX)+x,Math.round(f.propY)+y,rgba(distance<=6.25?'#F4434D':'#FFF0AA'));}
 if(id==='fur-ball')blit(image,icons[id],Math.round(f.propX-9),Math.round(f.propY-9),18);
 if(id==='teaser-wand')blit(image,icons[id],Math.round(f.propX),Math.round(f.propY),40);
 return image;
}
const rows=[['laser-pointer',[0,7,17,24]],['fur-ball',[0,5,18,24]],['teaser-wand',[0,5,14,22]],['cardboard-box',[0,9,18,30]]];
rows.forEach(([id,phases],row)=>phases.forEach((phase,col)=>{const image=render(id,phase);for(let y=0;y<120;y++)for(let x=0;x<160;x++){const si=((y+200)*320+x+90)*4,dx=col*320+x*2,dy=row*240+y*2;for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++){const di=((dy+yy)*out.width+dx+xx)*4;for(let c=0;c<4;c++)out.data[di+c]=image.data[si+c];}}}));
const dest=path.join(root,'design/cat-storage/cat-care-motion-preview.png');fs.writeFileSync(dest,PNG.sync.write(out));console.log(dest);
