// Minimal Netlify types so this file compiles without @netlify/functions
type NetlifyEvent = {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body?: string | null;
};
type NetlifyContext = Record<string, any>;
type Handler = (
  event: NetlifyEvent,
  context: NetlifyContext
) => Promise<{
  statusCode: number;
  headers?: Record<string, string>;
  body?: string;
}>;

 // Let TypeScript accept process.env without adding @types/node
declare const process: any;

import fetch from 'node-fetch';

// CORS — keep permissive for now; you can lock this down to your site origin.
const ALLOW_ORIGIN = "*";

function json(statusCode: number, body: unknown) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": ALLOW_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
    body: JSON.stringify(body),
  };
}

export const handler: Handler = async (event, context) => {
  // Preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": ALLOW_ORIGIN,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
      body: "",
    };
  }

  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const webhook = process.env.ZAPIER_WEBHOOK_URL;
  if (!webhook) {
    return json(500, { error: "Missing ZAPIER_WEBHOOK_URL" });
  }

  try {
    // Parse & validate input
    let body: any = {};
    try {
      body = event.body ? JSON.parse(event.body) : {};
    } catch {
      return json(400, { error: "Invalid JSON body" });
    }

    const {
      email,
      action,
      stepKey,
      stepTitle,
      scores,
      simple,
      weighted,
      answers,
      profile,
    } = body as {
      email?: string;
      action?: string;
      stepKey?: string;
      stepTitle?: string;
      scores?: Record<string, number>;
      simple?: number;
      weighted?: number;
      answers?: Record<string, string>;
      profile?: { stage?: string; teamSize?: string; revenue?: string };
    };

    if (!email || !email.includes("@")) {
      return json(400, { error: "Valid email is required" });
    }
    if (!action || !action.trim()) {
      return json(400, { error: "Action text is required" });
    }

    // We don’t strictly require step metadata, but it really helps downstream.
    const safeStepKey = stepKey ?? "";
    const safeStepTitle = stepTitle ?? "";

    const payload = {
      timestamp: new Date().toISOString(),
      email,
      step_key: safeStepKey,
      step_title: safeStepTitle,
      action,
      simple_score: typeof simple === "number" ? simple : "",
      weighted_score: typeof weighted === "number" ? weighted : "",
      profile_stage: profile?.stage ?? "",
      profile_team_size: profile?.teamSize ?? "",
      profile_revenue: profile?.revenue ?? "",
      scores_json: scores ? JSON.stringify(scores) : "{}",
      answers_json: answers ? JSON.stringify(answers) : "{}",
      ip: event.headers["x-forwarded-for"] || event.headers["client-ip"] || "",
      user_agent: event.headers["user-agent"] || "",
      referrer: event.headers["referer"] || event.headers["referrer"] || "",
      function_id: (context as any).invokedFunctionArn || "",
    };

    const resp = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const text = await resp.text().catch(() => "");

    if (!resp.ok) {
      // Bubble up Zapier error details to the browser for easier debugging
      return json(resp.status || 502, {
        error: "Zapier webhook error",
        status: resp.status,
        body: text?.slice(0, 500) ?? "",
      });
    }

    return json(200, {
      ok: true,
      zapStatus: resp.status,
      zapBodyPreview: text?.slice(0, 120) ?? "",
    });
  } catch (err: any) {
    console.error('submitNextAction fatal error:', err);
    return json(500, {
      error: err?.message || 'Unexpected error in submitNextAction',
      name: err?.name || undefined,
      stack: err?.stack ? String(err.stack).split('\n').slice(0, 3).join('\n') : undefined,
    });
  }
};