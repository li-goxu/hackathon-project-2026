<#
.SYNOPSIS
  2026 π客松 — 持续侦察与创意晋升环 (ScoutLoop)
  特性:
    1. 侦察本身无长冷却，持续搜集相关项目/新闻/竞品/交互细节并沉淀到 IDEAS_INBOX.md
    2. 独立的「高分晋升冷却」(默认 90 分钟最多自动晋升 1 条进 BACKLOG.md)，防止冲爆施工队列
    3. Codex 侦察进程以 read-only 沙盒运行，绝不直接改代码，避免与 autoloop.ps1 冲突
    4. 过了 FreezeTime (默认 12/27 08:00) 自动禁止新功能，转为只输出「体验优化/路演增强」任务
    5. 主服务 CPA (OpenAI) 失败自动切备用中转站 (relaycore)
.EXAMPLE
  .\scout.ps1 -PromoteCooldownMinutes 90 -MinScore 8.5
  .\scout.ps1 -DryRun
#>
param(
  [int]$MaxRounds = 200,
  [int]$LoopPauseSeconds = 15,
  [int]$PromoteCooldownMinutes = 90,
  [double]$MinScore = 8.5,
  [int]$MaxOpenBacklog = 4,
  [string]$FreezeTime = "2026-12-27 08:00:00",
  [string]$PrimaryProvider = "OpenAI",
  [string]$FallbackProvider = "relaycore",
  [switch]$DryRun
)

$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

$BacklogFile   = Join-Path $Root "BACKLOG.md"
$InboxFile     = Join-Path $Root "IDEAS_INBOX.md"
$StopFile      = Join-Path $Root "STOP"
$StopScoutFile = Join-Path $Root "STOP_SCOUT"
$LastOutFile   = Join-Path $Root ".scout_last_msg.txt"

$FreezeDt = [datetime]::Parse($FreezeTime)
$LastPromoteTime = [datetime]::MinValue

function Write-Banner($text) {
  Write-Host "`n------------------------------------------------------------" -ForegroundColor Magenta
  Write-Host "  $text" -ForegroundColor Magenta
  Write-Host "------------------------------------------------------------" -ForegroundColor Magenta
}

function Get-OpenBacklogCount {
  if (-not (Test-Path $BacklogFile)) { return 0 }
  $lines = Get-Content -Path $BacklogFile -Encoding UTF8
  return ($lines | Where-Object { $_ -match '^\s*-\s*\[\s\]\s*' }).Count
}

function Invoke-ScoutCodex($prompt) {
  if ($DryRun) {
    Write-Host "[DryRun] Would run read-only Codex scout." -ForegroundColor Cyan
    $mockJson = '{"title":"一键演示模式与流式打字动效","category":"polish","score":8.8,"source":"行业标杆 Demo 对比","comparison":"当前项目缺少现场防翻车的一键预设输入与结果流式动效","backlog_task":"在前端增加一键填入高光示例按钮，并为 AI 返回结果加上流畅的渐进展示动效"}'
    Set-Content -Path $LastOutFile -Value $mockJson -Encoding UTF8
    return 0
  }

  Write-Host "[Scout] Running read-only Codex via $PrimaryProvider..." -ForegroundColor Green
  & codex exec -s read-only --skip-git-repo-check -C $Root -c "model_provider=`"$PrimaryProvider`"" -o $LastOutFile $prompt
  if ($LASTEXITCODE -eq 0) { return 0 }

  if ($FallbackProvider -and ($FallbackProvider -ne $PrimaryProvider)) {
    Write-Host "[Scout] Primary failed (exit $LASTEXITCODE), switching to $FallbackProvider..." -ForegroundColor Yellow
    & codex exec -s read-only --skip-git-repo-check -C $Root -c "model_provider=`"$FallbackProvider`"" -o $LastOutFile $prompt
    return $LASTEXITCODE
  }
  return $LASTEXITCODE
}

function Parse-ScoutJson($rawText) {
  if (-not $rawText) { return $null }
  # Extract JSON block if wrapped in markdown fences or prose
  $cleaned = $rawText.Trim()
  if ($cleaned -match '(?s)\{.*\}') {
    $jsonStr = $Matches[0]
    try {
      return ($jsonStr | ConvertFrom-Json)
    } catch {
      return $null
    }
  }
  return $null
}

Write-Banner "ScoutLoop 启动 | 晋升冷却: ${PromoteCooldownMinutes}分钟 | 阈值: >=$MinScore | 封版锁: $FreezeTime"
Write-Host "提示：按 Ctrl+C 停止，或新建 STOP / STOP_SCOUT 文件优雅退出。" -ForegroundColor DarkGray

for ($round = 1; $round -le $MaxRounds; $round++) {
  if ((Test-Path $StopFile) -or (Test-Path $StopScoutFile)) {
    Write-Host "`n[STOP] 检测到停止文件，侦察环优雅退出。" -ForegroundColor Yellow
    break
  }

  $now = Get-Date
  $isFrozen = ($now -ge $FreezeDt)
  $phaseLabel = if ($isFrozen) { "POST-FREEZE (仅优化与路演抛光)" } else { "ACTIVE (创意发现 + 体验优化)" }

  Write-Banner "Scout Round $round | $phaseLabel"

  if ($isFrozen) {
    $phaseRule = "当前已进入【封版后期】：严禁提出任何新增大功能！只允许寻找【视觉抛光、边界容错、加载反馈、演示丝滑度、路演对比亮点】类的极小高价值优化。"
  } else {
    $phaseRule = "当前处于【开发迭代期】：本届黑客松主题为【我爱你】（广义的爱：不仅限于恋爱，还包括友情、亲情、自我关怀、校园记忆、城市的山和水、人与万物的情感连接）。请联网搜索相关的最新开源项目、热门产品、黑客松获奖创意、数字人文/声音地图/情感互动网页或前沿交互细节，与当前项目横向对比，提炼 1 个当前项目没有、且能在 30 分钟内单轮落地的高光创意或体验优化。"
  }

  $prompt = @"
你是 2026 π客松「持续侦察与产品策略 Agent」（只读模式，不要修改任何文件）。
请先阅读根目录的 SPEC.md、BACKLOG.md、IDEAS_INBOX.md 和 ITERATION_LOG.md，快速了解当前项目已经做了什么、排了什么任务、之前已经提过什么点子（严禁重复之前提过的点子！）。

$phaseRule

请务必只输出一个合法 JSON 对象（不要输出多余解释），字段严格如下：
{
  "title": "简短标题（15字以内）",
  "category": "feature 或 polish（封版后期必须是 polish）",
  "score": 8.6,
  "source": "你参考的外部产品/项目/新闻/黑客松案例名称或来源",
  "comparison": "一句话横向对比：竞品好在哪里、我们当前缺什么、加上后对评委的冲击力",
  "backlog_task": "可直接写进 BACKLOG.md 的一条具体、可执行、单轮可完成的任务描述"
}
"@

  $code = Invoke-ScoutCodex $prompt
  if ($code -ne 0) {
    Write-Host "[Scout] 本轮执行失败 (exit $code)，${LoopPauseSeconds} 秒后继续..." -ForegroundColor Red
    Start-Sleep -Seconds $LoopPauseSeconds
    continue
  }

  $raw = if (Test-Path $LastOutFile) { Get-Content -Path $LastOutFile -Raw -Encoding UTF8 } else { "" }
  $idea = Parse-ScoutJson $raw

  if ($null -eq $idea) {
    Write-Host "[Scout] 未能解析出合法 JSON，跳过本轮。" -ForegroundColor Yellow
    Start-Sleep -Seconds $LoopPauseSeconds
    continue
  }

  $score = [double]$idea.score
  $cat   = if ($idea.category) { "$($idea.category)".ToLower() } else { "polish" }
  $ts    = Get-Date -Format "MM-dd HH:mm"

  # Check promotion eligibility
  $minsSincePromote = if ($LastPromoteTime -eq [datetime]::MinValue) { 99999 } else { ((Get-Date) - $LastPromoteTime).TotalMinutes }
  $openCount = Get-OpenBacklogCount
  $promoted = $false
  $skipReason = ""

  if ($isFrozen -and $cat -eq "feature") {
    $skipReason = "已过封版时间，禁止晋升新功能"
  } elseif ($score -lt $MinScore) {
    $skipReason = "评分 $score < 阈值 $MinScore"
  } elseif ($minsSincePromote -lt $PromoteCooldownMinutes) {
    $remain = [math]::Ceiling($PromoteCooldownMinutes - $minsSincePromote)
    $skipReason = "晋升冷却中（剩余约 ${remain} 分钟）"
  } elseif ($openCount -ge $MaxOpenBacklog) {
    $skipReason = "BACKLOG 待办已有 $openCount 条（上限 $MaxOpenBacklog）"
  } else {
    $promoted = $true
  }

  $statusTag = if ($promoted) { "✅ 已自动晋升至 BACKLOG" } else { "📥 仅收入候选池（$skipReason）" }

  # Write record to IDEAS_INBOX.md
  $entry = @"

### [$ts] $($idea.title) | 评分: $score | 类型: $cat | $statusTag
- **参考来源**：$($idea.source)
- **横向对比**：$($idea.comparison)
- **建议任务**：$($idea.backlog_task)
"@
  if (-not $DryRun) {
    Add-Content -Path $InboxFile -Value $entry -Encoding UTF8
  }

  Write-Host "[Scout] 发现: $($idea.title) | 分数: $score | $statusTag" -ForegroundColor Cyan

  if ($promoted) {
    $tag = if ($isFrozen) { "[Scout-Polish]" } else { "[Scout-$cat]" }
    $taskLine = "- [ ] $tag $($idea.backlog_task)"
    if (-not $DryRun) {
      Add-Content -Path $BacklogFile -Value "`n$taskLine" -Encoding UTF8
    }
    $LastPromoteTime = Get-Date
    Write-Host "[Promote] 已写入 BACKLOG.md: $taskLine" -ForegroundColor Green
  }

  if ($round -lt $MaxRounds) {
    Start-Sleep -Seconds $LoopPauseSeconds
  }
}

Write-Banner "ScoutLoop 运行结束"
