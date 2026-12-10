"""Validate a rebuilt personal deck; optionally inspect rendered PDF/PNG files.

Usage from repository root:
  python evals/personal/verify_outputs.py [output_dir] [--rendered]
"""
from pathlib import Path
import argparse, hashlib, importlib.util, json, shutil, sys

ROOT=Path(__file__).resolve().parents[2]
NAME='许行舟_项目负责人竞选_教学模拟'

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output_dir',nargs='?',type=Path,default=ROOT/'local'/'eval-personal-v1')
    parser.add_argument('--rendered',action='store_true',help='Also check existing PowerPoint/LibreOffice PDF and PNG outputs; requires PyMuPDF and Pillow.')
    args=parser.parse_args()
    base=args.output_dir.resolve()
    pptx=base/(NAME+'.pptx')
    spec=importlib.util.spec_from_file_location('personal_pptx_audit',ROOT/'skills'/'tsinghua-student-ppt'/'scripts'/'audit_pptx.py')
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    audit=module.audit(pptx)
    (base/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
    facts=json.loads((ROOT/'evals'/'personal'/'facts.json').read_text(encoding='utf-8-sig'))
    feedback=facts['experiences'][0]['results']
    expected_chart=[str(feedback['reported_can_start_independently']),str(feedback['feedback_responses']-feedback['reported_can_start_independently'])]
    assertions={
        'nine_slides':audit['slide_count']==9,
        'all_slides_have_notes':len(audit['slides'])==9 and all(x['notes'].strip() for x in audit['slides']),
        'no_structural_issues':not audit['issues'],
        'all_pages_mark_simulation':all('教学模拟' in x['text'] for x in audit['slides']),
        'editable_chart_has_workbook':audit['embedded_workbooks']==1,
        'chart_values_match_source':len(audit['charts'])==1 and audit['charts'][0]['values']==expected_chart,
        'audience_sources_have_no_json_locators':all('facts.json' not in x['text'] and 'experiences[' not in x['text'] for x in audit['slides']),
        'notes_keep_source_paths':all('evals/personal/facts.json' in x['notes'] for x in audit['slides']),
        'followup_time_unambiguous':'第6次活动后回访' in audit['slides'][3]['text'],
        'feedback_boundary_retained':all(t in audit['slides'][3]['text'] for t in ['自述','未测成绩变化','未控制其他学习因素']),
        'improvement_actions_visible':all(t in audit['slides'][3]['text'] for t in ['收集卡点','分段练习','错误卡片']),
    }
    checks={'checks':assertions,'pptx_slide_count':audit['slide_count'],'pptx_notes_pages':sum(bool(x['notes']) for x in audit['slides']),
            'embedded_workbooks':audit['embedded_workbooks'],'chart_data':audit['charts'],'structural_issues':audit['issues'],
            'visual_review':'Not performed by this script; inspect rendered pages separately.'}
    if args.rendered:
        import fitz
        from PIL import Image,ImageDraw
        preview=base/'preview'
        pdf=preview/(NAME+'.pdf')
        with fitz.open(pdf) as doc:
            checks['pdf']={'pages':len(doc),'size_points':[[round(p.rect.width,2),round(p.rect.height,2)] for p in doc],
                           'selectable_text_chars':[len(p.get_text().strip()) for p in doc],
                           'simulation_markers':['教学模拟' in p.get_text() for p in doc]}
            assertions['pdf_nine_pages']=len(doc)==9
            assertions['pdf_all_simulation_markers']=all(checks['pdf']['simulation_markers'])
            for n in [0,7]:
                p=doc[n]
                p.get_pixmap(matrix=fitz.Matrix(1600/p.rect.width,1600/p.rect.width),alpha=False).save(base/f'pdf-check-{n+1:02}.png')
        shutil.copy2(pdf,base/pdf.name)
        render_meta=preview/'render.json'
        checks['render_backend']=json.loads(render_meta.read_text(encoding='utf-8')).get('backend','unknown') if render_meta.exists() else 'unknown'
        hash_file=base/'reviewed-render-hashes.json'
        if hash_file.exists():
            hashes=json.loads(hash_file.read_text(encoding='utf-8-sig'))
            checks['render_hashes']=[{'page':Path(r['Name']).stem,'matches_reviewed_render':hashlib.sha256((preview/r['Name']).read_bytes()).hexdigest().upper()==r['Hash']} for r in hashes]
            checks['final_render_matches_visually_reviewed']=all(r['matches_reviewed_render'] for r in checks['render_hashes'])
        else:
            checks['final_render_matches_visually_reviewed']=None
        sheet=Image.new('RGB',(992,594),'#e6e0e8');draw=ImageDraw.Draw(sheet)
        for i in range(9):
            im=Image.open(preview/f'{i+1:02}.png').convert('RGB').resize((320,180),Image.Resampling.LANCZOS)
            x=8+(i%3)*328;y=8+(i//3)*196
            sheet.paste(im,(x,y));draw.text((x+3,y+182),f'{i+1:02}',fill='black')
        sheet.save(base/'contact-sheet.png')
    checks['passed']=all(assertions.values())
    (base/'final-checks.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'passed':checks['passed'],'checks':assertions},ensure_ascii=False,indent=2))
    return 0 if checks['passed'] else 1

if __name__=='__main__':
    sys.exit(main())
