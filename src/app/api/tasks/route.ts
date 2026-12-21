import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { createTaskPlan, type PlannedAction } from "@/lib/task-planner";
import { startPulseWorkflow } from "@/temporal/client";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  try {
    const result = await getPool().query(
      "select t.id,t.instruction,t.summary,t.status,t.created_at,t.updated_at,t.result," +
      "coalesce(json_agg(json_build_object('id',a.id,'operation',a.operation,'packageName',a.package_name," +
      "'parameters',a.parameters,'risk',a.risk,'reason',a.reason,'status',a.status)) " +
      "filter(where a.id is not null),'[]') as actions " +
      "from pulse_private.tasks t left join pulse_private.actions a on a.task_id=t.id " +
      "where t.owner_id='workspace' group by t.id order by t.created_at desc limit 50"
    );
    return NextResponse.json({ tasks: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Task history is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Enter a task instruction." }, { status: 400 });
  }
  const input = body as { instruction?: unknown };
  if (typeof input.instruction !== "string" || !input.instruction.trim() || input.instruction.length > 4000) {
    return NextResponse.json({ error: "Enter an instruction up to 4,000 characters." }, { status: 400 });
  }

  try {
    // Capability claims come only from a stored paired-device manifest.
    const deviceResult = await getPool().query(
      "select capability_manifest from pulse_private.devices " +
      "where owner_id='workspace' and revoked_at is null " +
      "order by last_seen_at desc nulls last limit 1"
    );
    const capabilities = deviceResult.rows[0]?.capability_manifest ?? null;
    const memoryRows = await getPool().query(
      "select content from pulse_private.memories where owner_id='workspace' order by updated_at desc limit 30"
    );
    const plan = await createTaskPlan(
      input.instruction.trim(),
      capabilities,
      memoryRows.rows.map(row => String(row.content))
    );

    const client = await getPool().connect();
    try {
      await client.query("begin");
      const inserted = await client.query(
        "insert into pulse_private.tasks(owner_id,instruction,summary,status) values('workspace',$1,$2,$3) returning id",
        [input.instruction.trim(), plan.summary, plan.actions.length ? "awaiting_approval" : "planning"]
      );
      const taskId = inserted.rows[0].id as string;
      const savedActions: Array<PlannedAction & { id: string }> = [];
      for (let i = 0; i < plan.actions.length; i++) {
        const action = plan.actions[i];
        const saved = await client.query(
          "insert into pulse_private.actions(task_id,sequence,operation,package_name,parameters,risk,reason,status) " +
          "values($1,$2,$3,$4,$5::jsonb,$6,$7,'proposed') returning id",
          [taskId, i, action.operation, action.packageName ?? null, JSON.stringify(action.parameters), action.risk, action.reason]
        );
        savedActions.push({ ...action, id: saved.rows[0].id });
      }
      await client.query(
        "insert into pulse_private.task_events(task_id,event_type,detail) values($1,'planned',$2::jsonb)",
        [taskId, JSON.stringify({ actionCount: plan.actions.length, requiresUserInput: plan.requiresUserInput ?? null })]
      );
      await client.query("commit");

      if (plan.actions.length) {
        try {
          await startPulseWorkflow(taskId);
        } catch {
          await getPool().query(
            "insert into pulse_private.task_events(task_id,event_type) values($1,'temporal_unavailable_postgres_queue_active')",
            [taskId]
          );
        }
      }
      return NextResponse.json({
        taskId,
        summary: plan.summary,
        actions: savedActions,
        requiresUserInput: plan.requiresUserInput,
        status: plan.actions.length ? "awaiting_approval" : "planning"
      }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  } catch {
    return NextResponse.json({ error: "Pulse could not safely plan that task. Check AI configuration and try again." }, { status: 503 });
  }
}
