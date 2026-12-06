# PowerShell 启动脚本

Write-Host "`n╔════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   🚀 启动前端和后端服务...            ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════╝`n" -ForegroundColor Cyan

# 启动后端
Write-Host "⚙️  启动后端服务 (端口 3001)..." -ForegroundColor Yellow
$backendPath = Join-Path $PSScriptRoot "backend"
Start-Process -NoNewWindow -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $backendPath

# 等待2秒
Start-Sleep -Seconds 2

# 启动前端
Write-Host "`n🎨 启动前端服务 (端口 5173)...`n" -ForegroundColor Green
$frontendPath = Join-Path $PSScriptRoot "frontend"
Set-Location $frontendPath
npm run dev
