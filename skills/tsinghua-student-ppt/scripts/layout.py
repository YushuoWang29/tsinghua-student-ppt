"""Optional zero-dependency authoring helper. Write job JSON, then use studio.mjs build."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1] / 'references/library/pages'

class Page:
    def __init__(self, design, title, reason, cue, sources, seconds=35, *, segue='', zones=None, background='paper'):
        if design != 'custom':raise ValueError('Measured pages require studio.mjs init')
        self.ref = {}
        self.zones = {**self.ref.get('zones', {}), **(zones or {})}
        self.data = {}
        self.items = []
        self.job = dict(id=design, reason=reason, variant=reason, cue=cue, segue=segue, seconds=seconds,
                        sources=sources, elements=self.items, zones=self.zones, data=self.data, background=background, links=[])
        self.zone = None

    def use(self, name=None):
        if name is not None and name not in self.zones:
            raise ValueError(name)
        self.zone = name
        return self

    def add(self, kind, box, key=None, value=None, **options):
        element = dict(kind=kind, box=box, **options)
        if key is not None:
            if key in self.data:
                raise ValueError('duplicate key '+key)
            element['key'] = key
            self.data[key] = value
        if self.zone is not None:
            element['zone'] = self.zone
        self.items.append(element)
        return self

    def text(self, key, value, box, size=16, color='body', bold=False, align='left', **options):
        return self.add('text', box, key, value, size=size, color=color, bold=bold, align=align, **options)

    def rect(self, box, color='accent', transparency=0):
        return self.add('rect', box, color=color, transparency=transparency)

    def line(self, points, color='accent', width=1.5, arrow=False, dash=False):
        x,y=map(min,zip(*points))
        u,v=map(max,zip(*points))
        return self.add('path',[x,y,max(.01,u-x),max(.01,v-y)],points=[[a-x,b-y] for a,b in points],
                        color=color,width=width,arrow=arrow,dash=dash)

    def link(self, page, source, dest, token, fixed=False):
        self.job['links'].append(dict(page=page,from_=source,to=dest,token=token,fixed=fixed))
        link=self.job['links'][-1]
        link['from']=link.pop('from_')
        return self

def save(file,title,pages,**options):
    p=Path(file)
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(dict(title=title,slides=[p.job for p in pages],**options),
                            ensure_ascii=False,indent=2)+'\n',encoding='utf8')
