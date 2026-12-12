import { isDrawCode } from "../../guest-roster";
import { maxMessageLength } from "../../guest-questions";
import { answerQuestion, askQuestion, readQuestions } from "../../question-storage";
import { requestExchange, RosterError } from "../../roster-storage";

const questionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function respond(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function respondToError(error: unknown) {
  if (error instanceof RosterError) return respond({ error: error.message, code: error.code }, error.status);
  console.error("Guest questions request failed.", error instanceof Error ? error.name : "Unknown error");
  return respond({ error: "Messages are unavailable. Try again." }, 503);
}

export async function GET(request: Request) {
  try {
    const query = new URL(request.url).searchParams;
    const guestId = query.get("guestId");
    if (!guestId?.trim()) throw new RosterError("Choose a guest to see their messages.");
    const { available, unanswered, questions } = await readQuestions(requestExchange(request), guestId);
    return respond(query.has("count") ? { available, unanswered } : { available, unanswered, questions });
  } catch (error) {
    return respondToError(error);
  }
}

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return respond({ error: "Send messages as JSON." }, 415);
  }

  try {
    const text = await request.text();
    if (text.length > 8192) throw new RosterError("This message is too large.", 413);
    let body: Record<string, unknown> | null;
    try {
      body = JSON.parse(text);
    } catch {
      throw new RosterError("Invalid message JSON.");
    }
    if (!body || typeof body.guestId !== "string" || !body.guestId.trim() ||
        typeof body.questionId !== "string" || !questionIdPattern.test(body.questionId)) {
      throw new RosterError("Invalid message request.");
    }
    const { action, guestId, questionId, code } = body;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > maxMessageLength) {
      throw new RosterError(`Enter a message between 1 and ${maxMessageLength} characters.`);
    }
    if (action === "ask" && isDrawCode(code)) return respond(await askQuestion(requestExchange(request), guestId, code, questionId, message));
    if (action === "answer") return respond(await answerQuestion(requestExchange(request), guestId, questionId, message));
    throw new RosterError("Invalid message request.");
  } catch (error) {
    return respondToError(error);
  }
}
