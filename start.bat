@echo off
chcp 65001 >nul
echo.
echo ╔════════════════════════════════════════╗
echo ║   🚀 启动前端和后端服务...            ║
echo ╚════════════════════════════════════════╝
echo.

:: 后台启动后端服务
echo ⚙️  启动后端服务 (端口 3001)...
start "后端服务" cmd /k "cd backend && node server.js"
timeout /t 2 /nobreak

:: 启动前端服务
echo 🎨 启动前端服务 (端口 5173)...
cd frontend
npm run dev

pause
