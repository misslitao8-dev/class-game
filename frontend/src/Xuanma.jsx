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
  "学生1", "学生2", "学生3", "学生4", "学生5",
  "学生6", "学生7", "学生8", "学生9", "学生10",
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
    saved && Array.isArray(saved.teams) && saved.teams.length === 5 ? saved.teams : DEFAULT_TEAMS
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ teams, students, history }));
    } catch {}
  }, [teams, students, history]);

  const currentTeamIdx = history.length % 5;
  const currentTeam = teams[currentTeamIdx] || DEFAULT_TEAMS[0];
  const availableStudents = students.filter((s) => s.pickedByTeamId === null);
  const allPicked = students.length > 0 && availableStudents.length === 0;

  const updateTeamName = (teamId, val) => {
    setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, name: val } : t)));
  };

  const updateStudentName = (stuId, val) => {
    setStudents((prev) => prev.map((s) => (s.id === stuId ? { ...s, name: val } : s)));
    setTeams((prev) =>
      prev.map((t) => ({
        ...t,
        members: t.members.map((m) => (m.id === stuId ? { ...m, name: val } : m)),
      }))
    );
  };

  const addStudent = (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setStudents((prev) => [...prev, { id: makeId(), name, pickedByTeamId: null }]);
    setNewName("");
  };

  const batchImport = () => {
    const names = batchText.split(/[\n,，、\s]+/).map((s) => s.trim()).filter(Boolean);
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
      prev.map((s) => (s.id === stu.id ? { ...s, pickedByTeamId: targetTeam.id } : s))
    );
    setTeams((prev) =>
      prev.map((t, idx) =>
        idx === currentTeamIdx
          ? { ...t, members: [...t.members, { id: stu.id, name: displayName }] }
          : t
      )
    );
    setHistory((prev) => [...prev, { studentId: stu.id, teamId: targetTeam.id }]);
  };

  const undoPick = () => {
    if (!history.length) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setStudents((prev) =>
      prev.map((s) => (s.id === last.studentId ? { ...s, pickedByTeamId: null } : s))
    );
    setTeams((prev) =>
      prev.map((t) =>
        t.id === last.teamId
          ? { ...t, members: t.members.filter((m) => m.id !== last.studentId) }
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
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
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
          <h1 style={styles.title}>选马分队</h1>
          <p style={styles.sub}>已选 {students.length - availableStudents.length} / {students.length} 人</p>
        </div>
        <div style={styles.banner}>
          {allPicked ? (
            <span style={styles.done}>全部学生已选完！</span>
          ) : (
            <>
              <span>当前轮到：</span>
              <strong style={styles.teamHighlight}>{currentTeam.name.trim() || `第${currentTeamIdx + 1}队`}</strong>
              <span style={styles.hint}>（第 {currentTeamIdx + 1} / 5 队）</span>
            </>
          )}
        </div>
        <div style={styles.btns}>
          <button type="button" onClick={undoPick} disabled={!history.length} style={{ ...styles.btn, ...(!history.length ? styles.disabled : styles.sec) }}>撤回</button>
          <button type="button" onClick={clearDraft} style={{ ...styles.btn, ...styles.warn }}>清空分队</button>
          <button type="button" onClick={copyResult} style={{ ...styles.btn, ...styles.pri }}>{copied ? "已复制" : "复制结果"}</button>
          <button type="button" onClick={resetAll} style={{ ...styles.btn, ...styles.ghost }}>恢复默认</button>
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
                <div key={team.id} style={{ ...styles.teamCard, ...(active ? styles.teamActive : null) }}>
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
                        <span key={m.id} style={styles.chip}>{i + 1}. {m.name}</span>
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
            <h2 style={styles.panelTitle}>学生列表（待选 {availableStudents.length} 人）</h2>
            <button type="button" onClick={() => setShowBatch((v) => !v)} style={{ ...styles.btn, ...styles.sec, ...styles.sm }}>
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
                <button type="button" onClick={batchImport} style={{ ...styles.btn, ...styles.pri, ...styles.sm }}>确认添加</button>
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
            <button type="submit" style={{ ...styles.btn, ...styles.pri, ...styles.sm }}>+ 添加</button>
          </form>

          <div style={styles.stuGrid}>
            {students.map((stu) => {
              const picked = stu.pickedByTeamId !== null;
              const tIdx = teams.findIndex((t) => t.id === stu.pickedByTeamId);
              const tObj = tIdx >= 0 ? teams[tIdx] : null;
              return (
                <div key={stu.id} style={{ ...styles.stuCard, ...(picked ? styles.stuPicked : styles.stuReady) }}>
                  <div style={styles.row}>
                    <input
                      type="text"
                      value={stu.name}
                      disabled={picked}
                      onChange={(e) => updateStudentName(stu.id, e.target.value)}
                      style={{ ...styles.stuInput, ...(picked ? styles.stuInputPicked : null) }}
                    />
                    {!picked && (
                      <button type="button" onClick={() => deleteStudent(stu.id)} style={styles.del}>×</button>
                    )}
                  </div>
                  {picked ? (
                    <div style={styles.pickedText}>已入 <strong>{tObj?.name.trim() || `第${tIdx + 1}队`}</strong></div>
                  ) : (
                    <button type="button" onClick={() => pickStudent(stu)} style={styles.pickBtn}>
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
  page: { minHeight: "100vh", padding: 20, background: "#f4f6f9", color: "#1f2937", fontFamily: "sans-serif", boxSizing: "border-box" },
  header: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, background: "#fff", padding: "16px 20px", borderRadius: 12, marginBottom: 18 },
  title: { margin: 0, fontSize: 22 },
  sub: { margin: "4px 0 0", fontSize: 13, color: "#6b7280" },
  banner: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6, background: "#eff6ff", border: "1px solid #bfdbfe", padding: "10px 16px", borderRadius: 10, fontSize: 14 },
  teamHighlight: { fontSize: 16, color: "#1d4ed8" },
  hint: { fontSize: 12, color: "#6b7280" },
  done: { color: "#15803d", fontWeight: 600 },
  btns: { display: "flex", flexWrap: "wrap", gap: 8 },
  btn: { border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 500, cursor: "pointer" },
  sm: { padding: "6px 12px", fontSize: 12 },
  pri: { background: "#2563eb", color: "#fff" },
  sec: { background: "#e5e7eb", color: "#1f2937" },
  warn: { background: "#fef3c7", color: "#92400e" },
  ghost: { background: "#f3f4f6", color: "#4b5563" },
  disabled: { background: "#f3f4f6", color: "#9ca3af", cursor: "not-allowed" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 18, alignItems: "start" },
  panel: { background: "#fff", borderRadius: 12, padding: 18 },
  panelHead: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 },
  panelTitle: { margin: 0, fontSize: 17 },
  teamCol: { display: "flex", flexDirection: "column", gap: 12 },
  teamCard: { border: "1.5px solid #e5e7eb", borderRadius: 10, padding: "12px 14px", background: "#fafafa" },
  teamActive: { border: "2px solid #2563eb", background: "#eff6ff" },
  row: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8 },
  rowGap: { display: "flex", gap: 8, marginBottom: 14 },
  badge: { background: "#111827", color: "#fff", fontSize: 12, fontWeight: 600, padding: "2px 8px", borderRadius: 999 },
  input: { flex: 1, minWidth: 0, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: 13 },
  count: { fontSize: 12, color: "#4b5563", whiteSpace: "nowrap" },
  activeTag: { background: "#2563eb", color: "#fff", fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 999, whiteSpace: "nowrap" },
  chips: { display: "flex", flexWrap: "wrap", gap: 6, minHeight: 26, alignItems: "center" },
  chip: { background: "#fff", border: "1px solid #d1d5db", borderRadius: 6, padding: "3px 10px", fontSize: 13 },
  empty: { fontSize: 12, color: "#9ca3af" },
  batch: { background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, padding: 10, marginBottom: 12 },
  textarea: { width: "100%", boxSizing: "border-box", borderRadius: 6, border: "1px solid #d1d5db", padding: 8, fontSize: 13 },
  right: { display: "flex", justifyContent: "flex-end", marginTop: 8 },
  stuGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 },
  stuCard: { borderRadius: 10, padding: 10, display: "flex", flexDirection: "column", gap: 8 },
  stuReady: { border: "1px solid #d1d5db", background: "#fff" },
  stuPicked: { border: "1px solid #e5e7eb", background: "#f3f4f6", opacity: 0.75 },
  stuInput: { flex: 1, minWidth: 0, padding: "5px 8px", borderRadius: 6, border: "1px solid #e5e7eb", fontSize: 13, background: "#f9fafb" },
  stuInputPicked: { background: "transparent", borderColor: "transparent" },
  del: { border: "none", background: "transparent", color: "#9ca3af", fontSize: 16, cursor: "pointer", padding: "0 4px" },
  pickBtn: { width: "100%", padding: "6px 8px", borderRadius: 6, border: "none", background: "#10b981", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" },
  pickedText: { fontSize: 12, color: "#4b5563", textAlign: "center", padding: "4px 0" },
};
