import { useEffect, useState } from "react";

const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg,#F7F8FA,#EEF2FF)",
    padding: "20px",
    fontFamily: "Arial",
  },
  container: {
    maxWidth: "900px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "20px",
  },
  card: {
    background: "#fff",
    borderRadius: "16px",
    padding: "20px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.05)",
  },
  hero: {
    gridColumn: "span 2",
    display: "flex",
    alignItems: "center",
    gap: "20px",
  },
  avatar: {
    fontSize: "64px",
    background: "#f3f4f6",
    borderRadius: "16px",
    width: "90px",
    height: "90px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontSize: "22px",
    fontWeight: "bold",
  },
  level: {
    color: "#666",
  },
  badge: {
    display: "inline-block",
    marginTop: "6px",
    padding: "4px 10px",
    background: "#EEF2FF",
    borderRadius: "999px",
    fontSize: "12px",
  },
  statGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3,1fr)",
    gap: "10px",
    marginTop: "10px",
  },
  statBox: {
    background: "#f9fafb",
    padding: "10px",
    borderRadius: "10px",
    textAlign: "center",
    fontSize: "12px",
  },
  taskItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "8px",
    borderBottom: "1px solid #eee",
    fontSize: "14px",
  },
  completeBtn: {
    padding: "6px 12px",
    borderRadius: "8px",
    border: "none",
    background: "#6366f1",
    color: "#fff",
    cursor: "pointer",
    fontSize: "12px",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.4)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },
  modalBox: {
    background: "#fff",
    borderRadius: "16px",
    padding: "24px",
    width: "90%",
    maxWidth: "420px",
    boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
  },
  progress: {
    height: "10px",
    background: "#eee",
    borderRadius: "10px",
    overflow: "hidden",
    marginTop: "8px",
  },
  bar: {
    height: "100%",
    background: "#6366f1",
  }
};

export default function Home() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completingTaskIds, setCompletingTaskIds] = useState([]);
  const [confirmTask, setConfirmTask] = useState({ visible: false, studentId: null, taskId: null, title: "" });

  const handleCompleteTask = async () => {
    const { studentId, taskId } = confirmTask;
    if (!studentId || !taskId) return;

    setCompletingTaskIds((prev) => [...prev, taskId]);

    try {
      const res = await fetch(`http://localhost:3001/api/tasks/${taskId}/complete`, {
        method: "PUT",
      });
      const data = await res.json();

      if (!data.success) {
        console.error("完成任务失败:", data.message || data);
        return;
      }

      setStudents((prev) =>
        prev.map((student) => {
          if (student.id !== studentId) return student;

          const updatedStudent = data.data?.student;
          if (!updatedStudent) return student;

          return {
            ...student,
            ...updatedStudent,
            tasks: student.tasks.map((task) =>
              task.id === taskId ? { ...task, status: "done" } : task
            ),
          };
        })
      );
    } catch (error) {
      console.error("完成任务失败:", error);
    } finally {
      setCompletingTaskIds((prev) => prev.filter((id) => id !== taskId));
      setConfirmTask({ visible: false, studentId: null, taskId: null, title: "" });
    }
  };

  const openConfirmComplete = (studentId, taskId, title) => {
    setConfirmTask({ visible: true, studentId, taskId, title });
  };

  const closeConfirmComplete = () => {
    setConfirmTask({ visible: false, studentId: null, taskId: null, title: "" });
  };

  useEffect(() => {
    fetch("http://localhost:3001/api/students")
      .then(res => res.json())
      .then(data => {
        const list = data?.data;

        const parsed = list.map(item => {
          // parse stats
          if (item?.stats && typeof item.stats === "string") {
            try {
              item.stats = JSON.parse(item.stats);
            } catch (e) {
              console.error("stats JSON解析失败:", e);
            }
          }

          // parse tasks
          if (item?.tasks && typeof item.tasks === "string") {
            try {
              item.tasks = JSON.parse(item.tasks);
            } catch (e) {
              console.error("tasks JSON解析失败:", e);
            }
          }

          return item;
        });

        // 获取每个学生的任务
        Promise.all(
          parsed.map(student =>
            fetch(`http://localhost:3001/api/tasks?student_id=${student.id}`)
              .then(res => res.json())
              .then(taskData => {
                student.tasks = taskData?.data || [];
                return student;
              })
              .catch(err => {
                console.error(`获取学生 ${student.id} 的任务失败:`, err);
                student.tasks = [];
                return student;
              })
          )
        ).then(studentsWithTasks => {
          setStudents(studentsWithTasks);
          setLoading(false);
        });
      })
      .catch(err => {
        console.error("加载失败:", err);
        setLoading(false);
      });
  }, []);

  if (loading) return <div style={{ padding: 20 }}>加载中...</div>;
  if (!students.length) return <div style={{ padding: 20 }}>暂无数据</div>;

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {students.map((student, index) => {
          const progress = student.nextLevelRequired > 0
            ? (student.currentLevelExp / student.nextLevelRequired) * 100
            : 0;
          const expRemaining = student.nextLevelRequired - student.currentLevelExp;

          return (
            <div key={index} style={{ ...styles.card, gridColumn: "span 2" }}>

              {/* HERO */}
              <div style={{ ...styles.hero, marginBottom: 20 }}>
                <div style={styles.avatar}>{student.avatar}</div>
                <div>
                  <div style={styles.name}>{student.name}</div>
                  <div style={styles.level}>LV.{student.level}</div>
                  <div style={styles.badge}>{student.title}</div>

                  <div style={styles.progress}>
                    <div style={{ ...styles.bar, width: progress + "%" }}></div>
                  </div>
                  <div style={{ fontSize: "12px", color: "#666", marginTop: "6px" }}>
                    {student.currentLevelExp} / {student.nextLevelRequired} (还需 {expRemaining} EXP 升级)
                  </div>
                </div>
              </div>

              {/* STATS */}
              <div style={{ marginTop: 10 }}>
                <h3>📊 属性</h3>
                <div style={styles.statGrid}>
                  {student.stats && Object.entries(student.stats).map(([k, v]) => (
                    <div key={k} style={styles.statBox}>
                      {k}<br />
                      <b>{v}</b>
                    </div>
                  ))}
                </div>
              </div>

              {/* TASKS */}
              <div style={{ marginTop: 20 }}>
                <h3>📌 今日任务</h3>
                {(() => {
                  const today = new Date().toISOString().split('T')[0];
                  const visibleTasks = (student.tasks || [])
                    .map((t, i) => {
                      const isCompleting = completingTaskIds.includes(t.id);

                      if (t.type === 'daily') {
                        if (t.task_date === today && t.status !== 'done' && t.status !== 'expire') {
                          return (
                            <div key={i} style={styles.taskItem}>
                              <span>{t.title}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span>⏳</span>
                                <button
                                  type="button"
                                  style={{
                                    ...styles.completeBtn,
                                    opacity: isCompleting ? 0.7 : 1,
                                    cursor: isCompleting ? 'not-allowed' : 'pointer',
                                  }}
                                  disabled={isCompleting}
                                  onClick={() => openConfirmComplete(student.id, t.id, t.title)}
                                >
                                  {isCompleting ? '完成中...' : '完成'}
                                </button>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }

                      if (t.type === 'special') {
                        if (t.status !== 'done' && t.status !== 'expire') {
                          const now = new Date().getTime();
                          const startTime = t.start_time ? new Date(t.start_time.replace('T', ' ')).getTime() : 0;
                          const endTime = t.end_time ? new Date(t.end_time.replace('T', ' ')).getTime() : Infinity;

                          if (now >= startTime && now <= endTime) {
                            return (
                              <div key={i} style={styles.taskItem}>
                                <span>{t.title}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <span>⏳</span>
                                  <button
                                    type="button"
                                    style={{
                                      ...styles.completeBtn,
                                      opacity: isCompleting ? 0.7 : 1,
                                      cursor: isCompleting ? 'not-allowed' : 'pointer',
                                    }}
                                    disabled={isCompleting}
                                    onClick={() => handleCompleteTask(student.id, t.id)}
                                  >
                                    {isCompleting ? '完成中...' : '完成'}
                                  </button>
                                </div>
                              </div>
                            );
                          }
                        }
                        return null;
                      }

                      return null;
                    })
                    .filter((item) => item !== null);

                  return visibleTasks.length > 0 ? (
                    visibleTasks
                  ) : (
                    <div style={{ color: '#999', fontSize: '14px' }}>暂无任务</div>
                  );
                })()}
              </div>

            </div>
          );
        })}

      </div>
      {confirmTask.visible && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalBox}>
            <h3 style={{ margin: 0, marginBottom: 12 }}>确认完成任务</h3>
            <p style={{ margin: 0, marginBottom: 20, color: '#333' }}>
              确定要完成任务 "{confirmTask.title}" 吗？完成后任务将标记为已完成，学生会获得奖励。
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                style={{ ...styles.completeBtn, background: '#9ca3af' }}
                onClick={closeConfirmComplete}
              >
                取消
              </button>
              <button
                type="button"
                style={styles.completeBtn}
                onClick={handleCompleteTask}
              >
                确认完成
              </button>
            </div>
          </div>
        </div>
      )}    </div>
  );
}
