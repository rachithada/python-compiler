import { useState } from "react";
import Editor from "@monaco-editor/react";
import "./App.css";

function App() {
  const API = "https://python-compiler-x4ug.onrender.com";

  const [files, setFiles] = useState([{ name: "main.py", code: "" }]);
  const [activeIndex, setActiveIndex] = useState(0);

  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  const [username, setUsername] = useState("");
  const [inputName, setInputName] = useState("");
  const [showModal, setShowModal] = useState(true);

  // 🔥 NEW: Input support
  const [userInput, setUserInput] = useState("");

  // Tabs
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingName, setEditingName] = useState("");

  // Settings
  const [showSettings, setShowSettings] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState("monospace");

  const [shareLink, setShareLink] = useState("");
  const [message, setMessage] = useState("");

  const [importValue, setImportValue] = useState("");

  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleNameSubmit = () => {
    if (!inputName.trim()) return;

    setUsername(inputName);
    setFiles([
      {
        name: "main.py",
        code: `print("Hello ${inputName}")`,
      },
    ]);

    setActiveIndex(0);
    setShowModal(false);
  };

  const runCode = async () => {
    setLoading(true);
    setOutput("");

    try {
      const response = await fetch(`${API}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: files[activeIndex].code,
          input: userInput, // 🔥 send input
        }),
      });

      const data = await response.json();

      if (data.stderr) {
        setOutput("Error:\n" + data.stderr);
      } else {
        setOutput(data.stdout || "No output");
      }
    } catch (error) {
      setOutput("Backend connection failed");
    }

    setLoading(false);
  };

  const addNewFile = () => {
    const newFile = {
      name: `file${files.length + 1}.py`,
      code: "",
    };

    setFiles([...files, newFile]);
    setActiveIndex(files.length);
  };

  const updateCode = (value) => {
    const updatedFiles = [...files];
    updatedFiles[activeIndex].code = value || "";
    setFiles(updatedFiles);
  };

  const closeTab = (index) => {
    if (files.length === 1) return;

    const updatedFiles = files.filter((_, i) => i !== index);
    setFiles(updatedFiles);

    if (activeIndex >= updatedFiles.length) {
      setActiveIndex(updatedFiles.length - 1);
    } else if (activeIndex > index) {
      setActiveIndex(activeIndex - 1);
    }
  };

  const startRename = (index) => {
    setEditingIndex(index);
    setEditingName(files[index].name);
  };

  const saveRename = () => {
    if (!editingName.trim()) return;

    const updatedFiles = [...files];
    updatedFiles[editingIndex].name = editingName;

    setFiles(updatedFiles);
    setEditingIndex(null);
  };

  const handleExport = async () => {
    try {
      // 🔥 get current active file code safely
      const currentCode = files[activeIndex]?.code || "";

      console.log("EXPORTING:", currentCode);

      const res = await fetch(`${API}/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          files: files,
        }),
      });

      const data = await res.json();

      // 🔥 only store ID
      setShareLink(data.id);

      setMessage("✅ Code exported!");
    } catch (err) {
      console.log(err);
      setMessage("❌ Export failed");
    }
  };

  const handleImport = async () => {
    try {
      const id = importValue.trim();

      const res = await fetch(`${API}/code/${id}`);

      const data = await res.json();

      // 🔥 import ALL files
      setFiles(data.files);

      // open first tab
      setActiveIndex(0);

      setMessage("✅ Project imported!");
    } catch (err) {
      setMessage("❌ Invalid ID");
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareLink);

    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <div className="container">
      {/* Name Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Welcome 👋</h2>

            <input
              type="text"
              placeholder="Enter your name"
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleNameSubmit();
              }}
            />

            <button onClick={handleNameSubmit}>Start Coding</button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Editor Settings ⚙️</h2>

            <label>Font Size</label>
            <input
              type="number"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
            />

            <label>Font Style</label>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
            >
              <option value="monospace">Monospace</option>
              <option value="'Courier New', monospace">Courier New</option>
              <option value="'Fira Code', monospace">Fira Code</option>
              <option value="'JetBrains Mono', monospace">
                JetBrains Mono
              </option>
            </select>

            {/* Preview */}
            <div className="preview-box">
              <pre
                className="preview-code"
                style={{
                  fontFamily: fontFamily,
                  fontSize: fontSize,
                }}
              >
                {`def greet():
    print("Hello ${username || "User"}")

greet()`}
              </pre>
            </div>

            <button onClick={() => setShowSettings(false)}>Close</button>
          </div>
        </div>
      )}

      {/* SHARE MODAL */}
      {showShareModal && (
        <div
          className="share-modal-overlay"
          onClick={() => setShowShareModal(false)}
        >
          <div className="share-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="share-modal-title">Share Project</h2>

            {/* EXPORT */}
            <div className="share-section">
              <label className="share-label">Export Project</label>

              <div className="share-row">
                <button className="share-modal-btn" onClick={handleExport}>
                  Export
                </button>

                {shareLink && (
                  <>
                    <input
                      className="share-modal-input"
                      value={shareLink}
                      readOnly
                    />

                    <button
                      className={`share-modal-btn ${
                        copied ? "copy-success" : ""
                      }`}
                      onClick={handleCopy}
                    >
                      {copied ? "✔" : "Copy"}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* IMPORT */}
            <div className="share-section">
              <label className="share-label">Import Project</label>

              <div className="share-row">
                <input
                  className="share-modal-input"
                  placeholder="Paste project ID"
                  value={importValue}
                  onChange={(e) => setImportValue(e.target.value)}
                />

                <button className="share-modal-btn" onClick={handleImport}>
                  Import
                </button>
              </div>
            </div>

            {message && <p className="share-status">{message}</p>}

            <button
              className="close-share-modal"
              onClick={() => setShowShareModal(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="top-bar">
        {/* LEFT SIDE */}
        <div className="top-left">
          <button
            className="editor-title"
            onClick={() => setShowSettings(true)}
          >
            Editor
          </button>
        </div>

        {/* CENTER */}
        <div className="share-container">
          <button
            className="export-code"
            onClick={() => setShowShareModal(true)}
          >
            Share Project
          </button>
        </div>

        {/* RIGHT SIDE */}
        <div className="top-right">
          {username && <p className="welcome">Welcome, {username} 👋</p>}
        </div>
      </div>

      {!showModal && !showSettings && (
        <div className="main">
          {/* LEFT */}
          <div className="editor-panel">
            <div className="panel-header header-flex">
              <div className="tabs">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className={`tab ${
                      activeIndex === index ? "active-tab" : ""
                    }`}
                    onClick={() => setActiveIndex(index)}
                    onDoubleClick={() => startRename(index)}
                  >
                    {editingIndex === index ? (
                      <input
                        className="tab-rename-input"
                        value={editingName}
                        autoFocus
                        onChange={(e) => setEditingName(e.target.value)}
                        onBlur={saveRename}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveRename();
                        }}
                      />
                    ) : (
                      <>
                        {file.name}
                        <span
                          className="close-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            closeTab(index);
                          }}
                        >
                          ×
                        </span>
                      </>
                    )}
                  </div>
                ))}

                <button className="add-tab-btn" onClick={addNewFile}>
                  +
                </button>
              </div>

              <button
                className="run-btn small-run-btn"
                onClick={runCode}
                disabled={loading}
              >
                {loading ? "Running..." : "Run"}
              </button>
            </div>

            <div className="editor-container">
              <Editor
                height="100%"
                defaultLanguage="python"
                theme="vs-dark"
                value={files[activeIndex].code}
                onChange={updateCode}
                options={{
                  fontSize: fontSize,
                  fontFamily: fontFamily,
                  minimap: { enabled: false },
                  wordWrap: "on",
                  automaticLayout: true,
                }}
              />
            </div>
          </div>

          {/* RIGHT */}
          <div className="output-panel">
            <div className="panel-header">Output</div>

            {/* 🔥 INPUT BOX */}
            <div className="input-section">
              <label>Input</label>
              <textarea
                className="input-box"
                placeholder="Enter input (each input on new line)"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
              />
            </div>

            {/* OUTPUT */}
            <div className="output-box">{output}</div>
          </div>

          <footer className="footer">Made with ❣️ by Rachit Hada</footer>
        </div>
      )}
    </div>
  );
}

export default App;
