
import { useState, useEffect } from "react";
import "./App.css";

function getSavedData(key, defaultValue) {
  try {
    // If this page was opened from a shared link, load that call sheet first.
    const params = new URLSearchParams(window.location.hash.slice(1));
    const sharedText = params.get("share");

    if (sharedText) {
      const sharedData = JSON.parse(sharedText);

      if (
        sharedData &&
        typeof sharedData === "object" &&
        Object.prototype.hasOwnProperty.call(sharedData, key)
      ) {
        return sharedData[key];
      }
    }

    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch (error) {
    console.error("Could not load saved call sheet data:", error);
    return defaultValue;
  }
}

function App() {
  const [shoot, setShoot] = useState(() =>
    getSavedData("shoot", {
      date: "",
      location: "",
      callTime: "",
    })
  );

  const [scenes, setScenes] = useState(() =>
    getSavedData("scenes", [])
  );

  const [cast, setCast] = useState(() =>
    getSavedData("cast", [])
  );

  const [scene, setScene] = useState({
    number: "",
    description: "",
    time: "",
  });

  const [actor, setActor] = useState({
    name: "",
    character: "",
    callTime: "",
  });

  const [activeTab, setActiveTab] = useState("details");
  const [message, setMessage] = useState("");

  // AI-style plain-text scene import state
  const [sceneText, setSceneText] = useState("");
  const [importedScenes, setImportedScenes] = useState([]);

  // Save shoot information
  useEffect(() => {
    localStorage.setItem("shoot", JSON.stringify(shoot));
  }, [shoot]);

  // Save scenes
  useEffect(() => {
    localStorage.setItem("scenes", JSON.stringify(scenes));
  }, [scenes]);

  // Save cast
  useEffect(() => {
    localStorage.setItem("cast", JSON.stringify(cast));
  }, [cast]);

  // Update shoot information
  const updateShoot = (e) => {
    setShoot({
      ...shoot,
      [e.target.name]: e.target.value,
    });
  };

  // Add a single scene
  const addScene = (e) => {
    e.preventDefault();

    if (
      scene.number.trim() === "" ||
      scene.description.trim() === "" ||
      scene.time === ""
    ) {
      setMessage("Please fill all scene fields");
      return;
    }

    setScenes((prevScenes) => [
      ...prevScenes,
      { ...scene, id: Date.now() },
    ]);

    setScene({
      number: "",
      description: "",
      time: "",
    });

    setMessage("Scene added successfully!");
  };

  // Parse scenes from pasted plain text
  const parseSceneText = () => {
    const lines = sceneText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "");

    if (lines.length === 0) {
      setImportedScenes([]);
      setMessage("Please paste a scene list first.");
      return;
    }

    const parsedScenes = [];
    const invalidLines = [];

    lines.forEach((line) => {
      const match = line.match(
        /^Scene\s+(\S+)\s*[-–:]\s*(.*?)\s*[-–]\s*(\d{1,2}:\d{2})$/i
      );

      if (!match) {
        invalidLines.push(line);
        return;
      }

      const [, number, description, time] = match;
      const [hours, minutes] = time.split(":").map(Number);

      if (
        description.trim() === "" ||
        hours < 0 ||
        hours > 23 ||
        minutes < 0 ||
        minutes > 59
      ) {
        invalidLines.push(line);
        return;
      }

      parsedScenes.push({
        number,
        description: description.trim(),
        time: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
      });
    });

    if (invalidLines.length > 0) {
      setImportedScenes([]);
      setMessage(
        `${invalidLines.length} line(s) could not be read. Use the format: Scene 1 - Description - 09:00`
      );
      return;
    }

    setImportedScenes(parsedScenes);
    setMessage(`${parsedScenes.length} scenes ready to import.`);
  };

  // Import parsed scenes into the schedule
  const importScenes = () => {
    if (importedScenes.length === 0) {
      setMessage("Please preview some scenes before importing.");
      return;
    }

    const newScenes = importedScenes.map((item, index) => ({
      ...item,
      id: Date.now() + index,
    }));

    setScenes((prevScenes) => [...prevScenes, ...newScenes]);

    setImportedScenes([]);
    setSceneText("");
    setMessage(`${newScenes.length} scenes imported successfully!`);
  };

  // Create and share a link containing the current call sheet data
  const shareCallSheet = async () => {
    const shareData = { shoot, scenes, cast };
    const shareUrl =
      `${window.location.origin}${window.location.pathname}${window.location.search}` +
      `#share=${encodeURIComponent(JSON.stringify(shareData))}`;

    try {
      // Use the phone's native share menu when it is available.
      if (navigator.share) {
        await navigator.share({
          title: "Call Sheet",
          text: "Here is the call sheet.",
          url: shareUrl,
        });
        setMessage("Share link ready to send.");
        return;
      }

      // Otherwise copy the link to the clipboard.
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setMessage("Share link copied successfully!");
        return;
      }

      // Last fallback for browsers without clipboard support.
      window.prompt("Copy your call sheet link:", shareUrl);
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Sharing failed:", error);
        window.prompt("Copy your call sheet link:", shareUrl);
      }
    }
  };

  // Add cast member
  const addCast = (e) => {
    e.preventDefault();

    if (
      actor.name.trim() === "" ||
      actor.character.trim() === "" ||
      actor.callTime === ""
    ) {
      setMessage("Please fill all cast fields");
      return;
    }

    setCast((prevCast) => [
      ...prevCast,
      { ...actor, id: Date.now() },
    ]);

    setActor({
      name: "",
      character: "",
      callTime: "",
    });

    setMessage("Cast member added successfully!");
  };

  // Sort scenes by shooting time
  const sortedScenes = [...scenes].sort((a, b) =>
    a.time.localeCompare(b.time)
  );

  // Sort cast by call time
  const sortedCast = [...cast].sort((a, b) =>
    a.callTime.localeCompare(b.callTime)
  );

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <h2>
          FRAME<span>.</span>
        </h2>

        <p className="menu-title">WORKSPACE</p>

        <button
          type="button"
          className={activeTab === "details" ? "active" : ""}
          onClick={() => {
            setActiveTab("details");
            setMessage("");
          }}
        >
          Shoot Details
        </button>

        <button
          type="button"
          className={activeTab === "scenes" ? "active" : ""}
          onClick={() => {
            setActiveTab("scenes");
            setMessage("");
          }}
        >
          Scene Schedule
        </button>

        <button
          type="button"
          className={activeTab === "cast" ? "active" : ""}
          onClick={() => {
            setActiveTab("cast");
            setMessage("");
          }}
        >
          Cast
        </button>

        <button
          type="button"
          className={activeTab === "preview" ? "active" : ""}
          onClick={() => {
            setActiveTab("preview");
            setMessage("");
          }}
        >
          Call Sheet Preview
        </button>

        <div className="sidebar-bottom">
          FILM PRODUCTION
          <br />
          CALL SHEET MANAGER
        </div>
      </aside>

      {/* Main Content */}
      <main className="main">
        <header>
          <div>
            <p className="eyebrow">PRODUCTION WORKSPACE</p>
            <h1>SETLINE</h1>
          </div>

          <span className="status">● Draft</span>
        </header>

        {/* Shoot Details */}
        {activeTab === "details" && (
          <section className="panel">
            <h2>Shoot Information</h2>

            <p className="subtitle">
              Enter the general information for your shoot day.
            </p>

            <form className="form-grid">
              <label>
                Shoot Date
                <input
                  type="date"
                  name="date"
                  value={shoot.date}
                  onChange={updateShoot}
                />
              </label>

              <label>
                General Call Time
                <input
                  type="time"
                  name="callTime"
                  value={shoot.callTime}
                  onChange={updateShoot}
                />
              </label>

              <label className="full">
                Shoot Location
                <input
                  type="text"
                  name="location"
                  placeholder="Enter shooting location"
                  value={shoot.location}
                  onChange={updateShoot}
                />
              </label>
            </form>

            <button
              type="button"
              className="primary"
              onClick={() => setActiveTab("scenes")}
            >
              Continue to Scenes →
            </button>
          </section>
        )}

        {/* Scene Schedule */}
        {activeTab === "scenes" && (
          <section className="panel">
            <h2>Scene Schedule</h2>

            <p className="subtitle">
              Add scenes and their scheduled shooting times.
            </p>

            {/* Plain-text scene import */}
            <details className="import-box">
              <summary>Import Scenes from Text</summary>

              <p className="subtitle">
                Paste one scene per line using this format:
              </p>

              <p className="subtitle">
                Scene 1 - Hero enters the house - 09:00
              </p>

              <label>
                Paste scene list
                <textarea
                  rows="5"
                  placeholder={
                    "Scene 1 - Hero enters the house - 09:00\nScene 2 - Hero meets the villain - 10:30\nScene 3 - Final fight - 14:00"
                  }
                  value={sceneText}
                  onChange={(e) => {
                    setSceneText(e.target.value);
                    setImportedScenes([]);
                  }}
                />
              </label>

              <button
                type="button"
                onClick={parseSceneText}
              >
                Preview Scenes
              </button>

              {importedScenes.length > 0 && (
                <div className="list">
                  <h3>Import Preview</h3>

                  {importedScenes.map((item, index) => (
                    <div className="list-item" key={index}>
                      <div>
                        <strong>Scene {item.number}</strong>
                        <p>{item.description}</p>
                        <small>{item.time}</small>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="primary"
                    onClick={importScenes}
                  >
                    Import All Scenes
                  </button>
                </div>
              )}
            </details>

            {/* Manual scene form */}
            <form onSubmit={addScene} className="form-grid">
              <label>
                Scene Number
                <input
                  type="text"
                  value={scene.number}
                  placeholder="01"
                  onChange={(e) =>
                    setScene({
                      ...scene,
                      number: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Shooting Time
                <input
                  type="time"
                  value={scene.time}
                  onChange={(e) =>
                    setScene({
                      ...scene,
                      time: e.target.value,
                    })
                  }
                />
              </label>

              <label className="full">
                Description
                <input
                  type="text"
                  value={scene.description}
                  placeholder="Describe the scene"
                  onChange={(e) =>
                    setScene({
                      ...scene,
                      description: e.target.value,
                    })
                  }
                />
              </label>

              <button className="primary" type="submit">
                + Add Scene
              </button>
            </form>

            {message && <p className="subtitle" role="status">{message}</p>}

            <div className="list">
              {sortedScenes.map((item) => (
                <div className="list-item" key={item.id}>
                  <div>
                    <strong>Scene {item.number}</strong>
                    <p>{item.description}</p>
                    <small>{item.time}</small>
                  </div>

                  <button
                    type="button"
                    className="remove"
                    onClick={() =>
                      setScenes((prevScenes) =>
                        prevScenes.filter(
                          (scene) => scene.id !== item.id
                        )
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}

              {scenes.length === 0 && (
                <p className="subtitle">No scenes added yet.</p>
              )}
            </div>
          </section>
        )}

        {/* Cast Management */}
        {activeTab === "cast" && (
          <section className="panel">
            <h2>Cast Management</h2>

            <p className="subtitle">
              Add actors and their individual call times.
            </p>

            <form onSubmit={addCast} className="form-grid">
              <label>
                Actor Name
                <input
                  type="text"
                  value={actor.name}
                  placeholder="Actor name"
                  onChange={(e) =>
                    setActor({
                      ...actor,
                      name: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Character
                <input
                  type="text"
                  value={actor.character}
                  placeholder="Character name"
                  onChange={(e) =>
                    setActor({
                      ...actor,
                      character: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Call Time
                <input
                  type="time"
                  value={actor.callTime}
                  onChange={(e) =>
                    setActor({
                      ...actor,
                      callTime: e.target.value,
                    })
                  }
                />
              </label>

              <button className="primary" type="submit">
                + Add Cast
              </button>
            </form>

            {message && <p className="subtitle" role="status">{message}</p>}

            <div className="list">
              {sortedCast.map((item) => (
                <div className="list-item" key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <p>{item.character}</p>
                    <small>Call: {item.callTime}</small>
                  </div>

                  <button
                    type="button"
                    className="remove"
                    onClick={() =>
                      setCast((prevCast) =>
                        prevCast.filter(
                          (actor) => actor.id !== item.id
                        )
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}

              {cast.length === 0 && (
                <p className="subtitle">No cast members added yet.</p>
              )}
            </div>
          </section>
        )}

        {/* Call Sheet Preview */}
        {activeTab === "preview" && (
          <section className="panel preview">
            <div className="preview-header">
              <h2>DAILY CALL SHEET</h2>

              <div className="preview-actions">
                <button
                  type="button"
                  className="primary"
                  onClick={shareCallSheet}
                >
                  Share Call Sheet
                </button>

                <button
                  type="button"
                  className="primary print-button"
                  onClick={() => window.print()}
                >
                  Print / Save PDF
                </button>
              </div>
            </div>

            {message && (
              <p className="subtitle" role="status">
                {message}
              </p>
            )}

            <h1>FILM PRODUCTION</h1>

            <div className="preview-info">
              <p>
                <strong>Date:</strong> {shoot.date || "Not set"}
              </p>

              <p>
                <strong>Location:</strong> {shoot.location || "Not set"}
              </p>

              <p>
                <strong>General Call:</strong> {shoot.callTime || "Not set"}
              </p>
            </div>

            <h3>SCENE SCHEDULE</h3>

            {sortedScenes.length === 0 ? (
              <p>No scenes added yet.</p>
            ) : (
              sortedScenes.map((item) => (
                <div className="preview-row" key={item.id}>
                  <strong>{item.time}</strong>
                  <span>
                    Scene {item.number} — {item.description}
                  </span>
                </div>
              ))
            )}

            <h3>CAST CALL TIMES</h3>

            {sortedCast.length === 0 ? (
              <p>No cast members added yet.</p>
            ) : (
              sortedCast.map((item) => (
                <div className="preview-row" key={item.id}>
                  <strong>{item.callTime}</strong>
                  <span>
                    {item.name} — {item.character}
                  </span>
                </div>
              ))
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
