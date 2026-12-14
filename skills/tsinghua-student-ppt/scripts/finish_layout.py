"""Author native freeform paths and gradient fills from numeric layout instructions.

Receives only a newly created PPTX and a layout JSON. It never reads a source
presentation. No source slide, theme, shape XML or relationship is transplanted.
"""
import argparse,json,zipfile,posixpath
from pathlib import Path
from xml.etree import ElementTree as E
A='http://schemas.openxmlformats.org/drawingml/2006/main'
P='http://schemas.openxmlformats.org/presentationml/2006/main'
NS={'a':A,'p':P}
def el(parent,name,**attrs):return E.SubElement(parent,'{'+A+'}'+name,{k:str(v) for k,v in attrs.items()})
def write_gradient(parent,g):
 grad=el(parent,'gradFill',rotWithShape=g['rotateWithShape']);lst=el(grad,'gsLst')
 for stop in g['stops']:
  c=el(el(lst,'gs',pos=stop['position']),'srgbClr',val=stop['rgb']);el(c,'alpha',val=stop['alpha'])
 el(grad,'lin',ang=g['angle'],scaled=g['scaled'])
 return grad
def finish(pptx,spec,bindings=None,binding_root=None):
 with zipfile.ZipFile(pptx) as z:files={n:z.read(n) for n in z.namelist()}
 root=E.fromstring(files['ppt/slides/slide1.xml']);changed=False
 # PowerPoint may recompress JPEGs while saving. Preserve the supplied raw assets.
 if bindings and binding_root:
  rels={n.get('Id'):posixpath.normpath(posixpath.join('ppt/slides',n.get('Target'))) for n in E.fromstring(files['ppt/slides/_rels/slide1.xml.rels'])}
  for pic in root.findall('.//p:pic',NS):
   name=pic.find('p:nvPicPr/p:cNvPr',NS).get('name')
   o=next(x for x in spec['objects'] if x['id']==name);asset=bindings['images'][o['binding']]
   rid=pic.find('p:blipFill/a:blip',NS).get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed')
   raw=(binding_root/asset['path']).read_bytes()
   if files[rels[rid]]!=raw:files[rels[rid]]=raw;changed=True
 for n in root.iter():
  if n.tag.rsplit('}',1)[-1] in ('latin','ea','cs'):
   for k,v in spec.get('fontMetadata',{}).get(n.get('typeface'),{}).items():n.set(k,v);changed=True
 for o in spec['objects']:
  if o.get('pathBinding'):o={**o,**bindings['paths'][o['pathBinding']]}
  if not o.get('connector') and not o.get('paths') and not o.get('gradient') and not o.get('nativeDetails'):continue
  shape=next(s for s in list(root.find('p:cSld/p:spTree',NS)) if any(n.get('name')==o['id'] for n in s.findall('.//p:cNvPr',NS)))
  sp=shape.find('p:spPr',NS)
  if o.get('connector'):
   sp.find('a:prstGeom',NS).set('prst',o['connector'])
   ln=sp.find('a:ln',NS)
   if ln is not None:
    for n in list(ln):
     if n.tag.rsplit('}',1)[-1] in ('headEnd','tailEnd'):ln.remove(n)
    for end,props in o.get('ends',{}).items():el(ln,end,**props)
  if o.get('paths'):
   for tag in ['prstGeom','custGeom']:
    n=sp.find('a:'+tag,NS)
    if n is not None:sp.remove(n)
   geom=E.Element('{'+A+'}custGeom');sp.insert(1,geom)
   for tag in ['avLst','gdLst','ahLst','cxnLst']:el(geom,tag)
   el(geom,'rect',l='l',t='t',r='r',b='b');lst=el(geom,'pathLst')
   for path in o['paths']:
    target=el(lst,'path',w=path['width'],h=path['height'],fill=path['fill'],stroke=path['stroke'])
    for cmd in path['commands']:
     c=el(target,cmd['op'])
     for x,y in cmd.get('points',[]):el(c,'pt',x=round(x),y=round(y))
  if o.get('gradient'):
   for tag in ['solidFill','gradFill','noFill','blipFill','pattFill','grpFill']:
    n=sp.find('a:'+tag,NS)
    if n is not None:sp.remove(n)
   grad=write_gradient(sp,o['gradient']);sp.remove(grad);sp.insert(2,grad)
  d=o.get('nativeDetails',{})
  if d.get('underlayShadow'):
   ef=sp.find('a:effectLst',NS)
   if ef is None:ef=el(sp,'effectLst')
   sh=el(ef,'outerShdw',blurRad=50800,dist=38100,dir=2700000,algn='tl',rotWithShape=0)
   el(el(sh,'srgbClr',val='000000'),'alpha',val=40000)
  if d.get('obliqueTopRight'):
   cam=el(sp,'scene3d')
   el(cam,'camera',prst='obliqueTopRight');el(cam,'lightRig',rig='threePt',dir='t')
   for ext in sp.findall('a:extLst',NS):sp.remove(ext);sp.append(ext)
  if d.get('shadowGeometry'):
   sh=sp.find('a:effectLst/a:outerShdw',NS)
   if sh is not None:
    for k,v in d['shadowGeometry'].items():sh.set(k,str(v))
  if d.get('glow'):
   g=d['glow'];effects=sp.find('a:effectLst',NS)
   if effects is None:effects=el(sp,'effectLst')
   n=E.Element('{'+A+'}glow',{'rad':str(g['radius'])});effects.insert(0,n)
   el(el(n,'srgbClr',val=g['rgb']),'alpha',val=g['alpha'])
  if d.get('lineEndStyle'):
   ln=sp.find('a:ln',NS)
   if ln is not None:
    t=d['lineEndStyle'];ln.set('cap',t['cap']);ln.set('cmpd',t['compound']);ln.set('algn',t['alignment'])
    for name in ['round','bevel','miter']:
     n=ln.find('a:'+name,NS)
     if n is not None:ln.remove(n)
    n=el(ln,t['join'])
    if t['join']=='miter':n.set('lim',str(t.get('miterLimit',800000)))
  body=shape.find('p:txBody',NS)
  if body is not None:
   if d.get('paragraphTabs'):
    paras=body.findall('a:p',NS)
    for p,tabs in zip(paras,d['paragraphTabs']):
     pp=p.find('a:pPr',NS)
     if pp is None:pp=E.Element('{'+A+'}pPr');p.insert(0,pp)
     old=pp.find('a:tabLst',NS)
     if old is not None:pp.remove(old)
     if tabs:
      ts=el(pp,'tabLst')
      for tab in tabs:el(ts,'tab',pos=tab['position'],algn=tab['alignment'])
   if d.get('textCamera'):
    t=d['textCamera'];bp=body.find('a:bodyPr',NS);s=el(bp,'scene3d');c=el(s,'camera',prst=t['preset'])
    el(c,'rot',lat=t['latitude'],lon=t['longitude'],rev=t['revolution']);el(s,'lightRig',rig=t['lightRig'],dir=t['lightDirection'])
   for rp in body.findall('.//a:rPr',NS):
    if d.get('textGradient'):
     for tag in ['solidFill','gradFill']:
      n=rp.find('a:'+tag,NS)
      if n is not None:rp.remove(n)
     g=write_gradient(rp,d['textGradient']);rp.remove(g);rp.insert(0,g)
    if d.get('textShadow'):
     t=d['textShadow'];ef=el(rp,'effectLst');rp.remove(ef)
     insert=next((i for i,n in enumerate(rp) if n.tag.rsplit('}',1)[-1] in ['latin','ea','cs','sym','hlinkClick','hlinkMouseOver']),len(rp));rp.insert(insert,ef)
     sh=el(ef,'outerShdw',blurRad=t['blur'],dist=t['distance'],dir=t['direction'],algn=t['alignment'])
     el(el(sh,'srgbClr',val={'black':'000000','white':'FFFFFF'}.get(t['rgb'],t['rgb'])),'alpha',val=t['alpha'])
  changed=True
 if changed:
  files['ppt/slides/slide1.xml']=E.tostring(root,encoding='utf-8',xml_declaration=True)
  tmp=pptx.with_suffix('.native-paths.tmp')
  with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED) as z:
   for n,b in files.items():z.writestr(n,b)
  tmp.replace(pptx)
 return changed
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('pptx',type=Path);p.add_argument('spec',type=Path);p.add_argument('--bindings',type=Path);q=p.parse_args()
 print('Native path/fill authoring:',finish(q.pptx,json.loads(q.spec.read_text('utf-8-sig')),json.loads(q.bindings.read_text('utf-8-sig')) if q.bindings else None,q.bindings.parent if q.bindings else None))
