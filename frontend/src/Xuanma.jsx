import { useEffect, useState } from "react";

const STORAGE_KEY = "xuanma_draft_state_v1";

const DEFAULT_TEAMS = [
  { id: 1, name: "第一队", members: [] },
  { id: 2, name: "第二队", members: [] },
  { id: 3, name: "第三队", members: [] },
  { id: 4, name: "第四队", members: [] },
  { id: 5, name: "第五队", members: [] },
];

const DEFAULT_STUDENTS = [
  "学生1",
  "学生2",
  "学生3",
  "学生4",
  "学生5",
  "学生6",
  "学生7",
  "学生8",
  "学生9",
  "学生10",
];

function makeId() {
  return `stu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeStudents(names = DEFAULT_STUDENTS) {
  return names.map((name) => ({ id: makeId(), name, pickedByTeamId: null }));
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Xuanma() {
  const saved = loadSaved();
  const [teams, setTeams] = useState(() =>
    saved && Array.isArray(saved.teams) && saved.teams.length === 5
      ? saved.teams
      : DEFAULT_TEAMS
  );
  const [students, setStudents] = useState(() =>
    saved && Array.isArray(saved.students) ? saved.students : makeStudents()
  );
  const [history, setHistory] = useState(() =>
    saved && Array.isArray(saved.history) ? saved.history : []
  );
  const [newName, setNewName] = useState("");
  const [batchText, setBatchText] = useState("");
  const [showBatch, setShowBatch] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ teams, students, history })
      );
    } catch {}
  }, [teams, students, history]);

  const currentTeamIdx = history.length % 5;
  const currentTeam = teams[currentTeamIdx] || DEFAULT_TEAMS[0];
  const availableStudents = students.filter((s) => s.pickedByTeamId === null);
  const allPicked = students.length > 0 && availableStudents.length === 0;

  const updateTeamName = (teamId, val) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, name: val } : t))
    );
  };

  const updateStudentName = (stuId, val) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === stuId ? { ...s, name: val } : s))
    );
    setTeams((prev) =>
      prev.map((t) => ({
        ...t,
        members: t.members.map((m) =>
          m.id === stuId ? { ...m, name: val } : m
        ),
      }))
    );
  };

  const addStudent = (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setStudents((prev) => [
      ...prev,
      { id: makeId(), name, pickedByTeamId: null },
    ]);
    setNewName("");
  };

  const batchImport = () => {
    const names = batchText
      .split(/[\n,，、\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!names.length) return;
    setStudents((prev) => [...prev, ...makeStudents(names)]);
    setBatchText("");
    setShowBatch(false);
  };

  const deleteStudent = (stuId) => {
    setStudents((prev) => prev.filter((s) => s.id !== stuId));
  };

  const pickStudent = (stu) => {
    if (stu.pickedByTeamId !== null) return;
    const targetTeam = teams[currentTeamIdx];
    const displayName = stu.name.trim() || "未命名学生";
    setStudents((prev) =>
      prev.map((s) =>
        s.id === stu.id ? { ...s, pickedByTeamId: targetTeam.id } : s
      )
    );
    setTeams((prev) =>
      prev.map((t, idx) =>
        idx === currentTeamIdx
          ? {
              ...t,
              members: [...t.members, { id: stu.id, name: displayName }],
            }
          : t
      )
    );
    setHistory((prev) => [
      ...prev,
      { studentId: stu.id, teamId: targetTeam.id },
    ]);
  };

  const undoPick = () => {
    if (!history.length) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setStudents((prev) =>
      prev.map((s) =>
        s.id === last.studentId ? { ...s, pickedByTeamId: null } : s
      )
    );
    setTeams((prev) =>
      prev.map((t) =>
        t.id === last.teamId
          ? {
              ...t,
              members: t.members.filter((m) => m.id !== last.studentId),
            }
          : t
      )
    );
  };

  const clearDraft = () => {
    setHistory([]);
    setStudents((prev) => prev.map((s) => ({ ...s, pickedByTeamId: null })));
    setTeams((prev) => prev.map((t) => ({ ...t, members: [] })));
  };

  const resetAll = () => {
    setHistory([]);
    setTeams(DEFAULT_TEAMS);
    setStudents(makeStudents());
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const copyResult = async () => {
    const text = teams
      .map((t, idx) => {
        const title = t.name.trim() || `第${idx + 1}队`;
        const list = t.members.length
          ? t.members.map((m) => m.name.trim() || "未命名学生").join("、")
          : "（暂无队员）";
        return `${title}（${t.members.length}人）：${list}`;
      })
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      alert(text);
    }
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.title}>学习分队选择！</h1>
          <p style={styles.sub}>
            已选 {students.length - availableStudents.length} / {students.length}{" "}
            人
          </p>
        </div>
        <div style={styles.banner}>
          {allPicked ? (
            <span style={styles.done}>全部学生已选完！</span>
          ) : (
            <>
              <span>当前轮到：</span>
              <strong style={styles.teamHighlight}>
                {currentTeam.name.trim() || `第${currentTeamIdx + 1}队`}
              </strong>
              <span style={styles.hint}>（第 {currentTeamIdx + 1} / 5 队）</span>
            </>
          )}
        </div>
        <div style={styles.btns}>
          <button
            type="button"
            onClick={undoPick}
            disabled={!history.length}
            style={{
              ...styles.btn,
              ...(!history.length ? styles.disabled : styles.sec),
            }}
          >
            撤回
          </button>
          <button
            type="button"
            onClick={clearDraft}
            style={{ ...styles.btn, ...styles.warn }}
          >
            清空分队
          </button>
          <button
            type="button"
            onClick={copyResult}
            style={{ ...styles.btn, ...styles.pri }}
          >
            {copied ? "已复制" : "复制结果"}
          </button>
          <button
            type="button"
            onClick={resetAll}
            style={{ ...styles.btn, ...styles.ghost }}
          >
            恢复默认
          </button>
        </div>
      </header>

      <main style={styles.grid}>
        <section style={styles.panel}>
          <div style={styles.panelHead}>
            <h2 style={styles.panelTitle}>队伍区域（1 ~ 5 队）</h2>
            <span style={styles.hint}>可直接改队名</span>
          </div>
          <div style={styles.teamCol}>
            {teams.map((team, idx) => {
              const active = !allPicked && idx === currentTeamIdx;
              return (
                <div
                  key={team.id}
                  style={{
                    ...styles.teamCard,
                    ...(active ? styles.teamActive : null),
                  }}
                >
                  <div style={styles.row}>
                    <span style={styles.badge}>#{idx + 1}</span>
                    <input
                      type="text"
                      value={team.name}
                      onChange={(e) => updateTeamName(team.id, e.target.value)}
                      style={styles.input}
                    />
                    <span style={styles.count}>{team.members.length} 人</span>
                    {active && <span style={styles.activeTag}>选人中</span>}
                  </div>
                  <div style={styles.chips}>
                    {team.members.length ? (
                      team.members.map((m, i) => (
                        <span key={m.id} style={styles.chip}>
                          {i + 1}. {m.name}
                        </span>
                      ))
                    ) : (
                      <span style={styles.empty}>暂未选入学生</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section style={styles.panel}>
          <div style={styles.panelHead}>
            <h2 style={styles.panelTitle}>
              学生列表（待选 {availableStudents.length} 人）
            </h2>
            <button
              type="button"
              onClick={() => setShowBatch((v) => !v)}
              style={{ ...styles.btn, ...styles.sec, ...styles.sm }}
            >
              {showBatch ? "收起导入" : "批量导入"}
            </button>
          </div>

          {showBatch && (
            <div style={styles.batch}>
              <textarea
                rows={3}
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
                placeholder="输入多个名字，可用换行、空格、逗号、顿号分隔"
                style={styles.textarea}
              />
              <div style={styles.right}>
                <button
                  type="button"
                  onClick={batchImport}
                  style={{ ...styles.btn, ...styles.pri, ...styles.sm }}
                >
                  确认添加
                </button>
              </div>
            </div>
          )}

          <form onSubmit={addStudent} style={styles.rowGap}>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="输入新学生名字..."
              style={styles.input}
            />
            <button
              type="submit"
              style={{ ...styles.btn, ...styles.pri, ...styles.sm }}
            >
              + 添加
            </button>
          </form>

          <div style={styles.stuGrid}>
            {students.map((stu) => {
              const picked = stu.pickedByTeamId !== null;
              const tIdx = teams.findIndex((t) => t.id === stu.pickedByTeamId);
              const tObj = tIdx >= 0 ? teams[tIdx] : null;
              return (
                <div
                  key={stu.id}
                  style={{
                    ...styles.stuCard,
                    ...(picked ? styles.stuPicked : styles.stuReady),
                  }}
                >
                  <div style={styles.row}>
                    <input
                      type="text"
                      value={stu.name}
                      disabled={picked}
                      onChange={(e) =>
                        updateStudentName(stu.id, e.target.value)
                      }
                      style={{
                        ...styles.stuInput,
                        ...(picked ? styles.stuInputPicked : null),
                      }}
                    />
                    {!picked && (
                      <button
                        type="button"
                        onClick={() => deleteStudent(stu.id)}
                        style={styles.del}
                      >
                        ×
                      </button>
                    )}
                  </div>
                  {picked ? (
                    <div style={styles.pickedText}>
                      已入{" "}
                      <strong>
                        {tObj?.name.trim() || `第${tIdx + 1}队`}
                      </strong>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => pickStudent(stu)}
                      style={styles.pickBtn}
                    >
                      选入 {currentTeam.name.trim() || `第${currentTeamIdx + 1}队`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    width: "100%",
    padding: "clamp(16px, 2vw, 32px)",
    background: "#f4f6f9",
    color: "#1f2937",
    fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif',
    boxSizing: "border-box",
  },
  header: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "clamp(12px, 1.5vw, 24px)",
    background: "#fff",
    padding: "clamp(16px, 1.8vw, 28px) clamp(20px, 2.2vw, 36px)",
    borderRadius: 16,
    marginBottom: "clamp(16px, 2vw, 28px)",
  },
  title: {
    margin: 0,
    fontSize: "clamp(30px, 2.8vw, 48px)",
    fontWeight: 900,
    color: "#1d4ed8",
    letterSpacing: "2px",
    lineHeight: 1.2,
  },
  sub: {
    margin: "6px 0 0",
    fontSize: "clamp(15px, 1.2vw, 22px)",
    color: "#6b7280",
    fontWeight: 600,
  },
  banner: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    background: "#eff6ff",
    border: "2px solid #bfdbfe",
    padding: "clamp(10px, 1.2vw, 18px) clamp(16px, 1.8vw, 28px)",
    borderRadius: 12,
    fontSize: "clamp(16px, 1.4vw, 26px)",
    fontWeight: 600,
  },
  teamHighlight: {
    fontSize: "clamp(20px, 1.8vw, 34px)",
    fontWeight: 900,
    color: "#1d4ed8",
  },
  hint: {
    fontSize: "clamp(13px, 1.05vw, 18px)",
    color: "#6b7280",
  },
  done: {
    color: "#15803d",
    fontWeight: 700,
    fontSize: "clamp(18px, 1.5vw, 28px)",
  },
  btns: {
    display: "flex",
    flexWrap: "wrap",
    gap: "clamp(8px, 1vw, 14px)",
  },
  btn: {
    border: "none",
    borderRadius: 10,
    padding: "clamp(10px, 1vw, 14px) clamp(16px, 1.4vw, 24px)",
    fontSize: "clamp(14px, 1.15vw, 20px)",
    fontWeight: 700,
    cursor: "pointer",
  },
  sm: {
    padding: "clamp(8px, 0.8vw, 12px) clamp(12px, 1.1vw, 18px)",
    fontSize: "clamp(13px, 1.05vw, 18px)",
  },
  pri: { background: "#2563eb", color: "#fff" },
  sec: { background: "#e5e7eb", color: "#1f2937" },
  warn: { background: "#fef3c7", color: "#92400e" },
  ghost: { background: "#f3f4f6", color: "#4b5563" },
  disabled: { background: "#f3f4f6", color: "#9ca3af", cursor: "not-allowed" },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(clamp(360px, 42vw, 680px), 1fr))",
    gap: "clamp(16px, 2vw, 28px)",
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    borderRadius: 16,
    padding: "clamp(18px, 2vw, 30px)",
  },
  panelHead: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: "clamp(14px, 1.5vw, 22px)",
  },
  panelTitle: {
    margin: 0,
    fontSize: "clamp(20px, 1.6vw, 30px)",
    fontWeight: 800,
    color: "#111827",
  },
  teamCol: {
    display: "flex",
    flexDirection: "column",
    gap: "clamp(12px, 1.2vw, 18px)",
  },
  teamCard: {
    border: "2px solid #e5e7eb",
    borderRadius: 12,
    padding: "clamp(14px, 1.4vw, 20px) clamp(16px, 1.6vw, 24px)",
    background: "#fafafa",
  },
  teamActive: {
    border: "3px solid #2563eb",
    background: "#eff6ff",
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  rowGap: {
    display: "flex",
    gap: 10,
    marginBottom: "clamp(14px, 1.5vw, 20px)",
  },
  badge: {
    background: "#111827",
    color: "#fff",
    fontSize: "clamp(14px, 1.1vw, 20px)",
    fontWeight: 700,
    padding: "4px 12px",
    borderRadius: 999,
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: "clamp(8px, 0.9vw, 12px) clamp(12px, 1.1vw, 16px)",
    borderRadius: 8,
    border: "1.5px solid #d1d5db",
    fontSize: "clamp(16px, 1.3vw, 24px)",
    fontWeight: 700,
    color: "#111827",
    background: "#fff",
  },
  count: {
    fontSize: "clamp(14px, 1.15vw, 20px)",
    fontWeight: 700,
    color: "#4b5563",
    whiteSpace: "nowrap",
  },
  activeTag: {
    background: "#2563eb",
    color: "#fff",
    fontSize: "clamp(13px, 1vw, 18px)",
    fontWeight: 700,
    padding: "4px 12px",
    borderRadius: 999,
    whiteSpace: "nowrap",
  },
  chips: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    minHeight: 32,
    alignItems: "center",
  },
  chip: {
    background: "#fff",
    border: "1.5px solid #d1d5db",
    borderRadius: 8,
    padding: "6px 14px",
    fontSize: "clamp(15px, 1.25vw, 22px)",
    fontWeight: 700,
    color: "#111827",
  },
  empty: {
    fontSize: "clamp(14px, 1.1vw, 18px)",
    color: "#9ca3af",
  },
  batch: {
    background: "#f9fafb",
    border: "1.5px solid #e5e7eb",
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  textarea: {
    width: "100%",
    boxSizing: "border-box",
    borderRadius: 8,
    border: "1.5px solid #d1d5db",
    padding: 10,
    fontSize: "clamp(15px, 1.15vw, 20px)",
  },
  right: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: 8,
  },
  stuGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(clamp(160px, 13vw, 240px), 1fr))",
    gap: "clamp(10px, 1.1vw, 16px)",
  },
  stuCard: {
    borderRadius: 12,
    padding: "clamp(10px, 1.1vw, 16px)",
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  stuReady: {
    border: "1.5px solid #d1d5db",
    background: "#fff",
  },
  stuPicked: {
    border: "1.5px solid #e5e7eb",
    background: "#f3f4f6",
    opacity: 0.78,
  },
  stuInput: {
    flex: 1,
    minWidth: 0,
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #e5e7eb",
    fontSize: "clamp(16px, 1.25vw, 22px)",
    fontWeight: 700,
    color: "#111827",
    background: "#f9fafb",
  },
  stuInputPicked: {
    background: "transparent",
    borderColor: "transparent",
  },
  del: {
    border: "none",
    background: "transparent",
    color: "#9ca3af",
    fontSize: "clamp(18px, 1.4vw, 24px)",
    fontWeight: 700,
    cursor: "pointer",
    padding: "0 4px",
  },
  pickBtn: {
    width: "100%",
    padding: "clamp(8px, 0.85vw, 12px) 10px",
    borderRadius: 8,
    border: "none",
    background: "#10b981",
    color: "#fff",
    fontSize: "clamp(14px, 1.1vw, 19px)",
    fontWeight: 700,
    cursor: "pointer",
  },
  pickedText: {
    fontSize: "clamp(14px, 1.1vw, 19px)",
    fontWeight: 600,
    color: "#4b5563",
    textAlign: "center",
    padding: "6px 0",
  },
};