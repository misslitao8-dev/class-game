import express from 'express';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import cors from 'cors';
import path from 'path';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

/* =========================
   数据库连接
========================= */

const dbPath = path.resolve('./center_data.db');

const dbPromise = open({
  filename: dbPath,
  driver: sqlite3.Database,
});

async function ensureTaskSchema() {
  const db = await dbPromise;
  const columns = await db.all(`PRAGMA table_info(tasks);`);
  const names = columns.map((item) => item.name);

  if (!names.includes('reward_type')) {
    await db.run(`ALTER TABLE tasks ADD COLUMN reward_type TEXT DEFAULT 'exp'`);
  }

  if (!names.includes('reward_data')) {
    await db.run(`ALTER TABLE tasks ADD COLUMN reward_data TEXT DEFAULT ''`);
  }
}

async function refreshExpiredTasks() {
  const db = await dbPromise;
  await db.run(
    `
    UPDATE tasks
    SET status = 'expire'
    WHERE status NOT IN ('done', 'expired', 'expire')
      AND end_time IS NOT NULL
      AND strftime('%s', replace(end_time, 'T', ' ')) < strftime('%s', 'now', 'localtime')
    `
  );
}

/* =========================
   工具函数
========================= */

function safeParse(value, defaultValue) {
  try {
    return value ? JSON.parse(value) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function parseRewardData(value) {
  const parsed = typeof value === 'string' ? safeParse(value, {}) : value || {};
  return parsed && typeof parsed === 'object' ? parsed : {};
}

function getDefaultStats() {
  return {
    chinese: 0,
    math: 0,
    english: 0,
    stamina: 0,
    discipline: 0,
    speed: 0,
    charisma: 0,
  };
}

function normalizeStats(value) {
  const stats = safeParse(value, {});
  const result = { ...getDefaultStats(), ...stats };

  Object.keys(result).forEach((key) => {
    const parsed = Number(result[key]);
    result[key] = Number.isFinite(parsed) ? parsed : 0;
  });

  return result;
}

/**
 * 计算升级到指定等级所需的经验值
 * 公式: EXP(level) = 100 + 20(level-1) + 5(level-1)²
 */
function expRequiredForLevel(level) {
  const n = level - 1;
  return 100 + 20 * n + 5 * n * n;
}

/**
 * 根据总经验计算当前等级和下一级所需经验
 */
function calculateLevelInfo(totalExp) {
  let currentLevel = 1;
  let accumExp = 0;

  // 不断累加经验，直到达到或超过总经验
  while (true) {
    const nextLevelExp = expRequiredForLevel(currentLevel);
    if (accumExp + nextLevelExp > totalExp) {
      break;
    }
    accumExp += nextLevelExp;
    currentLevel += 1;
  }

  const nextLevelRequired = expRequiredForLevel(currentLevel);
  const currentLevelExp = totalExp - accumExp;
  const nextLevelExp = expRequiredForLevel(currentLevel + 1);

  return {
    level: currentLevel,
    exp: totalExp,
    currentLevelExp,    // 当前等级已获得的经验
    nextLevelRequired,  // 升到下一等级需要的经验
    nextLevelExp,       // 升到下下一等级需要的经验
  };
}

function formatStudent(data) {
  const levelInfo = calculateLevelInfo(data.exp || 0);

  return {
    id: data.id,
    name: data.name,
    title: data.title,
    avatar: data.avatar,
    theme: data.theme,

    level: levelInfo.level,
    exp: levelInfo.exp,
    currentLevelExp: levelInfo.currentLevelExp,
    nextLevelRequired: levelInfo.nextLevelRequired,
    score: data.score || 0,

    stats: normalizeStats(data.stats),
    buffs: safeParse(data.buffs, []),
  };
}

/* =========================
   健康检查
========================= */

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'server running',
  });
});

/* =========================
   学生接口
========================= */

// 获取学生列表
app.get('/api/students', async (req, res) => {
  try {
    const db = await dbPromise;

    const { keyword } = req.query;

    let rows = [];

    if (keyword && keyword.trim()) {
      rows = await db.all(
        `
        SELECT * FROM students
        WHERE
          name LIKE ?
          OR id = ?
        ORDER BY id DESC
        `,
        [
          `%${keyword}%`,
          Number(keyword) || -1,
        ]
      );
    } else {
      rows = await db.all(
        `
        SELECT * FROM students
        ORDER BY id DESC
        `
      );
    }

    res.json({
      success: true,
      data: rows.map(formatStudent),
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: '获取学生失败',
    });
  }
});

// 获取单个学生
app.get('/api/students/:id', async (req, res) => {
  try {
    const db = await dbPromise;

    const row = await db.get(
      `
      SELECT * FROM students
      WHERE id = ?
      `,
      [req.params.id]
    );

    if (!row) {
      return res.status(404).json({
        success: false,
        message: '学生不存在',
      });
    }

    res.json({
      success: true,
      data: formatStudent(row),
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: '获取学生失败',
    });
  }
});

// 新增学生
app.post('/api/students', async (req, res) => {
  try {
    const db = await dbPromise;

    const {
      name,
      title,
      avatar,
      theme,
      level,
      exp,
      max_exp,
      score,
      stats,
      buffs,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: '学生姓名不能为空',
      });
    }

    const result = await db.run(
      `
      INSERT INTO students (
        name,
        title,
        avatar,
        theme,
        level,
        exp,
        max_exp,
        score,
        stats,
        buffs
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        name,
        title || '',
        avatar || '',
        theme || '',
        level || 1,
        exp || 0,
        max_exp || 100,
        score || 0,
        JSON.stringify(stats || {}),
        JSON.stringify(buffs || []),
      ]
    );

    const newStudent = await db.get(
      `
      SELECT * FROM students
      WHERE id = ?
      `,
      [result.lastID]
    );

    res.json({
      success: true,
      data: formatStudent(newStudent),
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: '新增学生失败',
    });
  }
});

// 修改学生
app.put('/api/students/:id', async (req, res) => {
  try {
    const db = await dbPromise;

    const oldData = await db.get(
      `
      SELECT * FROM students
      WHERE id = ?
      `,
      [req.params.id]
    );

    if (!oldData) {
      return res.status(404).json({
        success: false,
        message: '学生不存在',
      });
    }

    const updated = {
      ...oldData,
      ...req.body,
    };

    await db.run(
      `
      UPDATE students
      SET
        name = ?,
        title = ?,
        avatar = ?,
        theme = ?,
        level = ?,
        exp = ?,
        max_exp = ?,
        score = ?,
        stats = ?,
        buffs = ?
      WHERE id = ?
      `,
      [
        updated.name,
        updated.title,
        updated.avatar,
        updated.theme,
        updated.level,
        updated.exp,
        updated.max_exp,
        updated.score,
        JSON.stringify(updated.stats || {}),
        JSON.stringify(updated.buffs || []),
        req.params.id,
      ]
    );

    const finalData = await db.get(
      `
      SELECT * FROM students
      WHERE id = ?
      `,
      [req.params.id]
    );

    res.json({
      success: true,
      data: formatStudent(finalData),
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: '修改学生失败',
    });
  }
});

// 删除学生
app.delete('/api/students/:id', async (req, res) => {
  try {
    const db = await dbPromise;

    await db.run(
      `
      DELETE FROM students
      WHERE id = ?
      `,
      [req.params.id]
    );

    res.json({
      success: true,
      message: '删除成功',
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: '删除学生失败',
    });
  }
});

/* =========================
   任务接口
========================= */

// 获取任务列表
app.get('/api/tasks', async (req, res) => {
  try {
    const db = await dbPromise;

    await refreshExpiredTasks();

    const { student_id } = req.query;

    let rows;

    if (student_id) {
      rows = await db.all(
        `
        SELECT * FROM tasks
        WHERE student_id = ?
        ORDER BY id DESC
        `,
        [student_id]
      );
    } else {
      rows = await db.all(
        `
        SELECT * FROM tasks
        ORDER BY id DESC
        `
      );
    }

    res.json({
      success: true,
      data: rows,
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: '获取任务失败',
    });
  }
});

// 获取单个任务
app.get('/api/tasks/:id', async (req, res) => {
  try {
    const db = await dbPromise;

    await refreshExpiredTasks();

    const row = await db.get(
      `
      SELECT * FROM tasks
      WHERE id = ?
      `,
      [req.params.id]
    );

    if (!row) {
      return res.status(404).json({
        success: false,
        message: '任务不存在',
      });
    }

    res.json({
      success: true,
      data: row,
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: '获取任务失败',
    });
  }
});

// 创建任务
app.post('/api/tasks', async (req, res) => {
  try {
    const db = await dbPromise;

    const {
      student_id,
      title,
      description,
      type,
      task_date,
      start_time,
      end_time,
      exp_reward,
      reward,
      reward_type,
      reward_data,
      target,
    } = req.body;

    if (!student_id || !title) {
      return res.status(400).json({
        success: false,
        message: 'student_id 和 title 必填',
      });
    }

    const validType = ['daily', 'special'].includes(type) ? type : 'daily';
    const validRewardType = ['exp', 'stats', 'score', 'title'].includes(reward_type) ? reward_type : 'exp';
    const parsedRewardData = parseRewardData(reward_data);

    if (validRewardType === 'stats') {
      if (
        !parsedRewardData ||
        typeof parsedRewardData.attribute !== 'string' ||
        !parsedRewardData.attribute.trim() ||
        parsedRewardData.value === undefined ||
        Number.isNaN(Number(parsedRewardData.value))
      ) {
        return res.status(400).json({
          success: false,
          message: '属性奖励类型需要指定 attribute 和 value，例如 {"attribute":"math","value":5}',
        });
      }
      parsedRewardData.value = Number(parsedRewardData.value);
    }

    if (validRewardType === 'score') {
      if (
        parsedRewardData.value === undefined ||
        Number.isNaN(Number(parsedRewardData.value))
      ) {
        return res.status(400).json({
          success: false,
          message: '分数奖励类型需要指定 value，例如 {"value":10}',
        });
      }
      parsedRewardData.value = Number(parsedRewardData.value);
    }

    if (validRewardType === 'title') {
      if (
        typeof parsedRewardData.title !== 'string' ||
        !parsedRewardData.title.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: '称号奖励类型需要指定 title，例如 {"title":"勇者"}',
        });
      }
    }

    const result = await db.run(
      `
      INSERT INTO tasks (
        student_id,
        title,
        description,
        type,
        task_date,
        start_time,
        end_time,
        exp_reward,
        reward,
        reward_type,
        reward_data,
        target
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        student_id,
        title,
        description || '',
        validType,
        task_date || null,
        start_time || null,
        end_time || null,
        exp_reward || 0,
        reward || '',
        validRewardType,
        JSON.stringify(parsedRewardData),
        target || 1,
      ]
    );

    const newTask = await db.get(
      `
      SELECT * FROM tasks
      WHERE id = ?
      `,
      [result.lastID]
    );

    res.json({
      success: true,
      data: newTask,
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: `创建任务失败：${error.message || '服务器内部错误'}`,
    });
  }
});

// 完成任务
app.put('/api/tasks/:id/complete', async (req, res) => {
  try {
    const db = await dbPromise;

    await refreshExpiredTasks();

    const task = await db.get(
      `SELECT * FROM tasks WHERE id = ?`,
      [req.params.id]
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: '任务不存在',
      });
    }

    if (task.status === 'done') {
      return res.status(400).json({
        success: false,
        message: '任务已完成',
      });
    }

    await db.run(
      `UPDATE tasks SET status = 'done' WHERE id = ?`,
      [req.params.id]
    );

    const oldStudent = await db.get(
      `SELECT * FROM students WHERE id = ?`,
      [task.student_id]
    );

    const oldLevel = calculateLevelInfo(oldStudent.exp || 0).level;
    let updatedData = {
      name: oldStudent.name,
      title: oldStudent.title,
      avatar: oldStudent.avatar,
      theme: oldStudent.theme,
      level: oldLevel,
      exp: oldStudent.exp || 0,
      max_exp: oldStudent.max_exp || 100,
      score: oldStudent.score || 0,
      stats: normalizeStats(oldStudent.stats),
      buffs: oldStudent.buffs || ''
    };

    const rewardType = task.reward_type || 'exp';
    const rewardData = task.reward_data ? safeParse(task.reward_data, {}) : {};

    const expGain = Number(task.exp_reward || 0);
    updatedData.exp = (updatedData.exp || 0) + (Number.isFinite(expGain) ? expGain : 0);

    if (rewardType === 'stats' && rewardData.attribute && rewardData.value !== undefined) {
      updatedData.stats[rewardData.attribute] =
        (updatedData.stats[rewardData.attribute] || 0) + Number(rewardData.value || 0);
    } else if (rewardType === 'score' && rewardData.value !== undefined) {
      updatedData.score = (updatedData.score || 0) + Number(rewardData.value || 0);
    } else if (rewardType === 'title' && rewardData.title) {
      updatedData.title = rewardData.title;
    }

    const newLevel = calculateLevelInfo(updatedData.exp).level;
    updatedData.level = newLevel;

    if (newLevel > oldLevel) {
      const levelDiff = newLevel - oldLevel;
      Object.keys(updatedData.stats).forEach((key) => {
        updatedData.stats[key] = (updatedData.stats[key] || 0) + levelDiff;
      });
    }

    await db.run(
      `UPDATE students SET exp = ?, score = ?, title = ?, stats = ? WHERE id = ?`,
      [updatedData.exp, updatedData.score, updatedData.title, JSON.stringify(updatedData.stats), task.student_id]
    );

    const student = await db.get(
      `SELECT * FROM students WHERE id = ?`,
      [task.student_id]
    );

    res.json({
      success: true,
      message: '完成成功',
      data: {
        task_id: task.id,
        reward_type: rewardType,
        old_level: oldLevel,
        new_level: newLevel,
        student: formatStudent(student),
      },
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: '完成任务失败',
    });
  }
});

// 删除任务
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const db = await dbPromise;

    await db.run(
      `
      DELETE FROM tasks
      WHERE id = ?
      `,
      [req.params.id]
    );

    res.json({
      success: true,
      message: '删除成功',
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: '删除失败',
    });
  }
});

/* =========================
   启动服务
========================= */

(async () => {
  try {
    await ensureTaskSchema();
    await refreshExpiredTasks();

    app.listen(PORT, () => {
      console.log(`✨ 服务端已启动：http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('服务启动失败:', error);
    process.exit(1);
  }
})();