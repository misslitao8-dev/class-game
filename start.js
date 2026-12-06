#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const os = require('os');

const isWindows = os.platform() === 'win32';
const projectRoot = __dirname;

console.log('\n╔════════════════════════════════════════╗');
console.log('║   🚀 启动前端和后端服务...            ║');
console.log('╚════════════════════════════════════════╝\n');

// 启动后端
console.log('⚙️  启动后端服务 (端口 3001)...');
const backendProcess = spawn(isWindows ? 'node.exe' : 'node', ['server.js'], {
  cwd: path.join(projectRoot, 'backend'),
  stdio: 'inherit',
  shell: true,
});

// 等待2秒后启动前端
setTimeout(() => {
  console.log('\n🎨 启动前端服务 (端口 5173)...\n');
  const frontendProcess = spawn(isWindows ? 'npm.cmd' : 'npm', ['run', 'dev'], {
    cwd: path.join(projectRoot, 'frontend'),
    stdio: 'inherit',
    shell: true,
  });

  // 监听前端进程退出
  frontendProcess.on('close', (code) => {
    console.log('\n前端服务已关闭');
    process.exit(code || 0);
  });
}, 2000);

// 监听后端进程
backendProcess.on('close', (code) => {
  if (code !== 0) {
    console.error(`\n后端进程异常退出，代码: ${code}`);
  }
});

// 处理中断信号
process.on('SIGINT', () => {
  console.log('\n\n正在关闭服务...');
  backendProcess.kill();
  process.exit(0);
});
