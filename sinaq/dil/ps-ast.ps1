# Windows-un öz oxuyucusu (AST) ilə funksiya və əmrləri çıxarır: müstəqil həqiqət. Heç nə işə salınmır, yalnız oxunur.
param([string]$Cixis, [int]$Say = 120)
$f = Get-ChildItem "$env:windir\System32\WindowsPowerShell\v1.0\Modules" -Recurse -Include *.psm1, *.ps1 -ErrorAction SilentlyContinue | Where-Object { $_.Length -gt 1500 -and $_.Length -lt 400000 } | Select-Object -First $Say
$r = foreach ($x in $f) { $t = $null; $e = $null; $a = [System.Management.Automation.Language.Parser]::ParseFile($x.FullName, [ref]$t, [ref]$e); if ($e.Count) { continue }
  $fn = $a.FindAll({ param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] }, $true) | ForEach-Object { "$($_.Name)|$($_.Extent.StartLineNumber)|$($_.Extent.EndLineNumber)" }
  $c = $a.FindAll({ param($n) $n -is [System.Management.Automation.Language.CommandAst] }, $true) | ForEach-Object { $z = $_.GetCommandName(); if ($z) { "$z|$($_.Extent.StartLineNumber)" } }
  [pscustomobject]@{ yol = $x.FullName; fn = @($fn); c = @($c) } }
[IO.File]::WriteAllText($Cixis, (ConvertTo-Json @($r) -Depth 4 -Compress), (New-Object Text.UTF8Encoding $false))
"$(@($r).Count) fayl"
