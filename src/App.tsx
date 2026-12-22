import { useMemo, useRef, useState } from "react";
import {
  buildOcpfTsv,
  groupByCheckDate,
  ocpfFilename,
  parseActBlueCsv,
  type DepositGroup,
} from "./ocpf";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function downloadTextFile(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/tab-separated-values" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [groups, setGroups] = useState<DepositGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalRowCount = useMemo(
    () => (groups ? groups.reduce((n, g) => n + g.rows.length, 0) : 0),
    [groups],
  );

  async function handleFile(file: File) {
    setError(null);
    setFileName(file.name);
    try {
      const text = await file.text();
      const rows = parseActBlueCsv(text);
      if (rows.length === 0) {
        throw new Error("No rows found in this CSV.");
      }
      const grouped = groupByCheckDate(rows);
      if (grouped.length === 0) {
        throw new Error(
          "No rows with a positive Amount and a Check Date were found.",
        );
      }
      setGroups(grouped);
    } catch (e) {
      setGroups(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  function reset() {
    setGroups(null);
    setError(null);
    setFileName(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function downloadGroup(group: DepositGroup) {
    const tsv = buildOcpfTsv(group.rows);
    downloadTextFile(ocpfFilename(group.checkDate), tsv);
  }

  return (
    <div className="app">
      <h1>ActBlue → OCPF</h1>
      <p className="subtitle">
        Upload an ActBlue contributions CSV. Rows are grouped by Check Date;
        each group can be exported as an OCPF TSV.
      </p>

      <label
        className={`dropzone${dragging ? " dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void handleFile(file);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <strong>
          {fileName ? `Loaded: ${fileName}` : "Click or drop a CSV to start"}
        </strong>
        <span className="dropzone-hint">
          ActBlue contributions export (.csv)
        </span>
      </label>

      {error && <div className="error">{error}</div>}

      {groups && (
        <>
          <div className="summary">
            {groups.length} deposit date{groups.length === 1 ? "" : "s"} ·{" "}
            {totalRowCount} contribution{totalRowCount === 1 ? "" : "s"}
            <button className="reset" onClick={reset} type="button">
              Clear
            </button>
          </div>
          <div className="groups">
            {groups.map((g) => (
              <details className="group" key={g.checkDate}>
                <summary className="group-summary">
                  <div className="summary-inner">
                    <span className="chevron" aria-hidden="true" />
                    <span className="group-date">{g.checkDate}</span>
                    <span className="amount net summary-net">
                      {currency.format(g.netAmount)}
                    </span>
                    <button
                      className="download-icon"
                      type="button"
                      aria-label={`Download OCPF for ${g.checkDate}`}
                      title={`Download ${ocpfFilename(g.checkDate)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        downloadGroup(g);
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        aria-hidden="true"
                      >
                        <path
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16"
                        />
                      </svg>
                    </button>
                  </div>
                </summary>
                <div className="group-body">
                  <div className="group-meta">
                    <div className="meta-row">
                      <span className="label">Total amount</span>
                      <span className="dots" aria-hidden="true" />
                      <span className="amount">
                        {currency.format(g.totalAmount)}
                      </span>
                    </div>
                    <div className="meta-row">
                      <span className="label">Fees</span>
                      <span className="dots" aria-hidden="true" />
                      <span className="amount">
                        −{currency.format(g.totalFee)}
                      </span>
                    </div>
                    <div className="meta-row">
                      <span className="label">Net</span>
                      <span className="dots" aria-hidden="true" />
                      <span className="amount net">
                        {currency.format(g.netAmount)}
                      </span>
                    </div>
                    <div className="meta-row">
                      <span className="label">Donations</span>
                      <span className="dots" aria-hidden="true" />
                      <span className="amount">{g.rows.length}</span>
                    </div>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
