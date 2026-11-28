export const maxQuestions = 5;
export const maxMessageLength = 500;

export type GuestQuestion = {
  id: string;
  question: string;
  answer?: string;
};

export type QuestionStatus = {
  available: boolean;
  unanswered: number;
};

export type QuestionInbox = QuestionStatus & {
  questions: GuestQuestion[];
};

export type QuestionChange =
  | { action: "ask"; guestId: string; code: string; questionId: string; message: string }
  | { action: "answer"; guestId: string; questionId: string; message: string };
