import Plunk from "@plunk/node";

let client: Plunk | undefined;

export const getPlunkClient = (): Plunk => {
  if (client) return client;
  const apiKey = process.env.PLUNK_API_KEY;
  if (!apiKey) throw new Error("Missing PLUNK_API_KEY environment variable.");
  client = new Plunk(apiKey);
  return client;
};
