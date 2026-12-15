[CmdletBinding()]
param(
    [Parameter(Mandatory)] [string] $JMeter,
    [Parameter(Mandatory)] [string] $OutputDirectory,
    [Parameter(Mandatory)] [ValidateSet('single','scaled')] [string] $Topology,
    [uri] $BaseUri = 'http://localhost:33000',
    [int] $Ramp = 5,
    [int] $Duration = 25,
    [int] $PauseMs = 250
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$catalog = Invoke-RestMethod ([uri]::new($BaseUri, '/api/v1/hotels/featured?limit=1')) -TimeoutSec 20
$slug = $catalog[0].slug
$hotel = Invoke-RestMethod ([uri]::new($BaseUri, "/api/v1/hotels/$slug")) -TimeoutSec 20
$roomTypeId = $hotel.roomTypes[0].id
$today = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTimeOffset]::UtcNow, 'SE Asia Standard Time').Date
$start = $today.AddDays(30).ToString('yyyy-MM-dd')
$end = $today.AddDays(32).ToString('yyyy-MM-dd')
$destination = New-Item -Path $OutputDirectory -ItemType Directory -Force
$plan = Join-Path $PSScriptRoot 'catalog-read.jmx'
foreach ($users in 10,50,100) {
    $prefix = Join-Path $destination.FullName ("catalog-$Topology-$users")
    $results = "$prefix.jtl"
    $report = "$prefix-html"
    if ((Test-Path -LiteralPath $results) -or (Test-Path -LiteralPath $report)) {
        throw "Results already exist for $Topology / $users users. Choose a new output folder."
    }
    $arguments = @(
       '-n','-t',$plan,"-Jhost=$($BaseUri.Host)","-Jport=$($BaseUri.Port)","-Jprotocol=$($BaseUri.Scheme)",
       "-Jusers=$users","-Jramp=$Ramp","-Jduration=$Duration","-Jpause_ms=$PauseMs","-Jslug=$slug",
       "-Jhotel_id=$($hotel.summary.id)","-Jroom_type_id=$roomTypeId","-Jarrival=$start","-Jdeparture=$end",
       '-l',$results,'-e','-o',$report,'-j',"$prefix.log"
    )
    & $JMeter @arguments
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $results)) {
        throw "JMeter failed at $Topology / $users users"
    }
}
