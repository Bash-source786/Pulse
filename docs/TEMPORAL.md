# Temporal durable task tracking

Pulse uses PostgreSQL as the authoritative task/action state and Temporal as the durable workflow supervisor. The workflow tracks a task from creation through approval, device execution and terminal state. Signals can cancel an active workflow. Device actions remain in the database queue and are claimed by a paired native device.

## Environment
- TEMPORAL_ADDRESS
- TEMPORAL_NAMESPACE (defaults to default)
- TEMPORAL_TASK_QUEUE (defaults to pulse-operator)
- TEMPORAL_API_KEY (optional for local Temporal; required by many hosted deployments)

## Run a worker
Install dependencies and run npm run worker:temporal in a persistent Railway worker service. Do not run the worker inside a short-lived serverless request.

## Important boundary
Temporal does not itself operate the phone. The Android foreground executor polls the database-backed device queue. If Temporal is unavailable, the PostgreSQL task state remains the source of truth; the app must not report completion without a native action result.
