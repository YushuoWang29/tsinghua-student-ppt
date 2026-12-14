param([string]$List,[string]$Out)
$ErrorActionPreference='Stop'
$parts=(Get-Content -LiteralPath $List -Raw -Encoding utf8 | ConvertFrom-Json)
if (Test-Path -LiteralPath $Out) {throw 'Use a fresh target'}
$app=New-Object -ComObject PowerPoint.Application
$app.AutomationSecurity=3
$deck=$null
try {
 $deck=$app.Presentations.Add($false)
 $deck.PageSetup.SlideWidth=1920
 $deck.PageSetup.SlideHeight=1080
 foreach ($entry in $parts) {
  $path=[IO.Path]::GetFullPath($entry.path)
  $receipt=Get-Content -LiteralPath ([IO.Path]::ChangeExtension($path,'build.json')) -Raw -Encoding utf8 | ConvertFrom-Json
  if(!$receipt.createdFromBlank -or $receipt.sourcePresentationOpened){throw 'Invalid input receipt'}
  $n=$deck.Slides.InsertFromFile($path,$deck.Slides.Count,1,1)
  if ($n -ne 1) {throw 'Failed to insert a newly built page'}
  $slide=$deck.Slides.Item($deck.Slides.Count)
  if ($entry.notes) {$slide.NotesPage.Shapes.Placeholders(2).TextFrame.TextRange.Text=[string]$entry.notes}
 }
 $deck.SaveAs($Out,24)
} finally {if ($null -ne $deck) {$deck.Close()}}
