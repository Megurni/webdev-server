import "express-session";
declare module "express-session" {
  interface SessionData {
    currentUser?: { _id: string; role: string; [key: string]: unknown };
  }
}
