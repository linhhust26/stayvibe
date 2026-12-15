[CmdletBinding()]
param(
    [Parameter(Mandatory)] [string] $JMeter,
    [Parameter(Mandatory)] [string] $OutputDirectory,
    [Parameter(Mandatory)] [ValidateSet('single','scaled')] [string] $Topology,
    [Parameter(Mandatory)] [int] $RoomTypeId,
    [Parameter(Mandatory)] [datetime] $Arrival,
    [int[]] $Users = @(10, 50, 100),
    [uri] $BaseUri = 'http://localhost:33000',
    [int] $Ramp = 4,
    [int] $Duration = 20,
    [int] $PauseMs = 250
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if (-not $env:STAYVIBE_JMETER_TOKEN) { throw 'Set STAYVIBE_JMETER_TOKEN for an isolated CUSTOMER account' }
$destination = New-Item -Path $OutputDirectory -ItemType Directory -Force
$plan = Join-Path $PSScriptRoot 'booking-write.jmx'
for ($index = 0; $index -lt $Users.Count; $index++) {
    $usersInRun = $Users[$index]
    $start = $Arrival.AddDays($index * 2)
    $end = $start.AddDays(1)
    $prefix = Join-Path $destination.FullName "booking-$Topology-$usersInRun"
    if ((Test-Path -LiteralPath "$prefix.jtl") -or (Test-Path -LiteralPath "$prefix-html")) {
        throw "Results already exist. Choose a new output directory."
    }
    $arguments = @(
        '-n','-t',$plan,"-Jhost=$($BaseUri.Host)","-Jport=$($BaseUri.Port)","-Jprotocol=$($BaseUri.Scheme)",
        "-Jusers=$usersInRun","-Jramp=$Ramp","-Jduration=$Duration","-Jpause_ms=$PauseMs",
        "-Jroom_type_id=$RoomTypeId","-Jarrival=$($start.ToString('yyyy-MM-dd'))","-Jdeparture=$($end.ToString('yyyy-MM-dd'))",
        '-l',"$prefix.jtl",'-e','-o',"$prefix-html",'-j',"$prefix.log"
    )
    & $JMeter @arguments
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath "$prefix.jtl")) {
        throw "JMeter failed at $Topology / $usersInRun users"
    }
}
