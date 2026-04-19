const API = "http://127.0.0.1:3000";



const regForm = document.getElementById("registerForm");

if (regForm) {
  regForm.onsubmit = async (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!username || !password) {
      alert("Please fill all fields ⚠️");
      return;
    }

    try {
      const res = await fetch(API + "/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (res.status === 200) {
        alert("Registration successful ✅");

        // redirect to login
        window.location.href = "login.html";
      } else {
        alert(data.message || "Registration failed ❌");
      }

    } catch (err) {
      console.error(err);
      alert("Cannot connect to server ❌");
    }
  };
}

// LOGIN
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.onsubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch(API + "/login", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          username: loginUser.value,
          password: loginPass.value
        })
      });

      const data = await res.json();

      if (res.status === 200) {
        localStorage.setItem("token", data.token);
        window.location = "dashboard.html";
      } else {
        alert("Invalid username or password ❌");
      }
    } catch (err) {
      console.error(err);
      alert("Cannot connect to server ❌");
    }
  };
}

// ADD HABIT
async function addHabit() {
  if (!habitInput.value.trim()) {
    alert("Please enter a habit name");
    return;
  }
  
  try {
    const res = await fetch(API + "/habits", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + localStorage.getItem("token")
      },
      body: JSON.stringify({ name: habitInput.value })
    });

    if (res.ok) {
      habitInput.value = ""; // Clear input
      showNotification("✅ New habit added! Start tracking today!");
      loadHabits();
    }
  } catch (err) {
    console.error(err);
    alert("❌ Error adding habit");
  }
}

// LOAD HABITS
async function loadHabits() {
  const habitListEl = document.getElementById("habitList");
  if (!habitListEl) return; // Safety check for non-dashboard pages

  try {
    const res = await fetch(API + "/habits", {
      headers: {
        "Authorization": "Bearer " + localStorage.getItem("token")
      }
    });

    const habits = await res.json();
    habitListEl.innerHTML = "";

    const today = new Date().toISOString().split('T')[0];

    habits.forEach(h => {
      habitListEl.innerHTML += `
        <li>
          <div class="habit-info">
            <div class="habit-name">${h.name}</div>
            <div class="habit-streak">🔥 ${h.streak}</div>
            <progress value="${h.streak}" max="30"></progress>
          </div>
          <div class="habit-buttons">
            <button class="btn-complete" onclick="completeHabit('${h._id}')">✔</button>
            <button class="btn-reduce" onclick="reduceStreak('${h._id}')">⬇</button>
            <button class="btn-reset" onclick="resetStreak('${h._id}')">🔄</button>
            <button class="btn-delete" onclick="deleteHabit('${h._id}')">❌</button>
          </div>
        </li>
      `;
    });
  } catch (err) {
    console.error("Error loading habits:", err);
  }
}

// COMPLETE HABIT
async function completeHabit(id) {
  try {
    const res = await fetch(API + "/habits/complete/" + id, {
      method: "PUT",
      headers: {
        "Authorization": "Bearer " + localStorage.getItem("token")
      }
    });

    const data = await res.json();

    if (res.ok) {
      // Show success notification
      showNotification(data.message);

      // Request browser permission for notifications
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("HabitCore", {
          body: "✅ Great job! Keep up the momentum! 🚀",
          icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='45' fill='%2327ae60'/><path d='M 30 50 L 45 65 L 70 35' stroke='white' stroke-width='8' fill='none' stroke-linecap='round' stroke-linejoin='round'/></svg>"
        });
      }

      loadHabits();
      loadMonthlyStats();
    } else {
      alert("❌ Error completing habit: " + (data.message || "Unknown error"));
    }
  } catch (err) {
    console.error(err);
    alert("❌ Error completing habit");
  }
}

// DELETE HABIT
async function deleteHabit(id) {
  if (confirm("Are you sure you want to delete this habit?")) {
    await fetch(API + "/habits/" + id, {
      method: "DELETE",
      headers: {
        "Authorization": "Bearer " + localStorage.getItem("token")
      }
    });
    loadHabits();
  }
}

// RESET STREAK
async function resetStreak(id) {
  if (confirm("Reset streak to 0?")) {
    try {
      const res = await fetch(API + "/habits/reset-streak/" + id, {
        method: "PUT",
        headers: {
          "Authorization": "Bearer " + localStorage.getItem("token")
        }
      });
      
      if (res.ok) {
        alert("✅ Streak reset to 0!");
        loadHabits();
      } else {
        alert("❌ Error resetting streak");
      }
    } catch (err) {
      console.error(err);
      alert("❌ Connection error");
    }
  }
}

// REDUCE STREAK
async function reduceStreak(id) {
  try {
    const res = await fetch(API + "/habits/reduce-streak/" + id, {
      method: "PUT",
      headers: {
        "Authorization": "Bearer " + localStorage.getItem("token")
      }
    });
    
    if (res.ok) {
      alert("✅ Streak reduced by 1!");
      loadHabits();
    } else {
      alert("❌ Error reducing streak");
    }
  } catch (err) {
    console.error(err);
    alert("❌ Connection error");
  }
}

// SEARCH HABITS
function searchHabits() {
  const query = document.getElementById("searchInput").value.toLowerCase();
  const habits = document.querySelectorAll("#habitList li");
  
  habits.forEach(habit => {
    const habitName = habit.querySelector(".habit-name").textContent.toLowerCase();
    if (habitName.includes(query)) {
      habit.style.display = "";
    } else {
      habit.style.display = "none";
    }
  });
}

// LOGOUT
function logout() {
  localStorage.removeItem("token");
  window.location = "login.html";
}

// DASHBOARD INITIALIZATION
async function initDashboard() {
  // Set current date
  const today = new Date();
  const dateDisplay = document.getElementById("dateDisplay");
  if (dateDisplay) {
    dateDisplay.textContent = today.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  // Request notification permission
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
  
  // Load habits and monthly stats
  await loadHabits();
  await loadMonthlyStats();
  
  // Refresh stats every minute
  setInterval(loadMonthlyStats, 60000);
}

// LOAD MONTHLY STATISTICS
async function loadMonthlyStats() {
  const monthLabel = document.getElementById("monthLabel");
  if (!monthLabel) return; // Safety check for non-dashboard pages
  
  try {
    const res = await fetch(API + "/habits/stats/monthly", {
      headers: {
        "Authorization": "Bearer " + localStorage.getItem("token")
      }
    });

    if (res.ok) {
      const data = await res.json();
      
      // Update month label
      document.getElementById("monthLabel").textContent = data.month;
      
      // Update stat cards
      document.getElementById("totalHabitsCount").textContent = data.totalHabits;
      document.getElementById("totalCompletionsCount").textContent = data.totalCompletions;
      
      // Update habit breakdown
      const habitStatsList = document.getElementById("habitStatsList");
      if (habitStatsList) {
        habitStatsList.innerHTML = "";
        
        if (data.habitStats.length === 0) {
          habitStatsList.innerHTML = '<p style="color: #999; text-align: center;">No habits tracked yet</p>';
        } else {
          data.habitStats.forEach(stat => {
            const color = stat.completions > 0 ? '#27ae60' : '#bbb';
            habitStatsList.innerHTML += `
              <div class="habit-stat-item">
                <span class="habit-stat-name">${stat.name}</span>
                <div style="display: flex; gap: 10px; align-items: center;">
                  <span style="color: #666;">Streak: 🔥 ${stat.streak}</span>
                  <span class="habit-stat-count" style="background: ${color};">${stat.completions} times</span>
                </div>
              </div>
            `;
          });
        }
      }
    }
  } catch (err) {
    console.error("Error loading monthly stats", err);
  }
}

// SHOW NOTIFICATION BANNER
function showNotification(message, type = 'success') {
  const banner = document.getElementById("notificationBanner");
  const text = document.getElementById("notificationText");

  if (banner && text) {
    text.textContent = message;
    banner.classList.remove("show", "warning");
    banner.classList.add("show");

    if (type === 'warning') {
      banner.classList.add("warning");
    }

    // Auto-hide after 4 seconds for warnings, 3 for success
    const timeout = type === 'warning' ? 4000 : 3000;
    setTimeout(() => {
      banner.classList.remove("show", "warning");
    }, timeout);
  }
}

// CLOSE NOTIFICATION
function closeNotification() {
  const banner = document.getElementById("notificationBanner");
  if (banner) {
    banner.classList.remove("show");
  }
}