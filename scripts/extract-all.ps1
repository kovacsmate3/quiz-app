$out='tmp\sheets-text'
New-Item -ItemType Directory -Force -Path $out | Out-Null
Get-ChildItem -Path .\.sheets -Filter *.pdf | ForEach-Object {
  $in = $_.FullName
  $outFile = Join-Path $out ($_.Name + '.txt')
  node node_modules/pdf-parse/bin/cli.mjs text $in -o $outFile
}
Write-Host 'Done'
