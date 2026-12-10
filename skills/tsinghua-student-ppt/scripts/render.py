"""Render the actual saved PPTX using PowerPoint or isolated LibreOffice."""
import argparse
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

def powerpoint(pptx, out):
    shell = shutil.which('powershell') or shutil.which('pwsh')
    if not shell:
        raise RuntimeError('PowerPoint rendering requires Windows PowerShell')
    env = os.environ.copy()
    env.update(THU_PPT_SOURCE=str(pptx), THU_PPT_RENDER=str(out))
    code = r'''
$ErrorActionPreference = 'Stop'
$app = New-Object -ComObject PowerPoint.Application
$pres = $null
try {
    $pres = $app.Presentations.Open($env:THU_PPT_SOURCE, $true, $false, $false)
    $pages = @()
    for ($i = 1; $i -le $pres.Slides.Count; $i++) {
        $name = '{0:d2}.png' -f $i
        $pres.Slides.Item($i).Export((Join-Path $env:THU_PPT_RENDER $name), 'PNG', 1600, 900)
        $pages += $name
    }
    $pdfName = [IO.Path]::GetFileNameWithoutExtension($env:THU_PPT_SOURCE) + '.pdf'
    $pres.SaveAs((Join-Path $env:THU_PPT_RENDER $pdfName), 32)
    ConvertTo-Json -InputObject @($pages) -Compress
} finally {
    if ($null -ne $pres) { $pres.Close() }
}
'''
    proc = subprocess.run([shell, '-NoProfile', '-NonInteractive', '-Command', code],
                          env=env, capture_output=True, text=True, timeout=180)
    if proc.returncode:
        raise RuntimeError(proc.stderr.strip())
    pages = json.loads(proc.stdout.strip())
    return pages if isinstance(pages, list) else [pages]

def libreoffice(pptx, out):
    import fitz
    soffice = shutil.which('soffice') or shutil.which('libreoffice')
    if not soffice:
        raise RuntimeError('LibreOffice/soffice was not found on PATH')
    with tempfile.TemporaryDirectory(prefix='tsinghua-ppt-lo-') as profile:
        subprocess.run([soffice, f'-env:UserInstallation={Path(profile).as_uri()}', '--headless',
                        '--convert-to', 'pdf', '--outdir', str(out), str(pptx)], check=True, timeout=120,
                       capture_output=True, text=True)
    pdf = out / (pptx.stem + '.pdf')
    if not pdf.is_file():
        raise RuntimeError('LibreOffice returned without producing a PDF')
    pages = []
    with fitz.open(pdf) as doc:
        for i, page in enumerate(doc, 1):
            file = out / f'{i:02}.png'
            page.get_pixmap(matrix=fitz.Matrix(1600 / page.rect.width, 1600 / page.rect.width), alpha=False).save(file)
            pages.append(file.name)
    return pages

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('pptx', type=Path)
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--backend', choices=['powerpoint','libreoffice'], required=True)
    a = p.parse_args()
    pptx, out = a.pptx.resolve(), a.out.resolve()
    if not pptx.is_file():
        raise FileNotFoundError(pptx)
    out.mkdir(parents=True, exist_ok=True)
    pages = globals()[a.backend](pptx, out)
    (out / 'render.json').write_text(json.dumps({'source':str(pptx),'backend':a.backend,'pages':pages},indent=2),encoding='utf-8')
    print(f'Rendered {len(pages)} slides using {a.backend}: {out}')

if __name__ == '__main__':
    main()
