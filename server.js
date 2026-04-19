const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

const SECRET = "secret";

// DB
mongoose.connect("mongodb://127.0.0.1:27017/habit-tracker");

// Models
const User = mongoose.model("User", {
  username: String,
  password: String
});

const Habit = mongoose.model("Habit", {
  userId: String,
  name: String,
  streak: { type: Number, default: 0 },
  lastCompleted: Date,
  completionDates: [Date],  // Track all completion dates
  createdAt: { type: Date, default: Date.now }
});

// Auth middleware
function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.sendStatus(401);

  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.sendStatus(403);
  }
}

// Register
app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    // check existing user
    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({
        message: "User already exists ⚠️"
      });
    }

    const hashed = await bcrypt.hash(password, 10);

    await User.create({
      username,
      password: hashed
    });

    res.status(200).json({
      message: "Registered successfully ✅"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Server error ❌"
    });
  }
});

// Login
app.post("/login", async (req, res) => {
  const user = await User.findOne({ username: req.body.username });
  if (!user) return res.sendStatus(401);

  const valid = await bcrypt.compare(req.body.password, user.password);
  if (!valid) return res.sendStatus(401);

  const token = jwt.sign({ id: user._id }, SECRET);
  res.json({ token });
});

// Habits
app.post("/habits", auth, async (req, res) => {
  await Habit.create({ userId: req.user.id, name: req.body.name });
  res.send("Added");
});

app.get("/habits", auth, async (req, res) => {
  const habits = await Habit.find({ userId: req.user.id });
  res.json(habits);
});

app.put("/habits/complete/:id", auth, async (req, res) => {
  const habit = await Habit.findById(req.params.id);
  const today = new Date();

  // Only increment streak if not completed today
  if (!habit.lastCompleted ||
     (today - habit.lastCompleted) / (1000*60*60*24) > 1) {
    habit.streak++;
  } else {
    habit.streak = 1;
  }

  // Track completion dates (avoid duplicates for the same day)
  if (!habit.completionDates) {
    habit.completionDates = [];
  }

  habit.completionDates.push(new Date(today.toISOString().split('T')[0]));
  habit.lastCompleted = today;
  await habit.save();

  res.json({
    message: "✅ Habit completed today! Keep up the momentum! 🚀",
    streak: habit.streak
  });
});

// RESET STREAK - Must come BEFORE generic delete route
app.put("/habits/reset-streak/:id", auth, async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);
    if (!habit) return res.sendStatus(404);
    habit.streak = 0;
    habit.lastCompleted = null;
    await habit.save();
    res.json({ message: "Streak reset" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error resetting streak" });
  }
});

// REDUCE STREAK - Must come BEFORE generic delete route
app.put("/habits/reduce-streak/:id", auth, async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);
    if (!habit) return res.sendStatus(404);
    if (habit.streak > 0) {
      habit.streak--;
    }
    await habit.save();
    res.json({ message: "Streak reduced" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error reducing streak" });
  }
});

app.delete("/habits/:id", auth, async (req, res) => {
  await Habit.deleteOne({ _id: req.params.id });
  res.send("Deleted");
});

// MONTHLY STATISTICS
app.get("/habits/stats/monthly", auth, async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.id });
    
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    
    const monthStart = new Date(currentYear, currentMonth, 1);
    const monthEnd = new Date(currentYear, currentMonth + 1, 0);
    
    let totalCompletions = 0;
    const habitStats = [];
    
    habits.forEach(habit => {
      const completions = habit.completionDates ? 
        habit.completionDates.filter(date => {
          const d = new Date(date);
          return d >= monthStart && d <= monthEnd;
        }).length : 0;
      
      totalCompletions += completions;
      habitStats.push({
        name: habit.name,
        completions: completions,
        streak: habit.streak
      });
    });
    
    const monthName = monthStart.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    res.json({
      month: monthName,
      totalHabits: habits.length,
      totalCompletions: totalCompletions,
      habitStats: habitStats
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching stats" });
  }
});

app.listen(3000, () => console.log("Server running 🚀"));