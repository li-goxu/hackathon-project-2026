<#
.SYNOPSIS
  凌晨定时唤醒并续跑指定 Codex 对话（适配 CPA Plus 号池刷新）
  - 零 Antigravity 额度消耗
  - 防 Windows 自动休眠（需插电且不合盖）
  - 额度未刷新/429 时自动每 5 分钟重试，直到跑通
  - 支持多轮续跑，到截止时间自动收工

.EXAMPLE
  # 默认：等到 04:05 开始续跑刚才的 Codex 桌面版对话，最多 5 轮，最晚 08:30 停止
  powershell -ExecutionPolicy Bypass -File E:\黑客松\tools\codex-night-resume.ps1

  # 立刻试跑校验（不真正调用 Codex）
  powershell -ExecutionPolicy Bypass -File E:\黑客松\tools\codex-night-resume.ps1 -DryRun

  # 自定义时间与轮数
  powershell -ExecutionPolicy Bypass -File E:\黑客松\tools\codex-night-resume.ps1 -StartTime "04:15" -MaxRounds 6 -StopTime "09:00"
#>
param(
  [string]$SessionId = "01a2ad87-9466-7983-920a-1ea4a21930c8",
  [string]$StartTime = "04:05",
  [string]$StopTime = "08:30",
  [int]$MaxRounds = 5,
  [int]$RetryMinutesOnQuota = 5,
  [int]$BetweenRoundsSeconds = 90,
  [string]$Provider = "OpenAI",
  [string]$PromptFile = "E:\黑客松\tools\night-prompt.txt",
  [switch]$StartNow,
  [switch]$DryRun
)

$ErrorActionPreference = "Continue"
$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$LogFile = Join-Path $ScriptDir "night-resume.log"
$LastOutFile = Join-Path $ScriptDir ".night_last_msg.txt"
$StopFile = Join-Path $ScriptDir "STOP_NIGHT"

function Log($msg) {
  $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $msg"
  Write-Host $line
  Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

function Parse-NextClock([string]$hhmm, [datetime]$after) {
  $parts = $hhmm.Split(':')
  $t = Get-Date -Hour ([int]$parts[0]) -Minute ([int]$parts[1]) -Second 0
  if ($t -le $after) { $t = $t.AddDays(1) }
  return $t
}

# Prevent Windows auto-sleep while waiting & running
$sleepType = @"
using System;
using System.Runtime.InteropServices;
public static class PowerKeepAwake {
  [DllImport("kernel32.dll")]
  public static extern uint SetThreadExecutionState(uint esFlags);
}
"@
try {
  Add-Type -TypeDefinition $sleepType -ErrorAction SilentlyContinue | Out-Null
  # ES_CONTINUOUS (0x80000000) | ES_SYSTEM_REQUIRED (0x00000001)
  [PowerKeepAwake]::SetThreadExecutionState(2147483649) | Out-Null
} catch {}

try {
  $now = Get-Date
  $startAt = if ($StartNow -or $DryRun) { $now } else { Parse-NextClock $StartTime $now }
  $stopAt = Parse-NextClock $StopTime $startAt

  Log "============================================================"
  Log "Codex 凌晨续跑守护启动"
  Log "  目标会话 ID : $SessionId"
  Log "  模型提供方  : $Provider"
  Log "  预计启动    : $($startAt.ToString('yyyy-MM-dd HH:mm:ss'))"
  Log "  最晚截止    : $($stopAt.ToString('yyyy-MM-dd HH:mm:ss'))"
  Log "  最大续跑轮数: $MaxRounds (限流重试间隔: ${RetryMinutesOnQuota} 分钟)"
  Log "  任务提示文件: $PromptFile"
  Log "  随时停止    : 新建 $StopFile 或按 Ctrl+C"
  Log "============================================================"

  # 1. Wait until StartTime
  while ((Get-Date) -lt $startAt) {
    if (Test-Path $StopFile) { Log "检测到 STOP_NIGHT，退出。"; return }
    $left = $startAt - (Get-Date)
    $mins = [math]::Ceiling($left.TotalMinutes)
    Write-Host -NoNewline "`r[等待中] 距离启动还有约 $mins 分钟 (当前 $(Get-Date -Format 'HH:mm:ss'))   "
    Start-Sleep -Seconds ([math]::Min(30, [math]::Max(1, [int]$left.TotalSeconds)))
  }
  Write-Host ""
  Log "到达启动时间，开始唤醒 Codex 会话..."

  $completedRounds = 0
  while ($completedRounds -lt $MaxRounds -and (Get-Date) -lt $stopAt) {
    if (Test-Path $StopFile) { Log "检测到 STOP_NIGHT，优雅退出。"; break }

    $roundNum = $completedRounds + 1
    if ($roundNum -eq 1 -and (Test-Path $PromptFile)) {
      $prompt = Get-Content -Path $PromptFile -Raw -Encoding UTF8
    } else {
      $prompt = @"
继续下一轮打磨（第 $roundNum/$MaxRounds 轮）：
1. 检查上一轮总结里剩余的待优化点或体验短板，挑最有价值的 1~2 项落地实现；
2. 改完后在 E:\黑客松\frontend\neighborhood-demo\work\bed 运行 node game.cjs 重新合成 outputs/home.html 并执行验证测试，确保零报错；
3. 简明记录本轮改动与下一步建议。
"@
    }

    Log "--- 开始尝试第 $roundNum/$MaxRounds 轮 ---"
    if ($DryRun) {
      Log "[DryRun] 将执行: codex exec --approve-for-me --skip-git-repo-check -c model_provider=`"$Provider`" resume $SessionId -"
      Log "[DryRun] Prompt 长度: $($prompt.Length) 字符"
      Log "[DryRun] 校验通过，退出。"
      break
    }

    if (Test-Path $LastOutFile) { Remove-Item $LastOutFile -Force }

    $combinedLogFile = Join-Path $ScriptDir ".night_last_run.log"

    # Run codex exec resume via UTF-8 stdin (battle-tested on Windows PowerShell 5.1, zero pipe deadlock)
    Push-Location "E:\黑客松\frontend\neighborhood-demo"
    $rawLines = $prompt | & codex exec --approve-for-me --skip-git-repo-check `
      -c "model_provider=`"$Provider`"" `
      -c 'sandbox_workspace_write.writable_roots=["E:\\黑客松","C:\\Users\\22093\\Documents\\Codex\\2026-12-25\\new-chat"]' `
      -o $LastOutFile `
      resume $SessionId - 2>&1
    $exitCode = $LASTEXITCODE
    Pop-Location

    $combined = ($rawLines | ForEach-Object { $_.ToString() }) -join "`n"
    Set-Content -Path $combinedLogFile -Value $combined -Encoding UTF8
    $isQuotaErr = ($combined -match '429|rate.?limit|quota|insufficient|usage.?limit|try again later|capacity|exhausted')

    if ($exitCode -eq 0 -and -not $isQuotaErr) {
      $completedRounds++
      $summary = if (Test-Path $LastOutFile) { (Get-Content $LastOutFile -Raw -Encoding UTF8).Trim() } else { "(无输出摘要)" }
      $preview = if ($summary.Length -gt 300) { $summary.Substring(0, 300) + "..." } else { $summary }
      Log "第 $completedRounds 轮执行成功！摘要: $preview"

      if ($completedRounds -lt $MaxRounds -and (Get-Date) -lt $stopAt) {
        Log "冷却 ${BetweenRoundsSeconds} 秒后继续下一轮..."
        Start-Sleep -Seconds $BetweenRoundsSeconds
      }
    } elseif ($isQuotaErr) {
      Log "检测到 CPA 额度尚未刷新或触发限流 (exit=$exitCode)，${RetryMinutesOnQuota} 分钟后自动重试..."
      Start-Sleep -Seconds ($RetryMinutesOnQuota * 60)
    } else {
      $errPreview = if ($combined.Length -gt 400) { $combined.Substring($combined.Length - 400) } else { $combined }
      Log "本轮非限流退出 (exit=$exitCode): $errPreview"
      Log "等待 ${RetryMinutesOnQuota} 分钟后重试一次..."
      Start-Sleep -Seconds ($RetryMinutesOnQuota * 60)
    }
  }

  Log "凌晨续跑任务结束，共成功完成 $completedRounds 轮。"
} finally {
  # Restore normal Windows sleep behavior
  try { [PowerKeepAwake]::SetThreadExecutionState(2147483648) | Out-Null } catch {}
}
