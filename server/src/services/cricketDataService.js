
const BASE_URL = "https://api.cricapi.com/v1";

const CACHE_TTL = 30 * 60 * 1000;

let cache = {
  data: null,
  expiresAt: 0
};

// Fetch matches securely from the cricket provider.
async function fetchMatches(endpoint) {
  const key = process.env.CRICKET_API_KEY;

  if (!key) {
    throw new Error("CRICKET_API_KEY is missing from server/.env");
  }

  const url = new URL(`${BASE_URL}/${endpoint}`);

  url.searchParams.set("apikey", key);
  url.searchParams.set("offset", "0");

  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000)
  });

  if (!response.ok) {
    throw new Error(`Cricket provider HTTP ${response.status}`);
  }

  const result = await response.json();

  if (result.status !== "success") {
    throw new Error(
      result.reason || "Cricket provider request failed"
    );
  }

  return result.data || [];
}

// Separate live, upcoming and completed matches.
function classifyMatches(allMatches, liveMatches) {
  const uniqueMatches = new Map();

  // Add general match records first.
  for (const match of allMatches) {
    if (match.id) {
      uniqueMatches.set(match.id, match);
    }
  }

  // Current-match records take priority when IDs overlap.
  for (const match of liveMatches) {
    if (match.id) {
      uniqueMatches.set(match.id, match);
    }
  }

  const live = [];
  const upcoming = [];
  const completed = [];

  for (const match of uniqueMatches.values()) {
    const status = String(match.status || "").toLowerCase();

    const isCompleted =
      match.matchEnded === true ||
      /won by|draw|tied|no result|abandoned|cancelled|completed/.test(status);

    const isScheduled =
      /match starts|starts at|scheduled|yet to start/.test(status);

    if (isCompleted) {
      completed.push(match);
    } else if (isScheduled || match.matchStarted === false) {
      upcoming.push(match);
    } else if (match.matchStarted === true) {
      live.push(match);
    } else {
      // Unknown provider status: don't falsely label it LIVE.
      upcoming.push(match);
    }
  }

  return {
    live,
    upcoming,
    completed
  };
}

// Public function used by the API route.
export async function getCricketMatches(forceRefresh = false) {
  if (
    !forceRefresh &&
    cache.data &&
    Date.now() < cache.expiresAt
  ) {
    return cache.data;
  }

  const [liveMatches, allMatches] = await Promise.all([
    fetchMatches("currentMatches"),
    fetchMatches("matches")
  ]);

  const data = classifyMatches(allMatches, liveMatches);

  cache = {
    data,
    expiresAt: Date.now() + CACHE_TTL
  };

  return data;
}
