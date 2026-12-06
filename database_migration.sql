-- 数据库迁移：添加任务奖励类型和数据字段
-- 执行此SQL语句来扩展 tasks 表

-- 如果还没有这些字段，添加它们
ALTER TABLE tasks ADD COLUMN reward_type TEXT DEFAULT 'exp';
ALTER TABLE tasks ADD COLUMN reward_data TEXT DEFAULT '';

-- 说明：
-- reward_type 字段存储奖励类型：'exp'（经验）| 'stats'（属性）| 'score'（分数）| 'title'（称号）
-- reward_data 字段存储JSON格式的奖励数据：
--   - 属性奖励: {"attribute":"chinese","value":5}
--   - 分数奖励: {"value":10}
--   - 称号奖励: {"title":"勇者"}
