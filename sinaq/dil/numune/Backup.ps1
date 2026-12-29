<#
.SYNOPSIS
 Ehtiyat nüsxə
#>
param([string]$Target = "D:\backup", [switch]$Force)

. "$PSScriptRoot\lib\common.ps1"
Import-Module .\modules\Notify.psm1

$MaxCopies = 3
$script:Total = 0

# nüsxə çıxarır
function New-Backup {
    param(
        [Parameter(Mandatory = $true)][string]$Name,
        [int]$Keep = 5
    )
    $items = Get-ChildItem -Path $Name -Recurse
    foreach ($file in $items) {
        Copy-Item $file.FullName -Destination (Join-Path $Target $file.Name)
        $script:Total += $file.Length
    }
    if ($Keep -gt $MaxCopies) {
        Remove-OldBackup -Keep $Keep
    }
    Send-Notice "Nüsxə hazırdır: $Name ($($items.Count))"
    return @{ Name = $Name; Size = $script:Total }
}

function Remove-OldBackup($Keep) {
    $rows = [Report]::Load("report.json")
    $rows.Prune($Keep)
    git status --short
}

class Report {
    [string]$Path
    [void] Save([string]$Text) { $this.Path = $Text }
}

New-Backup -Name "C:\data" -Keep 2
$r = [Report]::new()
$r.Save($env:BACKUP_NAME)
