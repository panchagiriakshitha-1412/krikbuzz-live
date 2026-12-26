
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";

import {
  User,
  Match,
  Ball,
  Prediction,
  ChatMessage
} from "./models.js";

import {
  requireAuth,
  requireAdmin
} from "./middleware/auth.js";

import {
  answerMatchQuestion,
  moderateMessage,
  summarizeInnings
} from "./services/aiService.js";

import { createDelivery } from "./services/matchService.js";
import { getCricketMatches } from "./services/cricketDataService.js";

const r = Router();

const chatLimit = rateLimit({
  windowMs: 10000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false
});

// HEALTH CHECK
r.get("/health", (_, res) => {
  res.json({ status: "ok" });
});

// REAL CRICKET MATCHES
r.get("/cricket/matches", async (req, res) => {
  try {
    const matches = await getCricketMatches(
      req.query.refresh === "true"
    );

    return res.json({
      success: true,
      ...matches
    });
  } catch (error) {
    console.error("Cricket API:", error.message);

    return res.status(502).json({
      success: false,
      error: "Unable to fetch cricket matches",
      details: error.message
    });
  }
});

// SIGNUP
r.post("/auth/signup", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password;

    if (
      !name ||
      name.length > 60 ||
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        error: "Enter a valid name, email and password (8+ characters)"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        error: "Authentication service is not configured"
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        error: "Email already registered"
      });
    }

    const user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "fan"
    });

    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: "Email already registered"
      });
    }

    console.error("Signup error:", error.message);

    return res.status(500).json({
      error: "Could not create account"
    });
  }
});

// LOGIN
r.post("/auth/login", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password;

    if (
      !email ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        error: "Email and password are required"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        error: "Authentication service is not configured"
      });
    }

    const user = await User.findOne({ email });

    if (
      !user ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return res.status(401).json({
        error: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      error: "Unable to sign in right now"
    });
  }
});

// MATCH LIST
r.get("/matches", async (_, res) => {
  try {
    return res.json(await Match.find().lean());
  } catch (error) {
    console.error("Match list error:", error.message);

    return res.status(500).json({
      error: "Unable to load matches"
    });
  }
});

// MATCH BALLS
r.get("/matches/:id/balls", async (req, res) => {
  try {
    const since = Number(req.query.since || 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      return res.status(400).json({
        error: "Invalid since"
      });
    }

    return res.json({
      balls: await Ball.find({
        matchId: req.params.id,
        seq: { $gt: since }
      })
        .sort({ seq: 1 })
        .lean()
    });
  } catch (error) {
    console.error("Ball history error:", error.message);

    return res.status(500).json({
      error: "Unable to load ball history"
    });
  }
});

// GET CURRENT USER'S PREDICTION
r.get(
  "/matches/:id/predictions/me",
  requireAuth,
  async (req, res) => {
    try {
      const innings = Number(req.query.innings);
      const over = Number(req.query.over);

      if (
        !Number.isInteger(innings) ||
        innings < 1 ||
        !Number.isInteger(over) ||
        over < 0
      ) {
        return res.status(400).json({
          error: "Invalid innings or over"
        });
      }

      const prediction = await Prediction.findOne({
        matchId: req.params.id,
        userId: req.user.id,
        innings,
        over
      }).lean();

      return res.json({ prediction: prediction || null });
    } catch (error) {
      console.error("Prediction lookup error:", error.message);

      return res.status(500).json({
        error: "Unable to load your prediction"
      });
    }
  }
);

// SUBMIT PREDICTION
r.post(
  "/matches/:id/predictions",
  requireAuth,
  async (req, res) => {
    try {
      const { innings, over, bucket } = req.body || {};

      const m = await Match.findById(req.params.id);

      if (!m) {
        return res.status(404).json({
          error: "Match not found"
        });
      }

      const selectedInnings = Number(innings);
      const selectedOver = Number(over);

      if (
        !Number.isInteger(selectedInnings) ||
        !Number.isInteger(selectedOver) ||
        selectedOver < 0 ||
        selectedInnings !== m.innings ||
        !["0-5", "6-10", "11+"].includes(bucket)
      ) {
        return res.status(400).json({
          error: "Invalid prediction"
        });
      }

      if (m.status !== "live") {
        return res.status(409).json({
          error: "Predictions are unavailable because this match is not live"
        });
      }

      // Only the next unstarted over can receive predictions.
      const currentOver = Math.floor(m.legalBalls / 6);

      if (selectedOver !== currentOver) {
        return res.status(409).json({
          error: "You can only predict the next over"
        });
      }

      // Any delivery, including a wide or no-ball, starts the over.
      const overAlreadyStarted = await Ball.exists({
        matchId: req.params.id,
        innings: selectedInnings,
        over: selectedOver
      });

      if (overAlreadyStarted) {
        return res.status(409).json({
          error: "Predictions are locked because this over has started"
        });
      }

      const prediction = await Prediction.create({
        matchId: req.params.id,
        userId: req.user.id,
        innings: selectedInnings,
        over: selectedOver,
        bucket
      });

      return res.status(201).json({
        prediction
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          error: "You have already predicted this over"
        });
      }

      console.error("Prediction error:", error.message);

      return res.status(500).json({
        error: "Prediction failed"
      });
    }
  }
);

// LEADERBOARD
r.get("/matches/:id/leaderboard", async (req, res) => {
  try {
    const leaderboard = await Prediction.aggregate([
      { $match: { matchId: req.params.id } },
      {
        $group: {
          _id: "$userId",
          points: { $sum: "$points" },
          predictions: { $sum: 1 }
        }
      },
      { $sort: { points: -1 } },
      { $limit: 100 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "u"
        }
      },
      {
        $unwind: {
          path: "$u",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          name: "$u.name",
          points: 1,
          predictions: 1
        }
      }
    ]);

    return res.json({ leaderboard });
  } catch (error) {
    console.error("Leaderboard error:", error.message);

    return res.status(500).json({
      error: "Unable to load leaderboard"
    });
  }
});

// CHAT POST
r.post(
  "/matches/:id/chat",
  requireAuth,
  chatLimit,
  async (req, res) => {
    try {
      const text = String(req.body?.text || "").trim();

      if (!text || text.length > 500) {
        return res.status(400).json({
          error: "Message must be 1–500 characters"
        });
      }

      const moderation = await moderateMessage(text);

      if (!moderation?.allowed) {
        return res.status(422).json({
          error: "Message rejected by moderation"
        });
      }

      const message = await ChatMessage.create({
        matchId: req.params.id,
        userId: req.user.id,
        name: req.user.name,
        text
      });

      req.app.get("broadcast")?.(req.params.id, {
        type: "chat",
        message
      });

      return res.status(201).json({ message });
    } catch (error) {
      console.error("Chat error:", error.message);

      return res.status(503).json({
        error: "Chat is temporarily unavailable"
      });
    }
  }
);

// CHAT GET
r.get("/matches/:id/chat", async (req, res) => {
  try {
    const messages = (
      await ChatMessage.find({
        matchId: req.params.id
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
    ).reverse();

    return res.json({ messages });
  } catch (error) {
    console.error("Chat history error:", error.message);

    return res.status(500).json({
      error: "Unable to load chat"
    });
  }
});


 // --------------------------------------------------
 // ASK THE MATCH — CONVERSATIONAL API
 // --------------------------------------------------

r.post("/matches/:id/ask", async (req, res) => {
  const question = String(
    req.body?.question || ""
  ).trim();

  const conversationHistory = req.body?.history;

  if (!question || question.length > 500) {
    return res.status(400).json({
      error: "Question must be 1–500 characters"
    });
  }

  if (
    conversationHistory !== undefined &&
    !Array.isArray(conversationHistory)
  ) {
    return res.status(400).json({
      error: "Conversation history must be an array"
    });
  }

  if (
    Array.isArray(conversationHistory) &&
    conversationHistory.length > 8
  ) {
    return res.status(400).json({
      error: "Conversation history is too long"
    });
  }

  try {
    const answer = await answerMatchQuestion(
      req.params.id,
      question,
      conversationHistory || []
    );

    return res.json({ answer });
  } catch (error) {
    console.error("Ask Match error:", error.message);

    return res.status(503).json({
      error: "AI match assistant is temporarily unavailable"
    });
  }
});


// INNINGS SUMMARY
r.post(
  "/matches/:id/summary",
  requireAuth,
  async (req, res) => {
    try {
      const highlights = await summarizeInnings(req.params.id);

      return res.json({ highlights });
    } catch (error) {
      console.error("Summary error:", error.message);

      return res.status(503).json({
        error: "Unable to generate innings summary"
      });
    }
  }
);

// ADMIN: RESTART INTO THE SECOND INNINGS
// Previous innings data and delivery sequence are preserved.
r.post(
  "/matches/:id/restart-innings",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const match = await Match.findById(req.params.id);

      if (!match) {
        return res.status(404).json({
          error: "Match not found"
        });
      }

      if (match.status !== "completed") {
        return res.status(409).json({
          error: "Only a completed innings can be restarted"
        });
      }

      if (match.innings !== 1) {
        return res.status(409).json({
          error: "The demo match has already started its second innings"
        });
      }

      // Swap the batting and bowling teams for innings two.
      const previousBattingTeam = match.currentBattingTeam;

      match.currentBattingTeam = match.currentBowlingTeam;
      match.currentBowlingTeam = previousBattingTeam;

      match.innings = 2;
      match.score = 0;
      match.wickets = 0;
      match.legalBalls = 0;
      match.status = "live";

      // IMPORTANT:
      // Do not reset nextSeq.
      // Do not delete balls, predictions, commentary or chat.
      await match.save();

      return res.json({
        success: true,
        message: "Second innings started. Previous innings history preserved.",
        match: match.toObject()
      });
    } catch (error) {
      console.error("Restart innings error:", error.message);

      return res.status(500).json({
        error: "Unable to start the second innings"
      });
    }
  }
);

// ADMIN: MANUAL DELIVERY SIMULATOR
r.post(
  "/matches/:id/simulate",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const ball = await createDelivery(req.params.id);

      req.app.get("broadcast")?.(req.params.id, {
        type: "ball",
        seq: ball.seq,
        matchId: req.params.id,
        ball
      });

      return res.status(201).json({ ball });
    } catch (error) {
      console.error("Simulator error:", error.message);

      return res.status(400).json({
        error: error.message
      });
    }
  }
);

export default r;
