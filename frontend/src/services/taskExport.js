import { buildBrandedPrintHtml, escapePrintHtml } from "./printDocument";

const safe = (v) => String(v ?? "").replace(/^[\s]*[=+\-@]/, "'$&");
const quote = (v) => '"' + safe(v).replaceAll('"', '""') + '"';

export function taskRows(tasks) {
  return tasks.map((t) => [
    t.taskKey,
    t.title,
    t.description,
    t.status,
    t.priority,
    t.assignee?.name || "Unassigned",
    t.project?.name || "No project",
    t.dueDate || "",
    t.createdAt || "",
    t.updatedAt || "",
    t.status !== "done" && t.dueDate && new Date(t.dueDate) < new Date() ? "Yes" : "No",
  ]);
}

const headers = [
  "Task ID", "Title", "Description", "Status", "Priority",
  "Assignee", "Project", "Due date", "Created", "Updated", "Overdue",
];

export function downloadTasks(tasks, format = "html") {
  const rows = taskRows(tasks);
  let content;
  let mime;

  if (format === "csv") {
    content = "\ufeff" + [headers, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
    mime = "text/csv;charset=utf-8";
  } else {
    const done = tasks.filter((t) => t.status === "done").length;
    const overdueCount = rows.filter((r) => r[10] === "Yes").length;
    const bodyHtml = `
      <div class="grid">
        <div class="card"><b>Total Tasks</b><strong>${tasks.length}</strong></div>
        <div class="card"><b>Completed</b><strong>${done}</strong></div>
        <div class="card"><b>Active</b><strong>${tasks.length - done}</strong></div>
        <div class="card"><b>Overdue</b><strong>${overdueCount}</strong></div>
      </div>
      <table>
        <thead><tr>${headers.map((x) => `<th>${escapePrintHtml(x)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${escapePrintHtml(x)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    `;
    content = buildBrandedPrintHtml({
      title: "Task Tracker Report",
      subtitle: `${tasks.length} total tasks exported`,
      bodyHtml,
    });
    mime = "text/html;charset=utf-8";
  }

  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `devintelligence-tasks-${new Date().toISOString().slice(0, 10)}.${format}`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
