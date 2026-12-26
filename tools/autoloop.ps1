<#
.SYNOPSIS
  2026 π客松 — Codex 自主持续迭代闭环引擎 (AutoLoop)
  流程: 读 BACKLOG.md / 自主发现优化点 -> Codex 编码 -> 自动构建验收 -> 失败自动修复(最多2次)或 Git 回滚 -> 自动 Commit -> 写 ITERATION_LOG.md
.EXAMPLE
  .\autoloop.ps1 -MaxIterations 30 -CooldownSeconds 20
  .\autoloop.ps1 -DryRun
#>
param(
  [int]$MaxIterations = 25,
  [int]$CooldownSeconds = 20,
  [int]$MaxFixRetries = 2,
  [string]$PrimaryProvider = "OpenAI",
  [string]$FallbackProvider = "relaycore",
  [switch]$DryRun
)

$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

$BacklogFile = Join-Path $Root "BACKLOG.md"
$SpecFile    = Join-Path $Root "SPEC.md"
$LogFile     = Join-Path $Root "ITERATION_LOG.md"
$StopFile    = Join-Path $Root "STOP"
$LastMsgFile = Join-Path $Root ".autoloop_last_msg.txt"

function Write-Banner($text) {
  Write-Host "`n============================================================" -ForegroundColor Cyan
  Write-Host "  $text" -ForegroundColor Cyan
  Write-Host "============================================================" -ForegroundColor Cyan
}

function Append-IterLog($line) {
  $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  Add-Content -Path $LogFile -Value "[$ts] $line" -Encoding UTF8
}

function Has-GitRepo {
  return (Test-Path (Join-Path $Root ".git"))
}

function Get-NextBacklogTask {
  if (-not (Test-Path $BacklogFile)) { return $null }
  $lines = Get-Content -Path $BacklogFile -Encoding UTF8
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match '^\s*-\s*\[\s\]\s*(.+)$') {
      return @{ LineIndex = $i; Text = $Matches[1].Trim() }
    }
  }
  return $null
}

function Mark-BacklogTaskDone($lineIndex) {
  $lines = Get-Content -Path $BacklogFile -Encoding UTF8
  $lines[$lineIndex] = $lines[$lineIndex] -replace '-\s*\[\s\]', '- [x]'
  Set-Content -Path $BacklogFile -Value $lines -Encoding UTF8
}

function Run-VerifyGate {
  $errors = @()

  # 1. Frontend build check (if frontend/package.json exists)
  $fePkg = Join-Path $Root "frontend\package.json"
  if (Test-Path $fePkg) {
    Write-Host "[Gate] Checking frontend build..." -ForegroundColor Yellow
    Push-Location (Join-Path $Root "frontend")
    $out = & pnpm run build 2>&1
    $code = $LASTEXITCODE
    Pop-Location
    if ($code -ne 0) {
      $errors += "FRONTEND BUILD FAILED (exit $code):`n" + (($out | Select-Object -Last 40) -join "`n")
    } else {
      Write-Host "[Gate] Frontend build PASSED." -ForegroundColor Green
    }
  }

  # 2. Backend Python syntax check (if backend/*.py exists)
  $beDir = Join-Path $Root "backend"
  if (Test-Path $beDir) {
    $pyFiles = Get-ChildItem -Path $beDir -Filter "*.py" -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notmatch '\\\.venv\\' }
    if ($pyFiles.Count -gt 0) {
      Write-Host "[Gate] Checking backend Python syntax..." -ForegroundColor Yellow
      foreach ($f in $pyFiles) {
        $out = & python -m py_compile $f.FullName 2>&1
        if ($LASTEXITCODE -ne 0) {
          $errors += "PYTHON SYNTAX ERROR in $($f.Name):`n" + ($out -join "`n")
        }
      }
      if ($errors.Count -eq 0) {
        Write-Host "[Gate] Backend syntax PASSED." -ForegroundColor Green
      }
    }
  }

  return $errors
}

function Invoke-CodexStep($prompt) {
  if ($DryRun) {
    Write-Host "[DryRun] Would run codex exec with prompt:" -ForegroundColor Magenta
    Write-Host $prompt -ForegroundColor DarkGray
    return 0
  }

  $OutputEncoding = [System.Text.Encoding]::UTF8
  [Console]::OutputEncoding = [System.Text.Encoding]::UTF8

  # Try Primary Provider (local CPA 8317) first
  Write-Host "[Codex] Running with provider: $PrimaryProvider" -ForegroundColor Green
  $prompt | & codex exec --approve-for-me --skip-git-repo-check -C $Root -c "model_provider=`"$PrimaryProvider`"" -o $LastMsgFile - | Out-Host
  if ($LASTEXITCODE -eq 0) { return 0 }

  # Fallback to backup relay API if CPA failed / rate-limited
  if ($FallbackProvider -and ($FallbackProvider -ne $PrimaryProvider)) {
    Write-Host "[Codex] Primary provider failed (exit $LASTEXITCODE). Switching to fallback: $FallbackProvider" -ForegroundColor Yellow
    Append-IterLog "WARN: Primary provider '$PrimaryProvider' failed, falling back to '$FallbackProvider'"
    $prompt | & codex exec --approve-for-me --skip-git-repo-check -C $Root -c "model_provider=`"$FallbackProvider`"" -o $LastMsgFile - | Out-Host
    return $LASTEXITCODE
  }
  return $LASTEXITCODE
}

if (-not (Test-Path $LogFile)) {
  Set-Content -Path $LogFile -Value "# AutoLoop 迭代日志`n" -Encoding UTF8
}

Write-Banner "AutoLoop 启动 | 最大轮次: $MaxIterations | 主服务: $PrimaryProvider | 备用: $FallbackProvider"
Write-Host "提示：随时按 Ctrl+C 停止，或在根目录新建名为 STOP 的空文件即可优雅暂停。" -ForegroundColor DarkGray

for ($iter = 1; $iter -le $MaxIterations; $iter++) {
  if (Test-Path $StopFile) {
    Write-Host "`n[STOP] 检测到 STOP 文件，优雅退出迭代循环。" -ForegroundColor Yellow
    Append-IterLog "STOPPED by STOP file at iteration $iter."
    break
  }

  Write-Banner "Iteration $iter / $MaxIterations"

  # Save git safety checkpoint
  $hasGit = Has-GitRepo
  $checkpointSha = $null
  if ($hasGit -and (-not $DryRun)) {
    $checkpointSha = (& git rev-parse HEAD 2>$null)
  }

  $task = Get-NextBacklogTask
  if ($null -ne $task) {
    $mode = "BACKLOG"
    $taskDesc = $task.Text
    Write-Host "[Mode: BACKLOG] 当前任务: $taskDesc" -ForegroundColor White
    $prompt = @"
你是 2026 π客松全自动迭代工程师（第 $iter 轮）。
请严格遵守根目录 AGENTS.md 和 SPEC.md 的所有规范。
参考 ITERATION_LOG.md 最近几条记录了解当前进度。

本轮唯一目标：
$taskDesc

要求：
1. 只做与本轮目标直接相关的改动，保持代码干净、可运行、视觉出彩。
2. 不要破坏已有能跑通的核心主流程，不要引入不需要的登录注册或复杂数据库。
3. 完成后用 2-3 句话简洁总结你改了哪些文件以及效果。
"@
  } else {
    $mode = "AUTOPOLISH"
    $taskDesc = "自主代码审计与体验打磨（第 $iter 轮）"
    Write-Host "[Mode: AUTOPOLISH] BACKLOG 已清空，进入自主优化打磨模式..." -ForegroundColor White
    $prompt = @"
你是 2026 π客松全自动产品打磨工程师（第 $iter 轮）。
BACKLOG.md 中所有基础任务已完成。请先阅读 AGENTS.md、SPEC.md 和 ITERATION_LOG.md，然后审视当前项目代码。

本轮目标：
自主找出【1 个】最能提升评委路演体验的高价值改进点（例如：视觉动效升级、边界报错兜底、加载反馈优化、交互细节抛光、演示数据丰富度），并直接实现它。

要求：
1. 严禁推倒重来或偏离 SPEC.md 的核心范围。
2. 改动必须小而精准、立刻见效且不破坏构建。
3. 完成后用 2-3 句话说明你发现的问题与具体优化。
"@
  }

  $exitCode = Invoke-CodexStep $prompt
  if ($exitCode -ne 0) {
    Write-Host "[Error] Codex 执行失败 (exit $exitCode)，等待 $CooldownSeconds 秒后继续下一轮..." -ForegroundColor Red
    Append-IterLog "Iter $iter [$mode] FAILED (codex exit $exitCode): $taskDesc"
    Start-Sleep -Seconds $CooldownSeconds
    continue
  }

  # Verification Gate + Auto-Fix loop
  $passed = $true
  if (-not $DryRun) {
    for ($fixTry = 0; $fixTry -le $MaxFixRetries; $fixTry++) {
      $gateErrors = Run-VerifyGate
      if ($gateErrors.Count -eq 0) {
        $passed = $true
        break
      }
      $passed = $false
      if ($fixTry -lt $MaxFixRetries) {
        Write-Host "[AutoFix] 验收未通过，触发自动修复 ($($fixTry + 1)/$MaxFixRetries)..." -ForegroundColor Yellow
        $errText = $gateErrors -join "`n`n"
        $fixPrompt = @"
上一轮迭代代码未通过自动构建验收，请立即修复以下错误（不要删除核心功能）：

$errText
"@
        Invoke-CodexStep $fixPrompt | Out-Null
      }
    }
  }

  if ($passed) {
    if ($mode -eq "BACKLOG" -and (-not $DryRun)) {
      Mark-BacklogTaskDone $task.LineIndex
    }
    $summary = if (Test-Path $LastMsgFile) { ((Get-Content $LastMsgFile -Raw -Encoding UTF8) -replace '\r?\n', ' ').Trim() } else { "Done" }
    if ($summary.Length -gt 220) { $summary = $summary.Substring(0, 220) + "..." }
    Append-IterLog "Iter $iter [$mode] PASS: $taskDesc | $summary"

    if ($hasGit -and (-not $DryRun)) {
      & git add -A
      & git commit -m "autoloop(iter-$iter): $taskDesc" 2>$null | Out-Null
      Write-Host "[Git] 已自动提交存档: autoloop(iter-$iter)" -ForegroundColor Green
    }
  } else {
    Write-Host "[Rollback] 自动修复仍未通过，正在回滚到本轮开始前的稳定版本！" -ForegroundColor Red
    Append-IterLog "Iter $iter [$mode] ROLLBACK (verify failed): $taskDesc"
    if ($hasGit -and $checkpointSha -and (-not $DryRun)) {
      & git reset --hard $checkpointSha | Out-Null
      & git clean -fd | Out-Null
    }
  }

  if ($iter -lt $MaxIterations) {
    Write-Host "`n[Cooldown] 休息 $CooldownSeconds 秒后进入下一轮迭代..." -ForegroundColor DarkGray
    Start-Sleep -Seconds $CooldownSeconds
  }
}

Write-Banner "AutoLoop 运行结束"
