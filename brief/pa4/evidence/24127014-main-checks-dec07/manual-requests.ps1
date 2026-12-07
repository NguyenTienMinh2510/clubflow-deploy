param([Parameter(Mandatory=$true)][ValidateSet('R2','R3','R4','R8','S4','S5','S1')][string]$Rule)
# AI-prepared requests. Run one selected rule yourself and read the actual status/body.
# This file does not claim that the student has run it. Supports PowerShell 5.1 and 7.
$ErrorActionPreference='Stop'
$repoRoot=(Resolve-Path (Join-Path $PSScriptRoot '../../../..')).Path
$session=Get-Content (Join-Path $env:LOCALAPPDATA 'clubflow-manual-dec07/session.json') -Raw | ConvertFrom-Json
$base=if($Rule -in @('R8','S4')){$session.confirmedBase}else{$session.openBase}
function Login-Demo([string]$Email,[string]$Password){
 (Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType 'application/json' -Body (@{email=$Email;password=$Password}|ConvertTo-Json)).token
}
function Request([string]$Method,[string]$Path,[string]$Token,$Body=$null){
 $requestArgs=@{Method=$Method;Uri="$base$Path";Headers=@{Authorization="Bearer $Token"};UseBasicParsing=$true}
 $supportsHttpErrors=(Get-Command Invoke-WebRequest).Parameters.ContainsKey('SkipHttpErrorCheck')
 if($supportsHttpErrors){$requestArgs.SkipHttpErrorCheck=$true}
 if($null -ne $Body){$requestArgs.ContentType='application/json';$requestArgs.Body=$Body|ConvertTo-Json -Depth 12}
 try {
  $r=Invoke-WebRequest @requestArgs
  $status=[int]$r.StatusCode
  $content=$r.Content
 } catch {
  # Windows PowerShell throws on HTTP 4xx; display the actual response instead.
  $httpResponse=$_.Exception.Response
  if($supportsHttpErrors -or $null -eq $httpResponse){throw}
  $status=[int]$httpResponse.StatusCode
  $content=$_.ErrorDetails.Message
  if([string]::IsNullOrWhiteSpace($content)){
   $reader=[System.IO.StreamReader]::new($httpResponse.GetResponseStream())
   try {$content=$reader.ReadToEnd()} finally {$reader.Dispose()}
  }
 }
 Write-Host "$Method $Path -> $status"
 $content
}
$executive=Login-Demo 'exec@clubflow.test' 'exec-demo'
$student=Login-Demo 'studenta@clubflow.test' 'studenta-demo'
function Upload-Case([string]$Token,[string]$Windows,[string]$Filename='sample.pdf',[string]$Type='application/pdf'){
 $pdf=Join-Path $repoRoot 'mock/data/cv.pdf'
 # curl reads the field's exact JSON bytes from a file, avoiding native argument quote loss.
 $windowFile=[System.IO.Path]::GetTempFileName()
 try {
  [System.IO.File]::WriteAllText($windowFile,$Windows,[System.Text.UTF8Encoding]::new($false))
  curl.exe --silent --show-error --write-out "`nHTTP %{http_code}`n" -X POST "$base/api/applications" -H "Authorization: Bearer $Token" -F 'campaignId=sab-2026' -F 'positionId=p-content' -F 'email=synthetic@clubflow.test' -F 'phone=0901234511' -F 'statement=Manual synthetic X1 request.' -F "windowIds=<$windowFile" -F "cv=@$pdf;filename=$Filename;type=$Type"
 } finally {
  Remove-Item -LiteralPath $windowFile
 }
}
switch($Rule){
 'R2' { $other=Login-Demo 'studentb@clubflow.test' 'studentb-demo'; Upload-Case $other '["w-0900"]' }
 'R3' { Upload-Case $student '["w-0900","w-0920","w-0940"]' }
 'R4' {
  Write-Host 'Read A01 and A02 before the note update:'
  Request GET '/api/applications/A01' $executive
  Request GET '/api/applications/A02' $executive
  Request PATCH '/api/applications/A01/note' $executive @{note='Anh manual X1 note'}
  Request GET '/api/applications/A01' $executive
  Request GET '/api/applications/A02' $executive
  Write-Host 'Compare A02 and note ownership yourself. This is the note-isolation part, not a new screening transition.'
 }
 'R8' {
  $interviewer=Login-Demo 'int-content@clubflow.test' 'int-content-demo'
  Request GET '/api/interviews/I-A01/assessment' $interviewer
  Request POST '/api/interviews/I-A01/assessment' $interviewer @{comment='Anh manual assessment';scores=@{fit=4};recommendation='pass'}
  Request POST '/api/interviews/I-A01/assessment' $interviewer @{comment='Second submission'}
 }
 'S4' { Request GET '/api/applications/A13' $student }
 'S5' { $other=Login-Demo 'studentb@clubflow.test' 'studentb-demo'; Upload-Case $other '["w-0900","w-0920","w-0940"]' '../../index.js' 'application/octet-stream' }
 'S1' {
  Request GET ('/api/applications?campaignId=sab-2026&q='+[uri]::EscapeDataString("' OR 1=1 --")) $executive
  Request GET ('/api/applications?campaignId=sab-2026&sort='+[uri]::EscapeDataString('name;DROP TABLE applications')) $executive
 }
}
