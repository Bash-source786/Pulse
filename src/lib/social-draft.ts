import { Agent, run, setDefaultOpenAIKey } from "@openai/agents";
import { z } from "zod";

const DraftSchema = z.object({
  content: z.string().min(1).max(20000),
  notes: z.string().max(1000).optional(),
  missingInformation: z.string().max(1000).optional()
});

export async function generateSocialDraft(input: {
  provider: string;
  destination: string;
  goal: string;
  context?: string;
}) {
  const key = process.env.PULSE_OPENAI_API_KEY;
  if (!key) throw new Error("AI drafting is not configured on this server.");
  setDefaultOpenAIKey(key);
  const agent = new Agent({
    name: "Pulse Social Draft Writer",
    model: process.env.PULSE_MODEL || "gpt-4o-mini",
    instructions: [
      "Write a draft for the specified social platform and destination.",
      "Use only facts and claims supplied in the user's goal and context. Never invent personal experiences, metrics, sources, endorsements, events or results.",
      "Do not claim to have posted, sent or interacted with anyone.",
      "Return a polished draft that the user can review and edit. Do not add a fake signature or hashtags unless appropriate.",
      "If critical information is missing, either ask for it in missingInformation or use clearly marked placeholders in the draft.",
      "Do not generate deceptive impersonation, spam, harassment, threats or manipulative mass outreach.",
      "The output is a draft only. A separate user approval is required before any external action."
    ].join(" "),
    outputType: DraftSchema
  });
  const result = await run(agent, JSON.stringify(input));
  if (!result.finalOutput) throw new Error("Pulse could not generate a draft.");
  return DraftSchema.parse(result.finalOutput);
}
