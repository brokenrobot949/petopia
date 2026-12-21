# Dev-only. Has Windows' own speech recognition listen to the takes made by "record-voice.mjs --audition" and says,
# for each line, which way was heard correctly and with the most confidence.
#   powershell -ExecutionPolicy Bypass -File tools/listen.ps1 <folder> [-Part 0 -Of 1]
param([string]$Dir, [int]$Part = 0, [int]$Of = 1)
Add-Type -AssemblyName System.Speech
$list = Get-Content (Join-Path $Dir 'list.json') -Raw -Encoding UTF8 | ConvertFrom-Json
function Get-Plain($t) { (($t -replace [char]0x2019, "'") -replace '[!?.,-]', ' ' -replace '\s+', ' ').Trim().ToLower() }
$choices = New-Object System.Speech.Recognition.Choices
$choices.Add([string[]]($list.lines | ForEach-Object { Get-Plain $_ } | Sort-Object -Unique))
$builder = New-Object System.Speech.Recognition.GrammarBuilder
$builder.Culture = [System.Globalization.CultureInfo]'en-US'
$builder.Append($choices)
$ear = New-Object System.Speech.Recognition.SpeechRecognitionEngine ([System.Globalization.CultureInfo]'en-US')
$ear.LoadGrammar((New-Object System.Speech.Recognition.Grammar $builder))
$names = @($list.tries | ForEach-Object { $_.line } | Select-Object -Unique)
for ($n = $Part; $n -lt $names.Count; $n += $Of) {
  $heard = foreach ($t in $list.tries | Where-Object { $_.line -eq $names[$n] }) {
    $ear.SetInputToWaveFile((Join-Path $Dir $t.file))
    $r = $ear.Recognize()
    if ($r -and $r.Text -eq (Get-Plain $t.line)) { [pscustomobject]@{ way = $t.way; sure = $r.Confidence } }
  }
  $best = $heard | Sort-Object sure -Descending
  "$($names[$n])`t$(if ($best) { ($best | ForEach-Object { "$($_.way) $($_.sure.ToString('0.00'))" }) -join ', ' } else { 'none' })"
}
$ear.Dispose()
