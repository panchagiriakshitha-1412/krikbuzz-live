
import mongoose from "mongoose";

import {
  Match,
  Ball,
  Prediction,
  Commentary
} from "../models.js";

import {
  bucketFor,
  scorePrediction
} from "./scoreService.js";

import {
  generateCommentary
} from "./aiService.js";

const batters = [
  "R. Sharma",
  "S. Gill",
  "V. Kohli",
  "S. Iyer",
  "K. Rahul",
  "H. Pandya"
];

const bowlers = [
  "P. Cummins",
  "M. Starc",
  "J. Hazlewood",
  "A. Zampa"
];

// --------------------------------------------------
// DEMO MATCH
// --------------------------------------------------

export async function ensureDemoMatch() {
  await Match.updateOne(
    { _id: "demo" },
    {
      $setOnInsert: {
        _id: "demo",
        teamA: "India",
        teamB: "Australia",
        status: "live",
        innings: 1,
        nextSeq: 1,
        score: 0,
        wickets: 0,
        legalBalls: 0,
        currentBattingTeam: "India",
        currentBowlingTeam: "Australia",
        demoLeaseUntil: null
      }
    },
    { upsert: true }
  );
}

// --------------------------------------------------
// PREDICTION SCORING
// --------------------------------------------------

async function scoreOver(matchId, innings, over) {
  if (over < 0) return;

  const balls = await Ball.find({
    matchId,
    innings,
    over
  }).sort({ seq: 1 });

  const actualRuns = balls.reduce(
    (sum, ball) => sum + Number(ball.totalRuns || 0),
    0
  );

  const actualBucket = bucketFor(actualRuns);

  const predictions = await Prediction.find({
    matchId,
    innings,
    over,
    scored: false
  });

  for (const prediction of predictions) {
    prediction.points = scorePrediction(
      prediction.bucket,
      actualBucket
    );

    prediction.scored = true;

    await prediction.save();
  }
}

// --------------------------------------------------
// RANDOM DELIVERY GENERATOR
// --------------------------------------------------

function createRandomDelivery(match) {
  const over = Math.floor(match.legalBalls / 6);

  const random = Math.random();

  const wicket = random > 0.94;

  const extraType =
    !wicket && random < 0.08
      ? "wide"
      : !wicket && random < 0.12
        ? "no-ball"
        : "";

  const batterRuns = wicket
    ? 0
    : [0, 1, 2, 3, 4, 6][
        Math.floor(Math.random() * 6)
      ];

  const extras = extraType ? 1 : 0;

  const legal = !extraType;

  return {
    innings: match.innings,
    over,
    ballInOver: match.legalBalls % 6 + 1,

    batter: batters[
      Math.min(Math.floor(match.legalBalls / 12), 5)
    ],

    bowler: bowlers[over % bowlers.length],

    batterRuns,
    extras,
    extraType,

    totalRuns: batterRuns + extras,

    wicket,
    wicketType: wicket ? "bowled" : "",

    legal
  };
}

// --------------------------------------------------
// CREATE DELIVERY
// --------------------------------------------------

export async function createDelivery(matchId = "demo") {
  const session = await mongoose.startSession();

  let savedBall;

  try {
    await session.withTransaction(async () => {
      const match = await Match.findOne({
        _id: matchId,
        status: "live",
        wickets: { $lt: 10 },
        legalBalls: { $lt: 120 }
      }).session(session);

      if (!match) {
        const existing = await Match.findById(matchId)
          .session(session);

        if (!existing) {
          throw new Error("Match not found");
        }

        throw new Error("Match is not currently live");
      }

      const delivery = createRandomDelivery(match);

      const seq = match.nextSeq;

      const [ball] = await Ball.create(
        [{
          matchId,
          seq,
          ...delivery
        }],
        { session }
      );

      match.nextSeq += 1;

      match.score += ball.totalRuns;

      if (ball.wicket) {
        match.wickets = Math.min(
          10,
          match.wickets + 1
        );
      }

      if (ball.legal) {
        match.legalBalls += 1;
      }

      if (
        match.wickets >= 10 ||
        match.legalBalls >= 120
      ) {
        match.status = "completed";
      }

      await match.save({ session });

      savedBall = ball.toObject();
    });
  } finally {
    await session.endSession();
  }

  // Score predictions after a completed over.
  if (
    savedBall.legal &&
    savedBall.ballInOver === 6
  ) {
    try {
      await scoreOver(
        matchId,
        savedBall.innings,
        savedBall.over
      );
    } catch (error) {
      console.error(
        "Prediction scoring error:",
        error.message
      );
    }
  }

  // Generate commentary without blocking the delivery.
  generateCommentary(savedBall)
    .then(async text => {
      await Commentary.updateOne(
        {
          matchId,
          seq: savedBall.seq
        },
        {
          $set: {
            text,
            status: "ready"
          }
        },
        { upsert: true }
      );

      await Ball.updateOne(
        {
          matchId,
          seq: savedBall.seq
        },
        {
          $set: {
            commentary: text
          }
        }
      );
    })
    .catch(error => {
      console.error(
        "Commentary generation error:",
        error.message
      );
    });

  return savedBall;
}

// --------------------------------------------------
// REQUEST-DRIVEN DEMO SIMULATOR
// --------------------------------------------------

export async function advanceDemoMatch(intervalMs = 2500) {
  const now = new Date();

  // Temporary MongoDB lease to coordinate Vercel instances.
  const leaseUntil = new Date(
    now.getTime() + 15000
  );

  const lock = await Match.findOneAndUpdate(
    {
      _id: "demo",
      status: { $in: ["live", "completed"] },
      $or: [
        { demoLeaseUntil: null },
        { demoLeaseUntil: { $lte: now } },
        { demoLeaseUntil: { $exists: false } }
      ]
    },
    {
      $set: {
        demoLeaseUntil: leaseUntil
      }
    },
    { new: true }
  );

  // Another request currently owns the simulator.
  if (!lock) return null;

  try {
    let match = await Match.findById("demo");

    if (!match) return null;

    // Restart completed innings while preserving history.
    if (match.status === "completed") {
      const previousBattingTeam =
        match.currentBattingTeam;

      match.currentBattingTeam =
        match.currentBowlingTeam;

      match.currentBowlingTeam =
        previousBattingTeam;

      match.innings += 1;
      match.score = 0;
      match.wickets = 0;
      match.legalBalls = 0;
      match.status = "live";

      await match.save();
    }

    if (match.status !== "live") return null;

    // Find the most recent delivery in this innings.
    const lastBall = await Ball.findOne({
      matchId: "demo",
      innings: match.innings
    })
      .sort({ seq: -1 })
      .lean();

    // Generate a delivery only when the interval has elapsed.
    if (lastBall) {
      const lastDeliveryTime =
        new Date(lastBall.createdAt).getTime();

      if (
        Number.isFinite(lastDeliveryTime) &&
        Date.now() - lastDeliveryTime < intervalMs
      ) {
        return null;
      }
    }

    return await createDelivery("demo");

  } finally {
    // Release only the lease acquired by this request.
    await Match.updateOne(
      {
        _id: "demo",
        demoLeaseUntil: leaseUntil
      },
      {
        $set: {
          demoLeaseUntil: null
        }
      }
    );
  }
}
