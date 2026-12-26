<#
.SYNOPSIS
  2026 π客松 — 极简快读版持续社交创意侦察环 (ShortScout)
  特性:
    1. 专注「社交/熟人/亲友/校园/城市」真实产品创意（不找游戏、不找苦情公益工具）
    2. 每个点子极度精简：仅输出【一句话定位 + 2~3条核心功能 + 参考产品】，3秒看完一个
    3. 持续写入 IDEAS_SHORT.md，每 3 轮更新极简总榜到 SHORT_RANKING.md
#>
param(
  [int]$DurationMinutes = 60,
  [int]$MaxRounds = 60,
  [int]$LoopPauseSeconds = 10,
  [int]$RankEveryRounds = 3,
  [string]$PrimaryProvider = "OpenAI",
  [string]$FallbackProvider = "relaycore"
)

$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

$InboxFile     = Join-Path $Root "docs\ideas\IDEAS_SHORT.md"
$RankingFile   = Join-Path $Root "docs\ideas\SHORT_RANKING.md"
$StopFile      = Join-Path $Root "STOP"
$StopScoutFile = Join-Path $Root "STOP_SCOUT"
$LastOutFile   = Join-Path $Root ".scout_last_msg.txt"

$EndTime = (Get-Date).AddMinutes($DurationMinutes)

$Angles = @(
  "海外 Z 世代爆火小众熟人社交（参考 Airbuds、Bump、Frenzy、Retro、Cappuccino、Howbout 等），提炼极简日常互动功能",
  "反线上尬聊、促成线下真实见面的社交产品（参考 Partiful、222、The Breakfast、Doubles Social、Beli），提炼低门槛约局/共历功能",
  "小红书/即刻/少数派 2025-2026 爆火的中国年轻人情感、熟人、室友、搭子、亲情轻社交独立产品，提炼高复购核心功能",
  "用声音、音乐、地理位置、照片或共享清单把【我爱你（友情/亲情/爱情/城市/校园）】做成高频日常社交组件的产品",
  "小圈子（2-8人）长期关系沉淀与反算法私密空间（共享黑话、共同记忆、无压力状态同步、温柔边界表达）"
)

function Invoke-ScoutCodex($prompt) {
  $OutputEncoding = [System.Text.Encoding]::UTF8
  [Console]::OutputEncoding = [System.Text.Encoding]::UTF8

  Write-Host "[ShortScout] Calling Codex ($PrimaryProvider)..." -ForegroundColor Green
  $prompt | & codex exec -s read-only --skip-git-repo-check -C $Root -c "model_provider=`"$PrimaryProvider`"" -o $LastOutFile - | Out-Host
  if ($LASTEXITCODE -eq 0) { return 0 }

  if ($FallbackProvider -and ($FallbackProvider -ne $PrimaryProvider)) {
    Write-Host "[ShortScout] Switching to $FallbackProvider..." -ForegroundColor Yellow
    $prompt | & codex exec -s read-only --skip-git-repo-check -C $Root -c "model_provider=`"$FallbackProvider`"" -o $LastOutFile - | Out-Host
    return $LASTEXITCODE
  }
  return $LASTEXITCODE
}

function Parse-ScoutJson($rawText) {
  if (-not $rawText) { return $null }
  if ($rawText.Trim() -match '(?s)\{.*\}') {
    try { return ($Matches[0] | ConvertFrom-Json) } catch { return $null }
  }
  return $null
}

function Run-RankingPass($roundNum) {
  $rankPrompt = @"
请阅读根目录的 IDEAS_SHORT.md，对里面所有社交产品点子做一次极简评估和排名。
要求极度精简，直接输出 Markdown 表格（不要长篇大论）：
# 社交创意极简总榜（第 $roundNum 轮）
| 排名 | 产品名 | 爱的维度 | 总分 | 一句话核心功能 | 淘汰/保留理由 |
只保留 Top 10，外加 3 行以内的「最强推荐」总结。
"@
  $code = Invoke-ScoutCodex $rankPrompt
  if ($code -eq 0 -and (Test-Path $LastOutFile)) {
    $md = Get-Content -Path $LastOutFile -Raw -Encoding UTF8
    if ($md -and $md.Trim().Length -gt 50) {
      $ts = Get-Date -Format "HH:mm:ss"
      Set-Content -Path $RankingFile -Value ("<!-- 更新于 $ts -->`n`n" + $md.Trim()) -Encoding UTF8
      Write-Host "[Ranking] Updated SHORT_RANKING.md" -ForegroundColor Cyan
    }
  }
}

$successRounds = 0
for ($round = 1; $round -le $MaxRounds; $round++) {
  if ((Test-Path $StopFile) -or (Test-Path $StopScoutFile) -or ((Get-Date) -ge $EndTime)) { break }
  $angle = $Angles[($round - 1) % $Angles.Count]

  $prompt = @"
你是顶级消费级社交产品经理（只读模式）。主题：【我爱你】（广义：死党、恋人、家人、校园、城市）。
严格要求：
1. 不要游戏！不要苦情公益/残障/老人打卡工具！不要AI虚拟恋人/情书生成/普通漂流瓶！
2. 先读 IDEAS_SHORT.md 去重，联网参考真实爆火社交产品，提出 1 个极简、新颖、有真实高频使用场景的社交产品点子。
3. 本轮切口：$angle
4. 极其简短！只输出合法 JSON，不要多余文字：
{
  "title": "产品名（8字以内）",
  "dimension": "关系维度（如：死党/情侣/亲友/校园/城市）",
  "ref": "参考的真实产品名（10字以内）",
  "pitch": "一句话说清它干嘛（25字以内）",
  "features": [
    "核心功能1（20字以内）",
    "核心功能2（20字以内）",
    "核心功能3（20字以内）"
  ]
}
"@

  $code = Invoke-ScoutCodex $prompt
  if ($code -ne 0) { Start-Sleep -Seconds $LoopPauseSeconds; continue }
  $raw = if (Test-Path $LastOutFile) { Get-Content -Path $LastOutFile -Raw -Encoding UTF8 } else { "" }
  $idea = Parse-ScoutJson $raw
  if ($null -eq $idea) { Start-Sleep -Seconds $LoopPauseSeconds; continue }

  $successRounds++
  $ts = Get-Date -Format "HH:mm"
  $feats = ($idea.features | ForEach-Object { "  - $_" }) -join "`n"
  $entry = @"

### [$ts] $($idea.title)（$($idea.dimension)｜参考：$($idea.ref)）
- **定位**：$($idea.pitch)
- **核心功能**：
$feats
"@
  Add-Content -Path $InboxFile -Value $entry -Encoding UTF8
  Write-Host "[ShortScout] +1 -> $($idea.title)" -ForegroundColor Green

  if (($successRounds % $RankEveryRounds) -eq 0) {
    Run-RankingPass $round
  }
  Start-Sleep -Seconds $LoopPauseSeconds
}
