/**
 * The Quran Foundation Content API v4 client the page fetch and the tajweed
 * pack build both use.
 *
 * Credentials come from `QF_CLIENT_ID` / `QF_CLIENT_SECRET`, set in the
 * environment or in the gitignored `.env` at the repo root. Authentication is
 * the OAuth2 client-credentials flow with the `content` scope; every request
 * then carries the bearer token and the client id.
 */
import { existsSync, readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

export const QF_API_BASE = "https://apis.quran.foundation/content/api/v4";
export const QF_TOKEN_URL = "https://oauth2.quran.foundation/oauth2/token";
/** The API tolerates this pace; 604 pages take about a minute. */
export const QF_RATE_LIMIT_DELAY = 100;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export type QfCredentials = { clientId: string; clientSecret: string };

export type QfApiWord = {
  id: number;
  position: number;
  page_number: number;
  line_number: number;
  char_type_name: string;
  [field: string]: unknown;
};

export type QfApiVerse = {
  id: number;
  verse_key: string;
  chapter_id?: number;
  words: QfApiWord[];
};

export type QfPageResponse = { verses: QfApiVerse[] };

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Reads the client credentials. `.env` wins only when the process environment
 * does not already set them.
 */
export function loadQfCredentials(
  envPath: string = join(ROOT, ".env"),
): QfCredentials {
  let clientId = process.env.QF_CLIENT_ID;
  let clientSecret = process.env.QF_CLIENT_SECRET;

  if ((!clientId || !clientSecret) && existsSync(envPath)) {
    for (const line of readFileSync(envPath, "utf-8").split(/\r?\n/)) {
      const separator = line.indexOf("=");
      if (separator < 0) continue;
      const key = line.slice(0, separator).trim();
      const value = line.slice(separator + 1).trim();
      if (!value) continue;
      if (key === "QF_CLIENT_ID") clientId = value;
      if (key === "QF_CLIENT_SECRET") clientSecret = value;
    }
  }

  if (!clientId || !clientSecret) {
    throw new Error(
      "QF_CLIENT_ID and QF_CLIENT_SECRET must be set in the environment or in .env",
    );
  }
  return { clientId, clientSecret };
}

export async function getQfAccessToken({
  clientId,
  clientSecret,
}: QfCredentials): Promise<string> {
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(QF_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials&scope=content",
  });

  if (!response.ok) {
    throw new Error(`Failed to get access token: ${await response.text()}`);
  }
  const data = (await response.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("The token response carried no access_token");
  }
  return data.access_token;
}

/** A non-retryable HTTP answer, so callers can react to 401 by re-authenticating. */
export class QfHttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "QfHttpError";
  }
}

export type QfPageRequest = {
  token: string;
  clientId: string;
  /** Mushaf edition, 1 for the Madinah page division. */
  mushaf: number;
  /** Comma-separated `word_fields`, in the order the API returns them. */
  wordFields: string;
};

/**
 * Fetches one page. Retries a throttled or failed request twice before giving
 * up, so a single 429 cannot abandon a 604-page run.
 */
export async function fetchQfPage(
  pageNumber: number,
  { token, clientId, mushaf, wordFields }: QfPageRequest,
): Promise<QfPageResponse> {
  const url =
    `${QF_API_BASE}/verses/by_page/${pageNumber}` +
    `?words=true&mushaf=${mushaf}&word_fields=${wordFields}`;

  for (let attempt = 1; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { "x-auth-token": token, "x-client-id": clientId },
      });
    } catch (error) {
      if (attempt >= 3) throw error;
      await sleep(1000 * attempt);
      continue;
    }

    if (response.ok) return (await response.json()) as QfPageResponse;
    if (attempt >= 3 || (response.status < 500 && response.status !== 429)) {
      throw new QfHttpError(
        response.status,
        `Failed to fetch page ${pageNumber}: ${response.status} ${response.statusText}`,
      );
    }
    await sleep(1000 * attempt);
  }
}
