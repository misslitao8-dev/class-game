# 属性和奖励系统 - 快速启动清单

## ✅ 已完成的修改

### 后端更改 (backend/server.js)
- [x] 修改任务完成逻辑，支持4种奖励类型（exp/stats/score/title）
- [x] 修改任务创建API，接受 reward_type 和 reward_data 参数
- [x] 实现升级时属性全部+1的逻辑
- [x] 完成任务时根据奖励类型应用不同的奖励

### 前端更改 (frontend/src/Dashboard.jsx)
- [x] 任务表单中添加奖励类型选择（4个按钮）
- [x] 根据选择的奖励类型动态显示对应的输入字段
  - 属性奖励：属性名称选择 + 增加值输入
  - 分数奖励：分数数值输入
  - 称号奖励：称号名称输入
- [x] 任务列表表格添加"奖励类型"列，显示相应图标
- [x] 更新表单重置逻辑

### 数据库准备
- [x] 提供 database_migration.sql 文件（需手动执行）

### 文档
- [x] FEATURE_GUIDE.md：完整的功能说明和使用指南

---

## 🚀 立即开始使用

### 步骤1：执行数据库迁移

打开数据库工具（如 SQLite 客户端）执行以下 SQL：

```sql
ALTER TABLE tasks ADD COLUMN reward_type TEXT DEFAULT 'exp';
ALTER TABLE tasks ADD COLUMN reward_data TEXT DEFAULT '';
```

或者运行：
```bash
# 在SQLite中
.read database_migration.sql
```

### 步骤2：启动项目

```bash
# 执行启动脚本
./start.bat
```

### 步骤3：创建带奖励的任务

1. 打开浏览器访问 http://localhost:5173
2. 进入"任务管理"
3. 点击"+ 新增任务"
4. 填写任务信息并选择奖励类型
5. 根据奖励类型填写对应的奖励数据

---

## 📊 系统属性列表

| 属性 | 中文名 | 说明 |
|------|--------|------|
| chinese | 语文 | 语文学习成绩 |
| math | 数学 | 数学学习成绩 |
| english | 英语 | 英语学习成绩 |
| stamina | 耐力 | 身体耐力指数 |
| discipline | 纪律 | 遵纪守法指数 |
| speed | 速度 | 做事速度指数 |
| charisma | 魅力 | 个人魅力指数 |

---

## 🎯 奖励类型快速参考

### 💰 经验 (exp)
```
字段：exp_reward
用途：增加学生经验，可能导致升级
示例：完成作业 → +100 EXP
```

### 📊 属性 (stats)
```
字段：reward_data = { attribute: "chinese", value: 5 }
用途：增加指定属性
示例：完成数学题 → +5 数学
```

### ⭐ 分数 (score)
```
字段：reward_data = { value: 10 }
用途：增加学生总分
示例：完成测试 → +10 分
```

### 🏅 称号 (title)
```
字段：reward_data = { title: "勇者" }
用途：赋予或更新学生称号
示例：完成挑战 → 获得"勇者"称号
```

---

## 🔍 调试提示

如果任务创建或完成失败，检查：

1. **数据库字段是否存在**
   ```sql
   PRAGMA table_info(tasks);
   -- 应该能看到 reward_type 和 reward_data 两个字段
   ```

2. **后端是否正常运行**
   - 打开浏览器访问 http://localhost:3001/health
   - 应该返回 `{ "success": true, "message": "server running" }`

3. **浏览器控制台错误**
   - 按 F12 打开开发者工具
   - 查看 Console 标签中的错误信息

---

## 📝 升级和属性增加示例

```
学生初始状态：
- 等级：1
- 经验：50/100
- 属性：{chinese: 0, math: 0, english: 0, ...}

完成任务，获得 +60 经验 (STAT奖励 +3数学)：
1. 经验变为 110（超过等级要求）
2. 自动升级到 2 级
3. 数学属性增加 3 → {chinese: 1, math: 4, english: 1, ...}
   （1是升级增加，3是任务奖励）
```

---

## ✨ 最后检查

- [ ] 已执行数据库迁移 SQL
- [ ] 后端服务正常运行
- [ ] 前端可以访问
- [ ] 可以成功创建任务
- [ ] 任务完成后属性正确更新

如有问题，参考 FEATURE_GUIDE.md 中的常见问题部分。

