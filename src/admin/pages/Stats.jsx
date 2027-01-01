"use client";

import Analytics from "./Analytics.jsx";

export default function Stats() {
  const downloadBackup = async () => {
    const response = await fetch("/api/backup/export");
    if (!response.ok) {
      alert("Could not download backup");
      return;
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bookshelf-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="home-actions" style={{ marginBottom: 16 }}>
        <button type="button" className="btn-secondary" onClick={downloadBackup}>Download backup</button>
      </div>
      <Analytics />
    </div>
  );
}
