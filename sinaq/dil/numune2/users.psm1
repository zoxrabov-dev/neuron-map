using module .\Types.psm1

enum Role { Admin; Guest }

function Get-User {
    [CmdletBinding()]
    [OutputType([pscustomobject])]
    param (
        [Parameter(Position = 0, ValueFromPipeline)] [string[]] $Name,
        [ValidateSet('active', 'blocked')] $State = 'active'
    )
    begin { $db = Open-Database -Path "$PSScriptRoot/users.db" }
    process {
        foreach ($n in $Name) {
            $user = $db.Users | Where-Object { $_.Name -eq $n -and $_.State -eq $State } | Select-Object -First 1
            if (-not $user) { Write-Error "User $n not found"; continue }
            [pscustomobject]@{ Name = $user.Name; Mail = Format-Mail $user.Mail }
        }
    }
    end { $db.Close() }
}

function script:Open-Database {
    param([string]$Path)
    try { return [Database]::Open($Path) }
    catch { throw "db error: $_" }
}

filter Format-Mail { $_.ToLower() }

$text = @"
Hello $(Get-User -Name bob)
"@

Set-Alias gu Get-User
Export-ModuleMember -Function Get-User, Format-Mail -Alias gu
