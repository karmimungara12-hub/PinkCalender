
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import jwt from "jsonwebtoken";
import authMiddleware from "./middleware/auth.js";
import adminMiddleware from "./middleware/admin.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());


// User Registration API
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, secretPin } = req.body;

    // Check required fields
    if (!name || !email || !password || !secretPin) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    // Check Secret PIN (Exactly 6 Digits)
    if (!/^\d{6}$/.test(secretPin)) {
    return res.status(400).json({
        message: "Secret PIN must be exactly 6 digits"
    });
    }

    // Check password length
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    // Check existing user
    const existingUser = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const hashedSecretPin = await bcrypt.hash(secretPin, 10);

    // Create new user
    const newUser = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      secretPin: hashedSecretPin
    });

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });

  } catch (error) {
    console.error("Registration Error:", error);

    res.status(500).json({
      message: "Registration failed"
    });
  }
});

// Admin Dashboard API
app.get("/api/admin/stats", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();

    const totalPeriods = await Period.countDocuments();

    const totalSymptoms = await Symptom.countDocuments();

    const users = await User.find()
      .select("name email createdAt role")
      .sort({ createdAt: -1 });

    res.status(200).json({
      totalUsers,
      totalPeriods,
      totalSymptoms,
      users
    });

  } catch (error) {
    console.error("Admin Dashboard Error:", error);
    res.status(500).json({
      message: "Failed to load admin dashboard"
    });
  }
});

 // User Login API
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    // Find user by email
    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // Generate JWT token
    const token = jwt.sign(
    {
        userId: user._id,
        role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      message: "Login failed"
    });
  }
});


// Verify Secret PIN for Password Reset
app.post("/api/auth/verify-reset-pin", async (req, res) => {
  try {
    const { email, secretPin } = req.body;

    if (!email || !secretPin) {
      return res.status(400).json({
        message: "Email and Secret PIN are required"
      });
    }

    if (!/^\d{6}$/.test(secretPin)) {
      return res.status(400).json({
        message: "Secret PIN must be exactly 6 digits"
      });
    }

    // Find user
    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user || !user.secretPin) {
      return res.status(401).json({
        message: "Invalid Email or Secret PIN"
      });
    }

    // Verify Secret PIN
    const isPinValid = await bcrypt.compare(
      secretPin,
      user.secretPin
    );

    if (!isPinValid) {
      return res.status(401).json({
        message: "Invalid Email or Secret PIN"
      });
    }

    // Generate temporary password reset token
    const resetToken = jwt.sign(
      {
        userId: user._id,
        purpose: "password-reset"
      },
      process.env.JWT_SECRET,
      { expiresIn: "10m" }
    );

    res.status(200).json({
      message: "Secret PIN verified successfully",
      resetToken
    });

  } catch (error) {
    console.error("PIN Verification Error:", error);

    res.status(500).json({
      message: "PIN verification failed"
    });
  }
});


// Reset Password API
app.post("/api/auth/reset-password", async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    // Check required fields
    if (!resetToken || !newPassword) {
      return res.status(400).json({
        message: "Reset token and new password are required"
      });
    }

    // Check password length
    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    // Verify reset token
    const decoded = jwt.verify(
      resetToken,
      process.env.JWT_SECRET
    );

    if (decoded.purpose !== "password-reset") {
      return res.status(401).json({
        message: "Invalid reset token"
      });
    }

    // Find user
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;
    await user.save();

    res.status(200).json({
      message: "Password reset successful"
    });

  } catch (error) {
    console.error("Password Reset Error:", error);

    res.status(401).json({
      message: "Invalid or expired reset token"
    });
  }
});


// MongoDB Schemas

const periodSchema = new mongoose.Schema({
  start: { type: String, required: true },
  end: { type: String, required: true },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
});

const symptomSchema = new mongoose.Schema({
  date: { type: String, required: true },
  mood: { type: String, required: true },
  symptoms: [String],
  note: String,

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
});

const Period = mongoose.model("Period", periodSchema);
const Symptom = mongoose.model("Symptom", symptomSchema);


// Home Route
app.get("/", (req, res) => {
  res.send("PeriodCare Backend is Running!");
});


// ================= PERIOD APIs =================

// Get Period Records
app.get("/api/periods", authMiddleware, async (req, res) => {
  try {
    const records = await Period.find({
      user: req.userId
    }).sort({ start: 1 });

    res.json(records.map(p => ({
      id: p._id.toString(),
      start: p.start,
      end: p.end
    })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// Add Period
app.post("/api/periods", authMiddleware, async (req, res) => {
  try {
    const { start, end } = req.body;

    const record = await Period.create({
      start,
      end,
      user: req.userId
    });

    res.status(201).json({
      id: record._id.toString(),
      start: record.start,
      end: record.end
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// Update Period
app.put("/api/periods/:id", authMiddleware, async (req, res) => {
  try {
    const { start, end } = req.body;

    const record = await Period.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.userId
      },
      { start, end },
      { new: true, runValidators: true }
    );

    if (!record) {
      return res.status(404).json({
        message: "Period not found"
      });
    }

    res.json({
      id: record._id.toString(),
      start: record.start,
      end: record.end
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// Delete Period
app.delete("/api/periods/:id", authMiddleware, async (req, res) => {
  try {
    const record = await Period.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!record) {
      return res.status(404).json({
        message: "Period not found"
      });
    }

    res.json({ message: "Period deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ================= SYMPTOMS APIs =================

// Get Symptoms
app.get("/api/symptoms", authMiddleware, async (req, res) => {
  try {
    const records = await Symptom.find({
      user: req.userId
    }).sort({ date: 1 });

    res.json(records.map(s => ({
      id: s._id.toString(),
      date: s.date,
      mood: s.mood,
      symptoms: s.symptoms,
      note: s.note
    })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// Add Symptoms
app.post("/api/symptoms", authMiddleware, async (req, res) => {
  try {
    const { date, mood, symptoms, note } = req.body;

    const record = await Symptom.create({
      date,
      mood,
      symptoms,
      note,
      user: req.userId
    });

    res.status(201).json({
      id: record._id.toString(),
      date: record.date,
      mood: record.mood,
      symptoms: record.symptoms,
      note: record.note
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// Update Symptoms
app.put("/api/symptoms/:id", authMiddleware, async (req, res) => {
  try {
    const { date, mood, symptoms, note } = req.body;

    const record = await Symptom.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.userId
      },
      { date, mood, symptoms, note },
      { new: true, runValidators: true }
    );

    if (!record) {
      return res.status(404).json({
        message: "Symptom not found"
      });
    }

    res.json({
      id: record._id.toString(),
      date: record.date,
      mood: record.mood,
      symptoms: record.symptoms,
      note: record.note
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// Delete Symptoms
app.delete("/api/symptoms/:id", authMiddleware, async (req, res) => {
  try {
    const record = await Symptom.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!record) {
      return res.status(404).json({
        message: "Symptom not found"
      });
    }

    res.json({ message: "Symptom deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected Successfully"))
  .catch(error => console.log("MongoDB Error:", error));

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
