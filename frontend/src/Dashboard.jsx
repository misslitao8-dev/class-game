import { useEffect, useState } from "react";

const menuList = [
  { icon: "👨‍🎓", title: "学生管理" },
  { icon: "📋", title: "任务管理" },
  { icon: "🎁", title: "奖励分管理" },
  { icon: "📝", title: "日志" },
  { icon: "⚙️", title: "其它" },
];

export default function Dashboard() {
  const today = new Date().toISOString().slice(0, 10);
  const [activeMenu, setActiveMenu] = useState(0);
  const [students, setStudents] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [studentForm, setStudentForm] = useState({
    id: null,
    name: "",
    title: "🌟 新成员",
    avatar: "😀",
    theme: "blue",
    level: 1,
    exp: 0,
    max_exp: 100,
    score: 0,

    stats: {
      chinese: 0,
      math: 0,
      english: 0,
      stamina: 0,
      discipline: 0,
      speed: 0,
      charisma: 0,
    },

    tasks: [],
    buffs: [],
  });

  const [isEditMode, setIsEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [taskSearchKeyword, setTaskSearchKeyword] = useState("");
  const [tasks, setTasks] = useState([]);
  const [studentsById, setStudentsById] = useState({});
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    student_id: "",
    title: "",
    description: "",
    type: "daily",
    task_date: today,
    start_time: "",
    end_time: "",
    exp_reward: 0,
    reward: "",
    reward_type: "exp",
    reward_data: getDefaultRewardData("exp"),
    target: 1,
  });
  const [taskError, setTaskError] = useState("");

  function getDefaultRewardData(type) {
    switch (type) {
      case "stats":
        return { attribute: "chinese", value: 0 };
      case "score":
        return { value: 0 };
      case "title":
        return { title: "" };
      default:
        return {};
    }
  }

  const studentsPerPage = 20;

  const fetchStudents = async (keyword = "") => {
    try {
      setLoading(true);

      const url = keyword
        ? `http://localhost:3001/api/students?keyword=${encodeURIComponent(keyword)}`
        : "http://localhost:3001/api/students";

      const res = await fetch(url);
      const data = await res.json();

      const list = data?.data || [];

      const parsed = list.map((item) => ({
        ...item,
        stats:
          typeof item.stats === "string"
            ? JSON.parse(item.stats)
            : item.stats || {},
        tasks:
          typeof item.tasks === "string"
            ? JSON.parse(item.tasks)
            : item.tasks || [],
        buffs:
          typeof item.buffs === "string"
            ? JSON.parse(item.buffs)
            : item.buffs || [],
      }));

      setStudents(parsed);
    } catch (error) {
      console.error("获取学生失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentsForTasks = async () => {
    try {
      const res = await fetch("http://localhost:3001/api/students");
      const data = await res.json();
      const list = data?.data || [];
      const map = list.reduce((acc, item) => {
        acc[item.id] = item.name;
        return acc;
      }, {});
      setStudentsById(map);
    } catch (error) {
      console.error("获取学生名称失败:", error);
    }
  };

  const fetchTasks = async () => {
    try {
      setLoadingTasks(true);
      const res = await fetch("http://localhost:3001/api/tasks");
      const data = await res.json();
      setTasks(data?.data || []);
    } catch (error) {
      console.error("获取任务失败:", error);
    } finally {
      setLoadingTasks(false);
    }
  };

  useEffect(() => {
    const loadPageData = async () => {
      if (activeMenu === 0) {
        await fetchStudents();
      }

      if (activeMenu === 1) {
        await fetchTasks();
        await fetchStudentsForTasks();
      }
    };

    loadPageData();
  }, [activeMenu]);

  const totalPages = Math.ceil(students.length / studentsPerPage);

  const currentStudents = students.slice(
    (currentPage - 1) * studentsPerPage,
    currentPage * studentsPerPage
  );

  const filteredTasks = tasks.filter((task) => {
    const keyword = taskSearchKeyword.trim().toLowerCase();
    if (!keyword) return true;

    const studentName = (studentsById[task.student_id] || "").toLowerCase();
    const idString = String(task.student_id || "");
    return (
      studentName.includes(keyword) ||
      idString.includes(keyword)
    );
  });

  const displayTasks = filteredTasks.slice(0, 20);

  const getTaskStatusStyle = (status) => {
    const normalized = (status || "pending").toLowerCase();
    if (normalized === "done") {
      return { color: "#166534", background: "#d1fae5", padding: "6px 10px", borderRadius: "999px", fontWeight: 600 };
    }
    if (normalized === "expired" || normalized === "expire") {
      return { color: "#92400e", background: "#fef3c7", padding: "6px 10px", borderRadius: "999px", fontWeight: 600 };
    }
    return { color: "#1d4ed8", background: "#dbeafe", padding: "6px 10px", borderRadius: "999px", fontWeight: 600 };
  };

  const getTaskStatusLabel = (status) => {
    const normalized = (status || "pending").toLowerCase();
    if (normalized === "expired") return "expire";
    return normalized;
  };

  const parseErrorResponse = async (res) => {
    let errorMessage = `请求失败：${res.status} ${res.statusText}`;
    try {
      const data = await res.json();
      if (data && data.message) {
        errorMessage = data.message;
      }
    } catch {
      // ignore JSON parse errors
    }
    return errorMessage;
  };

  const handleDelete = async (id) => {
    const firstConfirm = window.confirm("确定要删除这个学生吗？");

    if (!firstConfirm) return;

    const secondConfirm = window.confirm(
      "删除后不可恢复，是否继续？"
    );

    if (!secondConfirm) return;

    try {
      await fetch(`http://localhost:3001/api/students/${id}`, {
        method: "DELETE",
      });

      setStudents((prev) =>
        prev.filter((item) => item.id !== id)
      );
    } catch (error) {
      console.error("删除失败:", error);
    }
  };

  const handleDeleteTask = async (id) => {
    const firstConfirm = window.confirm("确定要删除这个任务吗？");
    if (!firstConfirm) return;

    const secondConfirm = window.confirm(
      "删除后不可恢复，是否继续？"
    );
    if (!secondConfirm) return;

    try {
      await fetch(`http://localhost:3001/api/tasks/${id}`, {
        method: "DELETE",
      });
      setTasks((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      console.error("删除任务失败:", error);
    }
  };

  const handleAddTask = async () => {
    try {
      setTaskError("");
      if (!taskForm.student_id || !taskForm.title.trim()) {
        setTaskError("请填写学生ID和任务名称。");
        return;
      }

      const res = await fetch("http://localhost:3001/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...taskForm,
          student_id: Number(taskForm.student_id),
        }),
      });

      if (!res.ok) {
        const errorMessage = await parseErrorResponse(res);
        setTaskError(errorMessage);
        return;
      }

      const data = await res.json();
      if (!data.success) {
        setTaskError(data.message || "创建任务失败");
        return;
      }

      setTasks((prev) => [data.data, ...prev]);
      setShowTaskModal(false);
      setTaskForm({
        student_id: "",
        title: "",
        description: "",
        type: "daily",
        task_date: "",
        exp_reward: 0,
        reward: "",
        reward_type: "exp",
        reward_data: { attribute: "chinese", value: 0 },
        target: 1,
      });
    } catch (error) {
      console.error("保存任务失败:", error);
      setTaskError("保存任务失败，请重试。");
    }
  };

  const handleEdit = (student) => {
    setStudentForm({
      id: student.id,
      name: student.name || "",
      title: student.title || "",
      avatar: student.avatar || "😀",
      theme: student.theme || "blue",
      level: student.level || 1,
      exp: student.exp || 0,
      max_exp: student.max_exp || 100,
      score: student.score || 0,

      stats: student.stats || {
        chinese: 0,
        math: 0,
        english: 0,
        stamina: 0,
        discipline: 0,
        speed: 0,
        charisma: 0,
      },

      tasks: student.tasks || [],
      buffs: student.buffs || [],
    });

    setIsEditMode(true);
    setShowAddModal(true);
  };

  const handleAddStudent = async () => {
    try {
      const method = isEditMode ? "PUT" : "POST";

      const url = isEditMode
        ? `http://localhost:3001/api/students/${studentForm.id}`
        : "http://localhost:3001/api/students";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(studentForm),
      });

      const data = await res.json();

      if (isEditMode) {
        setStudents((prev) =>
          prev.map((item) =>
            item.id === studentForm.id
              ? data.data
              : item
          )
        );
      } else {
        setStudents((prev) => [data.data, ...prev]);
      }

      setStudentForm({
        id: null,
        name: "",
        title: "🌟 新成员",
        avatar: "😀",
        theme: "blue",
        level: 1,
        exp: 0,
        max_exp: 100,
        score: 0,

        stats: {
          chinese: 0,
          math: 0,
          english: 0,
          stamina: 0,
          discipline: 0,
          speed: 0,
          charisma: 0,
        },

        tasks: [],
        buffs: [],
      });

      setIsEditMode(false);
      setShowAddModal(false);
    } catch (error) {
      console.error("保存失败:", error);
    }
  };
  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: "#f4f7fb",
      }}
    >
      {/* 左侧边栏 */}
      <div
        style={{
          width: "260px",
          background: "linear-gradient(180deg,#081225,#0d1b3d)",
          color: "white",
          padding: "30px 20px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxShadow: "4px 0 20px rgba(0,0,0,0.1)",
        }}
      >
        <div>
          {/* Logo */}
          <div style={{ marginBottom: "50px" }}>
            <h1
              style={{
                fontSize: "30px",
                margin: 0,
                fontWeight: "bold",
              }}
            >
              🎮 班级系统
            </h1>

            <p
              style={{
                color: "#94a3b8",
                marginTop: "10px",
                fontSize: "14px",
              }}
            >
              我是确认一下的
            </p>
          </div>

          {/* 菜单 */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "15px",
            }}
          >
            {menuList.map((item, index) => (
              <div
                key={index}
                onClick={() => setActiveMenu(index)}
                style={{
                  background:
                    activeMenu === index
                      ? "linear-gradient(90deg,#2563eb,#3b82f6)"
                      : "transparent",
                  padding: "18px 20px",
                  borderRadius: "16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  transition: "0.2s",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    fontSize: "20px",
                    fontWeight: "600",
                  }}
                >
                  <span>{item.icon}</span>
                  <span>{item.title}</span>
                </div>

                <span
                  style={{
                    color: "#cbd5e1",
                    fontSize: "20px",
                  }}
                >
                  ›
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 底部 */}
        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: "20px",
          }}
        >
          <div
            style={{
              padding: "16px 20px",
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              cursor: "pointer",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                fontSize: "18px",
              }}
            >
              <span>⚙️</span>
              <span>系统设置</span>
            </div>

            <span style={{ color: "#cbd5e1" }}>›</span>
          </div>
        </div>
      </div>

      {/* 右侧内容区 */}
      <div
        style={{
          flex: 1,
          padding: "40px",
        }}
      >
        <h1
          style={{
            fontSize: "36px",
            marginBottom: "20px",
            color: "#1e293b",
          }}
        >
          {menuList[activeMenu].title}
        </h1>

        <div
          style={{
            background: "white",
            borderRadius: "20px",
            padding: "40px",
            minHeight: "500px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
          }}
        >
          <>
  {activeMenu === 0 ? (
    <div>
      {/* 顶部工具栏 */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "25px",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <h2
          style={{
            margin: 0,
            color: "#1e293b",
          }}
        >
          学生列表
        </h2>

        <div
          style={{
            display: "flex",
            gap: "12px",
            alignItems: "center",
            flex: 1,
            minWidth: "320px",
          }}
        >
          <input
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                fetchStudents(searchKeyword);
              }
            }}
            placeholder="搜索学生姓名或ID"
            style={{
              flex: 1,
              padding: "12px 16px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              fontSize: "15px",
              outline: "none",
            }}
          />

          <button
            onClick={() => {
              setCurrentPage(1);
              fetchStudents(searchKeyword);
            }}
            style={{
              background: "#0f172a",
              color: "white",
              border: "none",
              padding: "12px 18px",
              borderRadius: "12px",
              cursor: "pointer",
              fontWeight: "600",
            }}
          >
            搜索
          </button>

          <button
            onClick={() => {
              setSearchKeyword("");
              setCurrentPage(1);
              fetchStudents();
            }}
            style={{
              background: "#e2e8f0",
              color: "#1e293b",
              border: "none",
              padding: "12px 18px",
              borderRadius: "12px",
              cursor: "pointer",
              fontWeight: "600",
            }}
          >
            重置
          </button>
        </div>

        <button
          onClick={() => {
            setIsEditMode(false);

            setStudentForm({
              id: null,
              name: "",
              title: "🌟 新成员",
              avatar: "😀",
              theme: "blue",
              level: 1,
              exp: 0,
              max_exp: 100,
              score: 0,

              stats: {
                chinese: 0,
                math: 0,
                english: 0,
                stamina: 0,
                discipline: 0,
                speed: 0,
                charisma: 0,
              },

              tasks: [],
              buffs: [],
            });

            setShowAddModal(true);
          }}
          style={{
            background: "#2563eb",
            color: "white",
            border: "none",
            padding: "12px 20px",
            borderRadius: "12px",
            cursor: "pointer",
            fontSize: "15px",
            fontWeight: "600",
          }}
        >
          + 添加学生
        </button>
      </div>

      {/* 表格 */}
      <div
        style={{
          overflowX: "auto",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
          }}
        >
          <thead>
            <tr
              style={{
                background: "#f1f5f9",
                textAlign: "left",
              }}
            >
              <th style={{ padding: "16px" }}>ID</th>
              <th style={{ padding: "16px" }}>姓名</th>
              <th style={{ padding: "16px" }}>等级</th>
              <th style={{ padding: "16px" }}>经验值</th>
              <th style={{ padding: "16px" }}>称号</th>
              <th style={{ padding: "16px" }}>状态</th>
              <th style={{ padding: "16px" }}>操作</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
  <tr>
    <td
      colSpan="7"
      style={{
        padding: "30px",
        textAlign: "center",
      }}
    >
      加载中...
    </td>
  </tr>
) : currentStudents.length === 0 ? (
  <tr>
    <td
      colSpan="7"
      style={{
        padding: "30px",
        textAlign: "center",
      }}
    >
      暂无学生数据
    </td>
  </tr>
) : (
  currentStudents.map((student) => (
              <tr
                key={student.id}
                style={{
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <td style={{ padding: "16px" }}>{student.id}</td>
                <td style={{ padding: "16px" }}>{student.name}</td>
                <td style={{ padding: "16px" }}>
                  Lv.{student.level || 1}
                </td>
                <td style={{ padding: "16px" }}>
                  {student.exp || 0}
                </td>
                <td style={{ padding: "16px" }}>{student.title}</td>
                <td style={{ padding: "16px" }}>
                  {student.theme || "blue"}
                </td>

                <td
                  style={{
                    padding: "16px",
                    display: "flex",
                    gap: "10px",
                  }}
                >
                  <button
                    onClick={() => setSelectedStudent(student)}
                    style={{
                      padding: "8px 14px",
                      border: "none",
                      borderRadius: "8px",
                      background: "#0ea5e9",
                      color: "white",
                      cursor: "pointer",
                    }}
                  >
                    详情
                  </button>

                  <button
                    onClick={() => handleEdit(student)}
                    style={{
                      padding: "8px 14px",
                      border: "none",
                      borderRadius: "8px",
                      background: "#f59e0b",
                      color: "white",
                      cursor: "pointer",
                    }}
                  >
                    修改
                  </button>

                  <button
                    onClick={() => handleDelete(student.id)}
                    style={{
                      padding: "8px 14px",
                      border: "none",
                      borderRadius: "8px",
                      background: "#ef4444",
                      color: "white",
                      cursor: "pointer",
                    }}
                  >
                    删除
                  </button>
                </td>
              </tr>
            ))
)}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <div
        style={{
          marginTop: "30px",
          display: "flex",
          justifyContent: "center",
          gap: "10px",
        }}
      >
        {Array.from({ length: totalPages }, (_, index) => (
          <button
            key={index}
            onClick={() => setCurrentPage(index + 1)}
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
              background:
                currentPage === index + 1 ? "#2563eb" : "#e2e8f0",
              color: currentPage === index + 1 ? "white" : "#1e293b",
              fontWeight: "600",
            }}
          >
            {index + 1}
          </button>
        ))}
      </div>

      {/* 详情弹窗 */}
      {selectedStudent && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "30px",
              width: "420px",
            }}
          >
            <h2>学生详情</h2>

            <p>
              头像：{selectedStudent.avatar}
            </p>

            <p>
              姓名：{selectedStudent.name}
            </p>
            <p>等级：Lv.{selectedStudent.level || 1}</p>
            <p>经验值：{selectedStudent.exp || 0}</p>
            <p>称号：{selectedStudent.title}</p>
            <p>主题：{selectedStudent.theme}</p>
            <p>积分：{selectedStudent.score}</p>

            <div style={{ marginTop: "20px" }}>
              <h3>属性</h3>

              <p>
                语文：
                {selectedStudent.stats?.chinese || 0}
              </p>

              <p>
                数学：
                {selectedStudent.stats?.math || 0}
              </p>

              <p>
                英语：
                {selectedStudent.stats?.english || 0}
              </p>

              <p>
                体力：
                {selectedStudent.stats?.stamina || 0}
              </p>
            </div>

            <button
              onClick={() => setSelectedStudent(null)}
              style={{
                marginTop: "20px",
                background: "#2563eb",
                color: "white",
                border: "none",
                padding: "12px 20px",
                borderRadius: "12px",
                cursor: "pointer",
              }}
            >
              关闭
            </button>
          </div>
        </div>
      )}

      {/* 添加学生弹窗 */}
      {showAddModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "30px",
              width: "90vw",
              maxWidth: "900px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "10px",
              }}
            >
              <h2 style={{ margin: 0 }}>
                {isEditMode ? "修改学生" : "添加学生"}
              </h2>

              {isEditMode && (
                <div
                  style={{
                    background: "#dbeafe",
                    color: "#1d4ed8",
                    padding: "6px 12px",
                    borderRadius: "999px",
                    fontSize: "14px",
                    fontWeight: "600",
                  }}
                >
                  id: {studentForm.id}
                </div>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))",
                gap: "16px",
                marginTop: "20px",
              }}
            >
              <div>
                <div
                  style={{
                    marginBottom: "6px",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  name - 学生姓名
                </div>

                <input
                  value={studentForm.name}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      name: e.target.value,
                    })
                  }
                  placeholder="学生姓名"
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <div
                  style={{
                    marginBottom: "6px",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  title - 称号
                </div>
                <input
                  value={studentForm.title}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      title: e.target.value,
                    })
                  }
                  placeholder="称号"
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <div
                  style={{
                    marginBottom: "6px",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  avatar - 头像
                </div>
                <input
                  value={studentForm.avatar}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      avatar: e.target.value,
                    })
                  }
                  placeholder="头像 Emoji"
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <div
                  style={{
                    marginBottom: "6px",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  theme - 主题
                </div>
                <select
                  value={studentForm.theme}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      theme: e.target.value,
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    boxSizing: "border-box",
                  }}
                >
                  <option value="blue">blue</option>
                  <option value="pink">pink</option>
                  <option value="purple">purple</option>
                  <option value="green">green</option>
                </select>
              </div>

              <div>
                <div
                  style={{
                    marginBottom: "6px",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  level - 等级
                </div>
                <input
                  type="number"
                  value={studentForm.level}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      level: Number(e.target.value),
                    })
                  }
                  placeholder="等级"
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <div
                  style={{
                    marginBottom: "6px",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  exp - 当前经验值
                </div>
                <input
                  type="number"
                  value={studentForm.exp}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      exp: Number(e.target.value),
                    })
                  }
                  placeholder="经验值"
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <div
                  style={{
                    marginBottom: "6px",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  max_exp - 最大经验值
                </div>
                <input
                  type="number"
                  value={studentForm.max_exp}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      max_exp: Number(e.target.value),
                    })
                  }
                  placeholder="最大经验值"
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <div
                  style={{
                    marginBottom: "6px",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#334155",
                  }}
                >
                  score - 积分
                </div>
                <input
                  type="number"
                  value={studentForm.score}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      score: Number(e.target.value),
                    })
                  }
                  placeholder="积分"
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "16px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div
                style={{
                  gridColumn: "1 / -1",
                  marginTop: "10px",
                }}
              >
                <h3 style={{ margin: 0 }}>属性</h3>
              </div>

              {Object.keys(studentForm.stats).map((key) => (
                <div key={key}>
                  <div
                    style={{
                      marginBottom: "6px",
                      fontSize: "14px",
                      fontWeight: "600",
                      color: "#334155",
                    }}
                  >
                    属性 - {key}
                  </div>

                  <input
                    type="number"
                    value={studentForm.stats[key]}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        stats: {
                          ...studentForm.stats,
                          [key]: Number(e.target.value),
                        },
                      })
                    }
                    placeholder={key}
                    style={{
                      width: "100%",
                      padding: "12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              ))}
            </div>
            </div>
            <div
              style={{
                display: "flex",
                gap: "12px",
                marginTop: "25px",
              }}
            >
              <button
                onClick={handleAddStudent}
                style={{
                  flex: 1,
                  background: "#2563eb",
                  color: "white",
                  border: "none",
                  padding: "14px",
                  borderRadius: "12px",
                  cursor: "pointer",
                }}
              >
                {isEditMode ? "保存修改" : "确认添加"}
              </button>

              <button
                onClick={() => setShowAddModal(false)}
                style={{
                  flex: 1,
                  background: "#e2e8f0",
                  color: "#1e293b",
                  border: "none",
                  padding: "14px",
                  borderRadius: "12px",
                  cursor: "pointer",
                }}
              >
                取消
              </button>
            </div>
        </div>
      )}
    </div>
  ) : activeMenu === 1 ? (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "25px",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <h2
          style={{
            margin: 0,
            color: "#1e293b",
          }}
        >
          任务列表（最新20条）
        </h2>

        <div
          style={{
            display: "flex",
            gap: "12px",
            alignItems: "center",
            flex: 1,
            minWidth: "320px",
          }}
        >
          <input
            value={taskSearchKeyword}
            onChange={(e) => setTaskSearchKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setTaskSearchKeyword(e.target.value);
              }
            }}
            placeholder="搜索学生姓名或ID"
            style={{
              flex: 1,
              padding: "12px 16px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              fontSize: "15px",
              outline: "none",
            }}
          />

          <button
            onClick={() => setTaskSearchKeyword(taskSearchKeyword.trim())}
            style={{
              background: "#0f172a",
              color: "white",
              border: "none",
              padding: "12px 18px",
              borderRadius: "12px",
              cursor: "pointer",
              fontWeight: "600",
            }}
          >
            搜索
          </button>

          <button
            onClick={() => {
              setTaskSearchKeyword("");
            }}
            style={{
              background: "#e2e8f0",
              color: "#1e293b",
              border: "none",
              padding: "12px 18px",
              borderRadius: "12px",
              cursor: "pointer",
              fontWeight: "600",
            }}
          >
            重置
          </button>
        </div>

        <button
          onClick={() => {
            setTaskError("");
            setTaskForm({
              student_id: "",
              title: "",
              description: "",
              type: "daily",
              task_date: today,
              start_time: "",
              end_time: "",
              exp_reward: 0,
              reward: "",
              target: 1,
            });
            setShowTaskModal(true);
          }}
          style={{
            background: "#2563eb",
            color: "white",
            border: "none",
            padding: "12px 20px",
            borderRadius: "12px",
            cursor: "pointer",
            fontSize: "15px",
            fontWeight: "600",
          }}
        >
          + 新增任务
        </button>
      </div>

      <div
        style={{
          overflowX: "auto",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
          }}
        >
          <thead>
            <tr
              style={{
                background: "#f1f5f9",
                textAlign: "left",
              }}
            >
              <th style={{ padding: "16px" }}>任务ID</th>
              <th style={{ padding: "16px" }}>学生ID</th>
              <th style={{ padding: "16px" }}>学生姓名</th>
              <th style={{ padding: "16px" }}>任务名称</th>
              <th style={{ padding: "16px" }}>类型</th>
              <th style={{ padding: "16px" }}>奖励经验</th>
              <th style={{ padding: "16px" }}>奖励类型</th>
              <th style={{ padding: "16px" }}>奖励内容</th>
              <th style={{ padding: "16px" }}>目标</th>
              <th style={{ padding: "16px" }}>日期</th>
              <th style={{ padding: "16px" }}>开始时间</th>
              <th style={{ padding: "16px" }}>结束时间</th>
              <th style={{ padding: "16px" }}>状态</th>
              <th style={{ padding: "16px" }}>操作</th>
            </tr>
          </thead>

          <tbody>
            {loadingTasks ? (
              <tr>
                <td colSpan="14" style={{ padding: "30px", textAlign: "center" }}>
                  加载中...
                </td>
              </tr>
            ) : displayTasks.length === 0 ? (
              <tr>
                <td colSpan="14" style={{ padding: "30px", textAlign: "center" }}>
                  暂无任务数据
                </td>
              </tr>
            ) : (
              displayTasks.map((task) => (
                <tr key={task.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "16px" }}>{task.id}</td>
                  <td style={{ padding: "16px" }}>{task.student_id}</td>
                  <td style={{ padding: "16px" }}>
                    {studentsById[task.student_id] || "未知学生"}
                  </td>
                  <td style={{ padding: "16px" }}>{task.title}</td>
                  <td style={{ padding: "16px" }}>{task.type || "daily"}</td>
                  <td style={{ padding: "16px" }}>{task.exp_reward || 0}</td>
                  <td style={{ padding: "16px" }}>
                    {task.reward_type === "exp" && "💰 经验"}
                    {task.reward_type === "stats" && "📊 属性"}
                    {task.reward_type === "score" && "⭐ 分数"}
                    {task.reward_type === "title" && "🏅 称号"}
                    {!task.reward_type && "-"}
                  </td>
                  <td style={{ padding: "16px" }}>{task.reward || "-"}</td>
                  <td style={{ padding: "16px" }}>{task.target ?? "-"}</td>
                  <td style={{ padding: "16px" }}>
                    {task.task_date ? new Date(task.task_date).toLocaleDateString() : "-"}
                  </td>
                  <td style={{ padding: "16px" }}>
                    {task.start_time ? new Date(task.start_time).toLocaleString() : "-"}
                  </td>
                  <td style={{ padding: "16px" }}>
                    {task.end_time ? new Date(task.end_time).toLocaleString() : "-"}
                  </td>
                  <td style={{ padding: "16px" }}>
                    <span style={getTaskStatusStyle(task.status)}>
                      {getTaskStatusLabel(task.status)}
                    </span>
                  </td>
                  <td style={{ padding: "16px", display: "flex", gap: "10px" }}>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      style={{
                        padding: "8px 14px",
                        border: "none",
                        borderRadius: "8px",
                        background: "#ef4444",
                        color: "white",
                        cursor: "pointer",
                      }}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showTaskModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "30px",
              width: "90vw",
              maxWidth: "700px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "10px",
              }}
            >
              <h2 style={{ margin: 0 }}>新增任务</h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))",
                gap: "16px",
                marginTop: "20px",
              }}
            >
              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  student_id - 学生ID
                </div>
                <select
                  value={taskForm.student_id}
                  onChange={(e) => setTaskForm({ ...taskForm, student_id: e.target.value })}
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                >
                  <option value="">请选择学生</option>
                  {Object.entries(studentsById).map(([id, name]) => (
                    <option key={id} value={id}>
                      {id} - {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  title - 任务名称
                </div>
                <input
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="任务名称"
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  description - 任务描述
                </div>
                <textarea
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="任务描述"
                  rows={4}
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>

              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  type - 任务类型
                </div>
                <select
                  value={taskForm.type}
                  onChange={(e) => setTaskForm({ ...taskForm, type: e.target.value })}
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                >
                  <option value="daily">每日任务</option>
                  <option value="special">特殊任务</option>
                </select>
              </div>

              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  task_date - 任务日期
                </div>
                <input
                  type="date"
                  value={taskForm.task_date}
                  onChange={(e) => setTaskForm({ ...taskForm, task_date: e.target.value })}
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  start_time - 开始时间
                </div>
                <input
                  type="datetime-local"
                  value={taskForm.start_time}
                  onChange={(e) => setTaskForm({ ...taskForm, start_time: e.target.value })}
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  end_time - 结束时间
                </div>
                <input
                  type="datetime-local"
                  value={taskForm.end_time}
                  onChange={(e) => setTaskForm({ ...taskForm, end_time: e.target.value })}
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  exp_reward - 经验奖励
                </div>
                <input
                  type="number"
                  value={taskForm.exp_reward}
                  onChange={(e) => setTaskForm({ ...taskForm, exp_reward: Number(e.target.value) })}
                  placeholder="经验奖励"
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  reward - 奖励内容
                </div>
                <input
                  value={taskForm.reward}
                  onChange={(e) => setTaskForm({ ...taskForm, reward: e.target.value })}
                  placeholder="奖励内容"
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  target - 目标数量
                </div>
                <input
                  type="number"
                  value={taskForm.target}
                  onChange={(e) => setTaskForm({ ...taskForm, target: Number(e.target.value) })}
                  placeholder="目标数量"
                  style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                  reward_type - 奖励类型
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: "10px" }}>
                  {["exp", "stats", "score", "title"].map((type) => (
                    <button
                      key={type}
                      onClick={() => setTaskForm({ ...taskForm, reward_type: type, reward_data: getDefaultRewardData(type) })}
                      style={{
                        padding: "12px",
                        borderRadius: "8px",
                        border: taskForm.reward_type === type ? "2px solid #2563eb" : "1px solid #cbd5e1",
                        background: taskForm.reward_type === type ? "#dbeafe" : "#fff",
                        cursor: "pointer",
                        fontWeight: "600",
                        color: taskForm.reward_type === type ? "#2563eb" : "#475569",
                      }}
                    >
                      {type === "exp" && "💰 经验"}
                      {type === "stats" && "📊 属性"}
                      {type === "score" && "⭐ 分数"}
                      {type === "title" && "🏅 称号"}
                    </button>
                  ))}
                </div>
              </div>

              {taskForm.reward_type === "stats" && (
                <>
                  <div>
                    <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                      属性名称
                    </div>
                    <select
                      value={taskForm.reward_data?.attribute || "chinese"}
                      onChange={(e) =>
                        setTaskForm({
                          ...taskForm,
                          reward_data: { ...taskForm.reward_data, attribute: e.target.value },
                        })
                      }
                      style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                    >
                      <option value="chinese">语文</option>
                      <option value="math">数学</option>
                      <option value="english">英语</option>
                      <option value="stamina">耐力</option>
                      <option value="discipline">纪律</option>
                      <option value="speed">速度</option>
                      <option value="charisma">魅力</option>
                    </select>
                  </div>

                  <div>
                    <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                      属性增加值
                    </div>
                    <input
                      type="number"
                      value={taskForm.reward_data?.value || 0}
                      onChange={(e) =>
                        setTaskForm({
                          ...taskForm,
                          reward_data: { ...taskForm.reward_data, value: Number(e.target.value) },
                        })
                      }
                      placeholder="属性增加值"
                      style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                    />
                  </div>
                </>
              )}

              {taskForm.reward_type === "score" && (
                <div>
                  <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                    分数奖励
                  </div>
                  <input
                    type="number"
                    value={taskForm.reward_data?.value || 0}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        reward_data: { value: Number(e.target.value) },
                      })
                    }
                    placeholder="分数奖励"
                    style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                  />
                </div>
              )}

              {taskForm.reward_type === "title" && (
                <div>
                  <div style={{ marginBottom: "6px", fontSize: "14px", fontWeight: "600", color: "#334155" }}>
                    称号名称
                  </div>
                  <input
                    value={taskForm.reward_data?.title || ""}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        reward_data: { title: e.target.value },
                      })
                    }
                    placeholder="称号名称"
                    style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1", fontSize: "16px", boxSizing: "border-box" }}
                  />
                </div>
              )}
            </div>

            {taskError && (
              <div style={{ marginTop: "16px", color: "#b91c1c" }}>
                {taskError}
              </div>
            )}

            <div style={{ display: "flex", gap: "12px", marginTop: "25px" }}>
              <button
                onClick={handleAddTask}
                style={{
                  flex: 1,
                  background: "#2563eb",
                  color: "white",
                  border: "none",
                  padding: "14px",
                  borderRadius: "12px",
                  cursor: "pointer",
                }}
              >
                确认添加
              </button>
              <button
                onClick={() => setShowTaskModal(false)}
                style={{
                  flex: 1,
                  background: "#e2e8f0",
                  color: "#1e293b",
                  border: "none",
                  padding: "14px",
                  borderRadius: "12px",
                  cursor: "pointer",
                }}
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  ) : (
    <div>
      当前正在查看：{menuList[activeMenu].title}
    </div>
  )}
</>
        </div>
      </div>
    </div>
  );
}