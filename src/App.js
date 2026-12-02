
import React, { useState, useEffect } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import "./App.css";
import "./style.css";
const API_URL = "https://pinkcalender.onrender.com/api";

// Date helpers
const today = () => {
  const d = new Date();
  return formatDate(d);
};

function formatDate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return formatDate(d);
}

function displayDate(date) {
  if (!date) return "Not available";
  return new Date(date + "T12:00:00").toLocaleDateString(
    "en-IN",
    { day: "numeric", month: "long", year: "numeric" }
  );
}

function App() {
  const [page, setPage] = useState("dashboard");

  const [token, setToken] = useState(
  () => localStorage.getItem("periodToken") || ""
);

const [user, setUser] = useState(
  () => JSON.parse(localStorage.getItem("periodUser") || "null")
);

const [adminStats, setAdminStats] = useState(null);

const [authMode, setAuthMode] = useState("login");
const [resetEmail, setResetEmail] = useState("");
const [newPassword, setNewPassword] = useState("");
const [confirmNewPassword, setConfirmNewPassword] = useState("");
const [showResetPin, setShowResetPin] = useState(false);
const [showNewPassword, setShowNewPassword] = useState(false);
const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
const [resetToken, setResetToken] = useState("");

const [authName, setAuthName] = useState("");
const [authEmail, setAuthEmail] = useState("");
const [authPassword, setAuthPassword] = useState("");
const [secretPin, setSecretPin] = useState("");
const [showPassword, setShowPassword] = useState(false);
const [showConfirmPassword, setShowConfirmPassword] = useState(false);
const [savingPeriod, setSavingPeriod] = useState(false);
const [savingSymptom, setSavingSymptom] = useState(false);
const [confirmPassword, setConfirmPassword] = useState("");

  const [cycle, setCycle] = useState(
    () => localStorage.getItem("periodCycle") || "28"
  );

  const [periods, setPeriods] = useState([]);

  const [symptoms, setSymptoms] = useState([]);

  const [selectedDate, setSelectedDate] = useState(new Date());

  // Load Period and Symptoms from MongoDB

// Load Period and Symptoms from MongoDB
useEffect(() => {
  if (!token) {
    setPeriods([]);
    setSymptoms([]);
    return;
  }

  const fetchData = async () => {
    try {
      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [periodResponse, symptomResponse] = await Promise.all([
        fetch(`${API_URL}/periods`, { headers }),
        fetch(`${API_URL}/symptoms`, { headers })
      ]);

      if (
        periodResponse.status === 401 ||
        symptomResponse.status === 401
      ) {
        handleLogout();
        return;
      }

      if (!periodResponse.ok || !symptomResponse.ok) {
        throw new Error("Failed to fetch data");
      }

      const periodData = await periodResponse.json();
      const symptomData = await symptomResponse.json();

      setPeriods(periodData);
      setSymptoms(symptomData);

    } catch (error) {
      console.error("Data loading error:", error);
      alert("Unable to load data from MongoDB.");
    }
  };

  fetchData();
}, [token]);


  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState(today());

  const [symptomDate, setSymptomDate] = useState(today());
  const [mood, setMood] = useState("Happy");
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [note, setNote] = useState("");
  const [editingPeriodId, setEditingPeriodId] = useState(null);
const [editingSymptomId, setEditingSymptomId] = useState(null);


const handleRegister = async (e) => {
  e.preventDefault();

  if (authPassword !== confirmPassword) {
    alert("Passwords do not match.");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: authName,
        email: authEmail,
        password: authPassword,
        secretPin: secretPin
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Registration failed");
    }

    alert("Registration successful! Please login.");

    setAuthMode("login");
    setAuthPassword("");
    setConfirmPassword("");

  } catch (error) {
    alert(error.message);
  }
};


const handleLogin = async (e) => {
  e.preventDefault();

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: authEmail,
        password: authPassword
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed");
    }

    localStorage.setItem("periodToken", data.token);
    localStorage.setItem("periodUser", JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
    setAuthPassword("");
    setPage("dashboard");

    alert("Login successful!");

  } catch (error) {
    alert(error.message);
  }
};

const handleForgotPassword = async (e) => {
  e.preventDefault();

  if (newPassword !== confirmNewPassword) {
    alert("New Password and Confirm Password do not match");
    return;
  }

  try {
    // Step 1: Verify Secret PIN
    const verifyResponse = await fetch(
      `${API_URL}/auth/verify-reset-pin`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: resetEmail,
          secretPin: secretPin
        })
      }
    );

    const verifyData = await verifyResponse.json();

    if (!verifyResponse.ok) {
      alert(verifyData.message);
      return;
    }

    // Save Reset Token
    setResetToken(verifyData.resetToken);

    // Step 2: Reset Password
    const resetResponse = await fetch(
      `${API_URL}/auth/reset-password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          resetToken: verifyData.resetToken,
          newPassword: newPassword
        })
      }
    );

    const resetData = await resetResponse.json();

    if (!resetResponse.ok) {
      alert(resetData.message);
      return;
    }

    alert("Password reset successful! Please login.");

    setAuthMode("login");
    setAuthEmail(resetEmail);
    setResetEmail("");
    setSecretPin("");
    setNewPassword("");
    setConfirmNewPassword("");
    setResetToken("");

  } catch (error) {
    console.error("Forgot Password Error:", error);
    alert("Something went wrong. Please try again.");
  }
};

const handleLogout = () => {
  localStorage.removeItem("periodToken");
  localStorage.removeItem("periodUser");

  setToken("");
  setUser(null);
  setPeriods([]);
  setSymptoms([]);
  setAuthMode("login");
  setPage("dashboard");

  alert("Logged out successfully!");
};

const handleAdminDashboard = async () => {
  try {
    const response = await fetch(`${API_URL}/admin/stats`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to load admin dashboard");
    }

    setAdminStats(data);
    setPage("admin");

  } catch (error) {
    alert(error.message);
  }
};  

  // Latest period
  const latestPeriod = [...periods].sort(
    (a, b) => b.start.localeCompare(a.start)
  )[0];

  const nextPeriod = latestPeriod
    ? addDays(latestPeriod.start, Number(cycle))
    : null;

  const ovulationDate = nextPeriod
    ? addDays(nextPeriod, -14)
    : null;

	// Reports / Cycle Insights Calculations

const sortedPeriods = [...periods].sort(
  (a, b) => a.start.localeCompare(b.start)
);

// Average Cycle Length
const cycleIntervals = [];

for (let i = 1; i < sortedPeriods.length; i++) {
  const previousDate = new Date(
    sortedPeriods[i - 1].start + "T00:00:00"
  );

  const currentDate = new Date(
    sortedPeriods[i].start + "T00:00:00"
  );

  const days = Math.round(
    (currentDate - previousDate) / (1000 * 60 * 60 * 24)
  );

  if (days > 0) {
    cycleIntervals.push(days);
  }
}

const averageCycle = cycleIntervals.length
  ? Math.round(
      cycleIntervals.reduce((a, b) => a + b, 0) /
      cycleIntervals.length
    )
  : null;

// Average Period Duration
const periodDurations = periods.map((p) => {
  const start = new Date(p.start + "T00:00:00");
  const end = new Date(p.end + "T00:00:00");

  return Math.round(
    (end - start) / (1000 * 60 * 60 * 24)
  ) + 1;
});

const averagePeriod = periodDurations.length
  ? (
      periodDurations.reduce((a, b) => a + b, 0) /
      periodDurations.length
    ).toFixed(1)
  : null;

// Total Symptoms
const totalSymptoms = symptoms.reduce(
  (total, item) => total + (item.symptoms || []).length,
  0
);

// Most Common Mood
const moodCounts = {};

symptoms.forEach((item) => {
  moodCounts[item.mood] = (moodCounts[item.mood] || 0) + 1;
});

const commonMood = Object.keys(moodCounts).length
  ? Object.keys(moodCounts).sort(
      (a, b) => moodCounts[b] - moodCounts[a]
    )[0]
  : null;

  
const addPeriod = async (e) => {
  e.preventDefault();

  if (savingPeriod) return;
  setSavingPeriod(true);

  if (endDate < startDate) {
    alert("End date cannot be before start date.");
    return;
  }

  const exists = periods.some(
    (p) => p.start === startDate && p.id !== editingPeriodId
  );

  if (exists) {
    alert("This period start date is already saved.");
     setSavingPeriod(false);
    return;
  }

  try {
    const isEditing = editingPeriodId !== null;

    const response = await fetch(
      isEditing
        ? `${API_URL}/periods/${editingPeriodId}`
        : `${API_URL}/periods`,
      {
        method: isEditing ? "PUT" : "POST",
        headers: {
         "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
         },
        body: JSON.stringify({
          start: startDate,
          end: endDate
        })
      }
    );

    if (!response.ok) {
      throw new Error("Unable to save period record");
    }

    const savedPeriod = await response.json();

    if (isEditing) {
      setPeriods((old) =>
        old.map((p) =>
          p.id === editingPeriodId ? savedPeriod : p
        )
      );
      alert("Period record updated successfully!");
    } else {
      setPeriods((old) => [...old, savedPeriod]);
      alert("Period record saved successfully!");
    }

    setEditingPeriodId(null);
    setStartDate(today());
    setEndDate(today());

  } catch (error) {
    console.error(error);
    alert("Unable to save period record.");
      } finally {
      setSavingPeriod(false);
    }
    };

  
const addSymptom = async (e) => {
  e.preventDefault();

  if (savingSymptom) return;
  setSavingSymptom(true);

  if (selectedSymptoms.length === 0 && !note.trim()) {
    alert("Please select a symptom or enter a note.");
    return;
  }

  try {
    const isEditing = editingSymptomId !== null;

    const response = await fetch(
      isEditing
        ? `${API_URL}/symptoms/${editingSymptomId}`
        : `${API_URL}/symptoms`,
      {
        method: isEditing ? "PUT" : "POST",
        headers: {
        "Content-Type": "application/json",
         Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          date: symptomDate,
          mood,
          symptoms: selectedSymptoms,
          note
        })
      }
    );

    if (!response.ok) {
      throw new Error("Unable to save symptoms");
    }

    const savedSymptom = await response.json();

    if (isEditing) {
      setSymptoms((old) =>
        old.map((s) =>
          s.id === editingSymptomId ? savedSymptom : s
        )
      );
      alert("Symptoms updated successfully!");
    } else {
      setSymptoms((old) => [...old, savedSymptom]);
      alert("Symptoms saved successfully!");
    }

    setEditingSymptomId(null);
    setSymptomDate(today());
    setMood("Happy");
    setSelectedSymptoms([]);
    setNote("");

  } catch (error) {
    console.error(error);
    alert("Unable to save symptoms.");
  }finally {
  setSavingSymptom(false);
}
};


  // Select symptoms
  const toggleSymptom = (item) => {
    setSelectedSymptoms((old) =>
      old.includes(item)
        ? old.filter((s) => s !== item)
        : [...old, item]
    );
  };

  // Delete records
  const deletePeriod = async (id) => {
  if (window.confirm("Delete this period record?")) {
    try {
      const response = await fetch(`${API_URL}/periods/${id}`, {
      method: "DELETE",
      headers: {
      Authorization: `Bearer ${token}`
      }
    });

      if (!response.ok) {
        throw new Error("Unable to delete period");
      }

      setPeriods((old) => old.filter((p) => p.id !== id));
      alert("Period record deleted successfully!");
    } catch (error) {
      console.error(error);
      alert("Unable to delete period record.");
    }
  }
};

  const deleteSymptom = async (id) => {
  if (window.confirm("Delete this symptom record?")) {
    try {
      const response = await fetch(`${API_URL}/symptoms/${id}`, {
       method: "DELETE",
       headers: {
       Authorization: `Bearer ${token}`
       }
       });

      if (!response.ok) {
        throw new Error("Unable to delete symptoms");
      }

      setSymptoms((old) => old.filter((s) => s.id !== id));
      alert("Symptoms deleted successfully!");
    } catch (error) {
      console.error(error);
      alert("Unable to delete symptom record.");
    }
  }
};

 // Edit Period Record
const editPeriod = (period) => {
  setStartDate(period.start);
  setEndDate(period.end);
  setEditingPeriodId(period.id);
  setPage("calendar");
};

// Edit Symptoms Record
const editSymptom = (symptom) => {
  setSymptomDate(symptom.date);
  setMood(symptom.mood);
  setSelectedSymptoms(symptom.symptoms);
  setNote(symptom.note);
  setEditingSymptomId(symptom.id);
  setPage("symptoms");
};

  // Calendar date styling
  const tileClassName = ({ date, view }) => {
    if (view !== "month") return null;

    const dateString = formatDate(date);

    const isPeriod = periods.some(
      (p) =>
        dateString >= p.start &&
        dateString <= p.end
    );

    const isOvulation = ovulationDate === dateString;

    if (isPeriod) return "period-day";
    if (isOvulation) return "ovulation-day";

    return null;
  };

  const navigation = [
    { id: "dashboard", label: "Dashboard", icon: "⌂" },
    { id: "calendar", label: "Calendar", icon: "▦" },
    { id: "symptoms", label: "Symptoms", icon: "♡" },
    { id: "history", label: "History", icon: "◷" },
	 { id: "reports", label: "Reports", icon: "▤" }
  ];

  const symptomOptions = [
    "Cramps",
    "Headache",
    "Back Pain",
    "Bloating",
    "Fatigue",
    "Acne",
    "Breast Tenderness",
    "Nausea"
  ];


  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="brand-icon">♡</div>
          <h1>PeriodCare</h1>
          <p>Your personal cycle companion</p>

          {authMode === "forgot" ? (
          <form onSubmit={handleForgotPassword}>
            <h3>Forgot Password</h3>
            <p>Reset your password using your registered Email and Secret PIN.</p>

            <label>Email Address</label>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="Enter registered email"
              required
            />

            <label>6 Digit Secret PIN</label>
            <div className="password-field">
              <input
                type={showResetPin ? "text" : "password"}
                value={secretPin}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  if (value.length <= 6) {
                    setSecretPin(value);
                  }
                }}
                placeholder="Enter your 6 digit PIN"
                maxLength={6}
                inputMode="numeric"
                pattern="[0-9]{6}"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowResetPin(!showResetPin)}
              >
                {showResetPin ? "Hide" : "Show"}
              </button>
            </div>

            <label>New Password</label>
            <div className="password-field">
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                minLength={6}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? "Hide" : "Show"}
              </button>
            </div>

            <label>Confirm New Password</label>
            <div className="password-field">
              <input
                type={showConfirmNewPassword ? "text" : "password"}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm new password"
                minLength={6}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
              >
                {showConfirmNewPassword ? "Hide" : "Show"}
              </button>
            </div>

            <button type="submit" className="primary-button">
              Reset Password
            </button>
          </form>
         ) : authMode === "register" ? (
            <form onSubmit={handleRegister}>
              <label>Full Name</label>
              <input
                type="text"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                required
              />

              <label>6 Digit Secret PIN</label>
            <input
              type="password"
              value={secretPin}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "");
                if (value.length <= 6) {
                  setSecretPin(value);
                }
              }}
              placeholder="Enter 6 digit PIN"
              maxLength={6}
              inputMode="numeric"
              pattern="[0-9]{6}"
              required
            />

              <label>Password</label>
              <div className="password-field">
             <input
              type={showPassword ? "text" : "password"}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              minLength={6}
              required
             />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

              <label>Confirm Password</label>
              <div className="password-field">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>

              <button type="submit" className="primary-button">
                Register
              </button>

            </form>
          ) : (
            <form onSubmit={handleLogin}>
              <label>Email Address</label>
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                required
              />

              <label>Password</label>
              <div className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <button type="submit" className="primary-button">
                Login
              </button>

            </form>
          )}

          <p className="auth-switch">
            {authMode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={() =>
                setAuthMode(authMode === "login" ? "register" : "login")
              }
            >
              {authMode === "login" ? "Register" : "Login"}
            </button>
          </p>

          {authMode === "login" && (
            <button
              type="button"
              className="auth-switch-link"
              onClick={() => setAuthMode("forgot")}
            >
              Forgot Password?
            </button>
          )}
        </div>
      </div>
    );
  }


  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">♡</span>
          <div>
            <h2>PeriodCare</h2>
            <small>Cycle & Wellness</small>
          </div>
        </div>

        <p className="menu-title">MENU</p>

        {navigation.map((item) => (
          <button
            key={item.id}
            className={`nav-button ${
              page === item.id ? "active" : ""
            }`}
            onClick={() => setPage(item.id)}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="sidebar-message">
            <span>♡</span>
            <p>Take care of yourself. Every cycle matters.</p>
          </div>
          <small>PeriodCare © 2026</small>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <h2>
              {(navigation.find((n) => n.id === page) || {}).label || "Dashboard"}
            </h2>
            <p>Your personal cycle companion</p>
          </div>
          
            <div className="profile-area">
              <span>Hi, {user && user.name}</span>

              {user && user.role === "admin" && (
                <button
                  className="logout-button"
                  onClick={handleAdminDashboard}
                >
                  Admin Panel
                </button>
              )}

              <button
                className="logout-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>

        </header>

        {/* Dashboard */}
        {page === "dashboard" && (
          <section>
            <div className="welcome-card">
              <div>
                <p>Hello! Welcome to PeriodCare</p>
                <h1>
                  Take care of your body{" "}
                  <span role="img" aria-label="Pink heart">💗</span>
                </h1>
                <span>Track your cycle and understand your body better.</span>
              </div>
              <div className="welcome-heart">♡</div>
            </div>

            <div className="section-heading">
              <h2>Cycle Overview</h2>
              <p>Your latest cycle information</p>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon">♡</span>
                <p>Next Period</p>
                <h3>{nextPeriod ? displayDate(nextPeriod) : "Add a period"}</h3>
              </div>

              <div className="stat-card">
                <span className="stat-icon">✿</span>
                <p>Approx. Ovulation</p>
                <h3>{ovulationDate ? displayDate(ovulationDate) : "Not available"}</h3>
              </div>

              <div className="stat-card">
                <span className="stat-icon">◷</span>
                <p>Cycle Length</p>
                <h3>{cycle} Days</h3>
              </div>

              <div className="stat-card">
                <span className="stat-icon">▦</span>
                <p>Period Records</p>
                <h3>{periods.length}</h3>
              </div>
            </div>

            <div className="section-heading">
              <h2>Quick Actions</h2>
            </div>

            <div className="quick-grid">
              <button onClick={() => setPage("calendar")}>
                <span>▦</span>
                <strong>Track Period</strong>
                <small>Add period dates</small>
              </button>

              <button onClick={() => setPage("symptoms")}>
                <span>♡</span>
                <strong>Log Symptoms</strong>
                <small>Record how you feel</small>
              </button>

              <button onClick={() => setPage("history")}>
                <span>◷</span>
                <strong>View History</strong>
                <small>See previous records</small>
              </button>
            </div>

            <div className="section-heading">
              <h2>Cycle Settings</h2>
            </div>

            <div className="settings-card">
              <label htmlFor="cycleLength">
                Average Cycle Length
              </label>
              <select
                id="cycleLength"
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
              >
                {Array.from({ length: 28 }, (_, i) => i + 21).map((n) => (
                  <option key={n} value={n}>{n} Days</option>
                ))}
              </select>
            </div>
          </section>
        )}
        
                {/* Admin Dashboard */}
        {page === "admin" && adminStats && (
          <section className="admin-dashboard">
            <div className="welcome-card">
              <div>
                <p>Welcome, Admin!</p>
                <h1>Admin Dashboard 💗</h1>
                <span>Manage and monitor PeriodCare users.</span>
              </div>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">👥</div>
                <h3>{adminStats.totalUsers}</h3>
                <p>Total Registered Users</p>
              </div>

              <div className="stat-card">
                <div className="stat-icon">📅</div>
                <h3>{adminStats.totalPeriods}</h3>
                <p>Total Period Records</p>
              </div>

              <div className="stat-card">
                <div className="stat-icon">💗</div>
                <h3>{adminStats.totalSymptoms}</h3>
                <p>Total Symptom Records</p>
              </div>
            </div>

            <div className="section-heading">
              <h2>Registered Users</h2>
            </div>

            <div className="settings-card admin-users-card">
              <div className="admin-table-wrapper">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Registration Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {adminStats.users.map((item) => (
                      <tr key={item._id}>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          </div>
          </section>
        )}

        {/* Calendar */}
        {page === "calendar" && (
          <section>
            <div className="section-heading">
              <h2>Period Calendar</h2>
              <p>Select dates and track your period</p>
            </div>

            <div className="calendar-layout">
              <div className="calendar-card">
                <Calendar
                  onChange={setSelectedDate}
                  value={selectedDate}
                  tileClassName={tileClassName}
                />

                <div className="calendar-legend">
                  <span><i className="legend-period"></i> Period</span>
                  <span><i className="legend-ovulation"></i> Approx. Ovulation</span>
                </div>
              </div>

              <div className="form-card">
                <h3>{editingPeriodId !== null ? "Edit Period Record" : "Add Period Record"}</h3>

                <form onSubmit={addPeriod}>
                  <label>Period Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />

                  <label>Period End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={savingPeriod}
                  >
                    {savingPeriod
                      ? "Saving..."
                      : editingPeriodId !== null
                        ? "Update Period"
                        : "+ Save Period"}
                  </button>
                </form>

                <div className="prediction-info">
                  <h4>Next Period Prediction</h4>
                  <p>{nextPeriod ? displayDate(nextPeriod) : "Add your first period record."}</p>
                  <small>Prediction is based on your selected cycle length.</small>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Symptoms */}
        {page === "symptoms" && (
          <section>
            <div className="section-heading">
              <h2>Symptoms Tracker</h2>
              <p>Record your daily mood and symptoms</p>
            </div>

            <div className="form-card symptoms-form">
              <form onSubmit={addSymptom}>
                <label>Date</label>
                <input
                  type="date"
                  value={symptomDate}
                  onChange={(e) => setSymptomDate(e.target.value)}
                  required
                />

                <label>How is your mood today?</label>
                <select
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                >
                  <option>Happy</option>
                  <option>Normal</option>
                  <option>Sad</option>
                  <option>Stressed</option>
                  <option>Irritated</option>
                  <option>Anxious</option>
                </select>

                <label>Choose your symptoms</label>
                <div className="symptom-options">
                  {symptomOptions.map((item) => (
                    <button
                      type="button"
                      key={item}
                      className={`symptom-chip ${
                        selectedSymptoms.includes(item) ? "selected" : ""
                      }`}
                      onClick={() => toggleSymptom(item)}
                    >
                      {selectedSymptoms.includes(item) ? "✓ " : "+ "}
                      {item}
                    </button>
                  ))}
                </div>

                <label>Additional Notes</label>
                <textarea
                  rows="4"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Write how you feel today..."
                />

                <button
                  className="primary-button"
                  type="submit"
                  disabled={savingSymptom}
                >
                  {savingSymptom
                    ? "Saving..."
                    : editingSymptomId !== null
                      ? "Update Symptoms"
                      : "Save Symptoms"}
                </button>
              </form>
            </div>
          </section>
        )}

        {/* Reports / Cycle Insights */}
{page === "reports" && (
  <section>
    <div className="section-heading">
      <h2>Cycle Insights</h2>
      <p>Your personal cycle and wellness summary</p>
    </div>

    <div className="stats-grid">

      <div className="stat-card">
        <span className="stat-icon">◷</span>
        <p>Average Cycle Length</p>
        <h3>
          {averageCycle ? `${averageCycle} Days` : "Need 2 records"}
        </h3>
      </div>

      <div className="stat-card">
        <span className="stat-icon">♡</span>
        <p>Average Period Duration</p>
        <h3>
          {averagePeriod ? `${averagePeriod} Days` : "No data"}
        </h3>
      </div>

      <div className="stat-card">
        <span className="stat-icon">✿</span>
        <p>Total Symptoms Recorded</p>
        <h3>{totalSymptoms}</h3>
      </div>

      <div className="stat-card">
        <span className="stat-icon">☺</span>
        <p>Most Common Mood</p>
        <h3>{commonMood || "No data"}</h3>
      </div>

    </div>

    <div className="history-card">
      <h3>Recent Period Records</h3>

      {sortedPeriods.length === 0 ? (
        <p className="empty-message">
          No period records available. Add records in Calendar.
        </p>
      ) : (
        [...sortedPeriods]
          .reverse()
          .slice(0, 5)
          .map((p) => (
            <div className="history-item" key={p.id}>
              <div>
                <strong>{displayDate(p.start)}</strong>
                <p>End: {displayDate(p.end)}</p>
              </div>

              <span className="report-duration">
                {periodDurations[sortedPeriods.indexOf(p)]} Days
              </span>
            </div>
          ))
      )}
    </div>

    <div className="history-card">
      <h3>Mood Summary</h3>

      {Object.keys(moodCounts).length === 0 ? (
        <p className="empty-message">
          No mood records available. Add records in Symptoms.
        </p>
      ) : (
        Object.keys(moodCounts).map((item) => (
          <div className="history-item" key={item}>
            <strong>{item}</strong>
            <span>{moodCounts[item]} Records</span>
          </div>
        ))
      )}
    </div>

    <p className="report-note">
      Insights are based on your saved records. Predictions and averages
      are estimates and are not medical advice.
    </p>
  </section>
)}

        {/* History */}
        {page === "history" && (
          <section>
            <div className="section-heading">
              <h2>Period & Symptom History</h2>
              <p>Your saved personal records</p>
            </div>

            <div className="history-card">
              <h3>Period Records</h3>

              {periods.length === 0 ? (
                <p className="empty-message">No period records yet. Add your first record in Calendar.</p>
              ) : (
                [...periods]
                  .sort((a, b) => b.start.localeCompare(a.start))
                  .map((p) => (
                    <div className="history-item" key={p.id}>
                      <div>
                        <strong>{displayDate(p.start)}</strong>
                        <p>End: {displayDate(p.end)}</p>
                      </div>
                      <button
						className="edit-button"
						onClick={() => editPeriod(p)}
						>
						Update
					  </button>

						<button
						className="delete-button"
						onClick={() => deletePeriod(p.id)}
						>
						Delete
						</button>
                    </div>
                  ))
              )}
            </div>

            <div className="history-card">
              <h3>Symptom Records</h3>

              {symptoms.length === 0 ? (
                <p className="empty-message">No symptoms recorded yet.</p>
              ) : (
                [...symptoms]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((s) => (
                    <div className="history-item" key={s.id}>
                      <div>
                        <strong>{displayDate(s.date)}</strong>
                        <p>Mood: {s.mood}</p>
                        <p>{s.symptoms.join(", ") || "No symptoms selected"}</p>
                        {s.note && <p>Note: {s.note}</p>}
                      </div>
                      <button
							className="edit-button"
							onClick={() => editSymptom(s)}
							>
							Update
						</button>

						<button
						className="delete-button"
						onClick={() => deleteSymptom(s.id)}
						>
						Delete
						</button>
                    </div>
                  ))
              )}
            </div>
          </section>
        )}

        <footer className="footer">
          <p>Made with ♡ for your health and wellness.</p>
          <small>Period predictions are estimates, not medical advice or contraception.</small>
        </footer>

      </main>
    </div>
  );
}

export default App;
