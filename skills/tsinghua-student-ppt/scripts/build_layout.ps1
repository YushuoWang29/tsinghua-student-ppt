param([Parameter(Mandatory=$true)][string]$Spec,[Parameter(Mandatory=$true)][string]$Bindings,[Parameter(Mandatory=$true)][string]$Out)
# Creates a new presentation. No source-deck parameter, Duplicate, Copy or Paste.
# Only declarative geometry/styles, text bindings and raw media are read.
$ErrorActionPreference='Stop'
$layout=Get-Content -LiteralPath $Spec -Raw -Encoding utf8|ConvertFrom-Json
$content=Get-Content -LiteralPath $Bindings -Raw -Encoding utf8|ConvertFrom-Json
$bindingRoot=[IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($Bindings))
$outputFile=[IO.Path]::GetFullPath($Out)
[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($outputFile))|Out-Null
if($layout.schema -ne 'thu.page-layout/1'){throw 'Unsupported specification'}
if($layout.id -ne $content.layout){throw 'Binding does not match layout'}
function ColorValue([string]$hex){return [Convert]::ToInt32($hex.Substring(0,2),16)+256*[Convert]::ToInt32($hex.Substring(2,2),16)+65536*[Convert]::ToInt32($hex.Substring(4,2),16)}
function FileSHA([string]$path){
 $stream=[IO.File]::OpenRead([IO.Path]::GetFullPath($path));$hasher=[Security.Cryptography.SHA256]::Create()
 try{return [BitConverter]::ToString($hasher.ComputeHash($stream)).Replace('-','')}finally{$stream.Dispose();$hasher.Dispose()}
}
function Set-Font($font,$style){
 $renderName=$style.name;$renderEA=$style.eastAsian
 if($style.renderName){$renderName=$style.renderName;$renderEA=$style.renderName}
 $font.Name=$renderName
 if([string]::IsNullOrEmpty($renderEA)){$font.NameFarEast=$renderName}else{$font.NameFarEast=$renderEA}
 $font.Size=[single]$style.size
 $font.Bold=[int]$style.bold;$font.Italic=[int]$style.italic;$font.Underline=[int]$style.underline
 $font.Color.RGB=(ColorValue $style.color)
}
$app=New-Object -ComObject PowerPoint.Application
$app.AutomationSecurity=3
$pres=$null
$receipt=@{layout=$layout.id;sourcePresentationOpened=$false;createdFromBlank=$true;objects=@();specSHA256=(FileSHA $Spec);bindingsSHA256=(FileSHA $Bindings)}
try{
 $pres=$app.Presentations.Add($false)
 $pres.PageSetup.SlideWidth=[single]$layout.canvas.width
 $pres.PageSetup.SlideHeight=[single]$layout.canvas.height
 $slide=$pres.Slides.Add(1,12)
 $slide.DisplayMasterShapes=0;$slide.FollowMasterBackground=0
 $slide.Background.Fill.Solid();$slide.Background.Fill.ForeColor.RGB=(ColorValue $layout.background)
 foreach($o in $layout.objects){
  if($o.pathBinding){
   $data=$content.paths.($o.pathBinding)
   if($null -eq $data -or $null -eq $data.paths){throw ('Missing data geometry '+$o.pathBinding)}
   foreach($key in @('x','y','w','h')){$o.$key=$data.$key}
  }
  $shape=$null
  switch($o.kind){
   'connector' {$shape=$slide.Shapes.AddShape(1,[single]$o.x,[single]$o.y,[single][math]::Max(0.01,$o.w),[single][math]::Max(0.01,$o.h))}
   'shape' {$shape=$slide.Shapes.AddShape([int]$o.autoShapeType,[single]$o.x,[single]$o.y,[single]$o.w,[single]$o.h)}
   'path' {$shape=$slide.Shapes.AddShape(1,[single]$o.x,[single]$o.y,[single]$o.w,[single]$o.h)}
   'text' {$shape=$slide.Shapes.AddTextbox([int]$o.textFrame.orientation,[single]$o.x,[single]$o.y,[single]$o.w,[single]$o.h)}
   'image' {
    $asset=$content.images.($o.binding)
    if($null -eq $asset){throw ('Missing image binding '+$o.binding)}
    if([IO.Path]::IsPathRooted($asset.path)){$assetPath=[IO.Path]::GetFullPath($asset.path)}else{$assetPath=[IO.Path]::GetFullPath((Join-Path $bindingRoot $asset.path))}
    if((FileSHA $assetPath).ToLower() -ne $asset.sha256.ToLower()){throw ('Image hash mismatch '+$o.binding)}
    $shape=$slide.Shapes.AddPicture($assetPath,0,-1,[single]$o.x,[single]$o.y,[single]$o.w,[single]$o.h)
    $c=$o.crop
    if(($c.l+$c.r+$c.t+$c.b) -ne 0){
     $pc=$shape.PictureFormat.Crop
     $pc.ShapeWidth=[single]$o.w;$pc.ShapeHeight=[single]$o.h
     $pc.PictureWidth=[single]($o.w/(1-$c.l-$c.r));$pc.PictureHeight=[single]($o.h/(1-$c.t-$c.b))
     $pc.PictureOffsetX=[single](($c.r-$c.l)*$pc.PictureWidth/2)
     $pc.PictureOffsetY=[single](($c.b-$c.t)*$pc.PictureHeight/2)
    }
   }
   default {throw ('Unsupported object kind '+$o.kind)}
  }
  $shape.Name=$o.id
  if($o.kind -eq 'shape' -and $null -ne $o.adjustments){
   for($i=0;$i -lt $o.adjustments.Count;$i++){$shape.Adjustments.Item($i+1)=[single]$o.adjustments[$i]}
  }
  if($o.kind -eq "connector"){$shape.Fill.Visible=0}elseif($o.fill.visible){$shape.Fill.Visible=-1;$shape.Fill.Solid();$shape.Fill.ForeColor.RGB=(ColorValue $o.fill.fore);$shape.Fill.Transparency=[single][Math]::Max(0.0,[double]$o.fill.transparency)}else{$shape.Fill.Visible=0}
  if($o.line.visible){$shape.Line.Visible=-1;$shape.Line.ForeColor.RGB=(ColorValue $o.line.fore);$shape.Line.Weight=[single]$o.line.weight;$shape.Line.Transparency=[single]$o.line.transparency;$shape.Line.DashStyle=[int]$o.line.dashStyle}else{$shape.Line.Visible=0}
  $shape.Shadow.Visible=0
  if($o.shadow.visible -and $o.shadow.style -gt 0){
   $shape.Shadow.Visible=-1;$shape.Shadow.Style=[int]$o.shadow.style
   $shape.Shadow.ForeColor.RGB=(ColorValue $o.shadow.fore)
   $shape.Shadow.Blur=[single]$o.shadow.blur;$shape.Shadow.Size=[single]$o.shadow.size
   $shape.Shadow.OffsetX=[single]$o.shadow.offsetX;$shape.Shadow.OffsetY=[single]$o.shadow.offsetY
   $shape.Shadow.Transparency=[single]$o.shadow.transparency
  }
  if($o.kind -eq 'text'){
   $b=$content.text.($o.binding)
   if($b.runs.Count -ne $o.runStyles.Count){throw ('Rich text run count mismatch '+$o.id)}
   $tf=$shape.TextFrame;$tf2=$shape.TextFrame2
   $tf2.AutoSize=0;$tf.AutoSize=0
   $tf.MarginLeft=[single]$o.textFrame.left;$tf.MarginRight=[single]$o.textFrame.right
   $tf.MarginTop=[single]$o.textFrame.top;$tf.MarginBottom=[single]$o.textFrame.bottom
   $tf.WordWrap=[int]$o.textFrame.wordWrap;$tf.VerticalAnchor=[int]$o.textFrame.verticalAnchor
   $tf.TextRange.Text=($b.runs -join '')
   $tr=$tf.TextRange
   Set-Font $tr.Font $layout.styles.($o.runStyles[0])
   $pos=1
   for($i=0;$i -lt $b.runs.Count;$i++){
    $str=[string]$b.runs[$i]
    if($str.Length -gt 0){
     $style=$layout.styles.($o.runStyles[$i]);Set-Font $tr.Characters($pos,$str.Length).Font $style
     if($null -ne $style.language -and $style.language -gt 0 -and $style.language -lt 65536){$tr.Characters($pos,$str.Length).LanguageID=[int]$style.language}
     $font2=$tf2.TextRange.Characters($pos,$str.Length).Font
     $font2.Spacing=[single]$style.spacing;$font2.Kerning=[single]$style.kerning
    }
    $pos += $str.Length
   }
   if($tr.Paragraphs().Count -ne $o.paragraphs.Count){throw ('Paragraph count mismatch '+$o.id+': '+$tr.Paragraphs().Count+' != '+$o.paragraphs.Count)}
   for($i=0;$i -lt $o.paragraphs.Count;$i++){
    $p=$o.paragraphs[$i];$range=$tr.Paragraphs($i+1);$pf=$range.ParagraphFormat
    $range.IndentLevel=[int]$p.indentLevel
    $pf.Alignment=[int]$p.alignment;$pf.BaseLineAlignment=[int]$p.baselineAlignment
    $pf.LineRuleWithin=[int]$p.lineRuleWithin;$pf.SpaceWithin=[single]$p.spaceWithin
    $pf.LineRuleBefore=[int]$p.lineRuleBefore;$pf.SpaceBefore=[single]$p.spaceBefore
    $pf.LineRuleAfter=[int]$p.lineRuleAfter;$pf.SpaceAfter=[single]$p.spaceAfter
    $pf.Bullet.Visible=[int]$p.bullet.visible
    if($p.bullet.visible -eq -1){$pf.Bullet.Character=[int]$p.bullet.character;$pf.Bullet.RelativeSize=[single]$p.bullet.relativeSize;$pf.Bullet.UseTextFont=[int]$p.bullet.useTextFont;$pf.Bullet.Font.Name=$p.bullet.font}
    $pf2=$tf2.TextRange.Paragraphs($i+1).ParagraphFormat
    $pf2.LeftIndent=[single]$p.leftIndent;$pf2.FirstLineIndent=[single]$p.firstLineIndent;$pf2.RightIndent=[single]$p.rightIndent
   }
  }
  $shape.Rotation=[single]$o.rotation
  if($o.kind -eq 'connector'){$o.w=[math]::Max($o.w,0.01);$o.h=[math]::Max($o.h,0.01)}
  if($o.horizontalFlip -eq -1){$shape.Flip(0)}
  if($o.verticalFlip -eq -1){$shape.Flip(1)}
  $shape.Left=[single]$o.x;$shape.Top=[single]$o.y;$shape.Width=[single]$o.w;$shape.Height=[single]$o.h
  $receipt.objects += @{id=$o.id;kind=$o.kind;x=[double]$shape.Left;y=[double]$shape.Top;w=[double]$shape.Width;h=[double]$shape.Height;z=[int]$shape.ZOrderPosition}
 }
 $pres.SaveAs($outputFile,24)
 if(@($layout.objects|Where-Object {$_.paths -or $_.pathBinding -or $_.gradient -or $_.nativeDetails}).Count -gt 0){
  $pres.Close();$pres=$null
  & python (Join-Path $PSScriptRoot 'finish_layout.py') $outputFile $Spec --bindings $Bindings
  if($LASTEXITCODE -ne 0){throw 'Native path authoring failed'}
  $pres=$app.Presentations.Open($outputFile,$true,$false,$false)
  $slide=$pres.Slides.Item(1)
 }
 $slide.Export([IO.Path]::ChangeExtension($outputFile,'png'),'PNG',1600,900)
 $pres.SaveAs([IO.Path]::ChangeExtension($outputFile,'pdf'),32)
 $receipt|ConvertTo-Json -Depth 15|Set-Content -LiteralPath ([IO.Path]::ChangeExtension($outputFile,'build.json')) -Encoding utf8
 Write-Output ('Rebuilt '+$layout.id+' from specification: '+$receipt.objects.Count+' native objects.')
}finally{if($null -ne $pres){$pres.Close()}}
