# Architecture
React/Vite calls Express APIs and a native WebSocket endpoint. Express uses MongoDB
for users, matches, balls, predictions and chat. The simulator persists each ball
before broadcasting it. Gemini commentary is asynchronous and never blocks the feed.

## Reconnect
A socket subscribes to live events before querying history after `since`. Events
arriving during replay are buffered. History is sent in ascending sequence order,
then buffered events are flushed with sequence-based deduplication.

## Scoring
Only legal deliveries increment legalBalls. Runs include batter runs and extras.
Overs are formatted from legal balls. Prediction uniqueness is enforced by a
compound database index; exact bucket earns 10, adjacent earns 3, otherwise 0.

## Scaling
The included WebSocket hub is single-process. For multiple instances, publish ball
events through Redis Pub/Sub, load-balance WebSocket connections, add metrics and
load-test. No 100,000-client capacity is claimed.
