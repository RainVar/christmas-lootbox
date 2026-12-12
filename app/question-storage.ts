import "server-only";
import type { ExchangeId } from "./exchange-id";
import type { Redis } from "@upstash/redis";
import { maxQuestions, type GuestQuestion, type QuestionInbox } from "./guest-questions";
import { questionRoundKey, readQuestionRound, rosterKey, RosterError, verifyQuestionSender } from "./roster-storage";

const saveThread = `
  local roster = redis.call("GET", KEYS[1])
  if not roster or cjson.decode(roster).questionRound ~= ARGV[1] then return -1 end
  if (redis.call("HGET", KEYS[2], ARGV[2]) or "") ~= ARGV[3] then return 0 end
  redis.call("HSET", KEYS[2], ARGV[2], ARGV[4])
  return 1
`;

function inbox(available: boolean, questions: GuestQuestion[]): QuestionInbox {
  return { available, questions, unanswered: questions.filter(({ answer }) => answer === undefined).length };
}

async function readThread(client: Redis, key: string, guestId: string) {
  const raw = await client.hget<string>(key, guestId);
  return { raw: raw ?? "", questions: raw ? JSON.parse(raw) as GuestQuestion[] : [] };
}

export async function readQuestions(exchange: ExchangeId, guestId: string) {
  const { client, available, round } = await readQuestionRound(exchange, guestId);
  const { questions } = round ? await readThread(client, questionRoundKey(exchange, round), guestId) : { questions: [] };
  return inbox(available, questions);
}

async function changeThread(exchange: ExchangeId, client: Redis, round: string, guestId: string, change: (questions: GuestQuestion[]) => GuestQuestion[]) {
  const key = questionRoundKey(exchange, round);
  for (let attempt = 0; attempt < 8; attempt++) {
    const { raw, questions } = await readThread(client, key, guestId);
    const updated = change(questions);
    const result = await client.eval<string[], number>(saveThread, [rosterKey(exchange), key], [
      round, guestId, raw, updated === questions ? raw : JSON.stringify(updated),
    ]);
    if (result === 1) return inbox(true, updated);
    if (result === -1) throw new RosterError("The draw changed. Open your messages again.", 409);
  }
  throw new RosterError("The conversation changed while saving. Try again.", 409);
}

export async function askQuestion(exchange: ExchangeId, guestId: string, code: string, questionId: string, message: string) {
  const { client, round, recipientId } = await verifyQuestionSender(exchange, guestId, code);
  return changeThread(exchange, client, round, recipientId, (questions) => {
    const existing = questions.find(({ id }) => id === questionId);
    if (existing) {
      if (existing.question === message) return questions;
      throw new RosterError("This question was already sent.", 409);
    }
    if (questions.length >= maxQuestions) throw new RosterError("You’ve sent all five questions for this draw.", 409);
    return [...questions, { id: questionId, question: message }];
  });
}

export async function answerQuestion(exchange: ExchangeId, guestId: string, questionId: string, message: string) {
  const { client, round } = await readQuestionRound(exchange, guestId);
  if (!round) throw new RosterError("This question is no longer available.", 404);
  return changeThread(exchange, client, round, guestId, (questions) => {
    const question = questions.find(({ id }) => id === questionId);
    if (!question) throw new RosterError("This question is no longer available.", 404);
    if (question.answer === message) return questions;
    if (question.answer !== undefined) throw new RosterError("This question already has an answer.", 409, "already-answered");
    return questions.map((item) => item === question ? { ...item, answer: message } : item);
  });
}
