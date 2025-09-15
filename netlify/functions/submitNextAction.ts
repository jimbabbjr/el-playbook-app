// netlify/functions/submitNextAction.ts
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

// Use Netlify/Node 18 native fetch (no node-fetch import)
const ALLOW_ORIGIN = "*";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isEmail = (v?: string) => !!v && EMAIL_RE.test(v.trim());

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
    // Make it obvious in Network > Response what’s wrong
    return json(500, { error: "Missing ZAPIER_WEBHOOK_URL (set in Netlify env and redeploy)" });
  }

  try {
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

    // normalize inputs
    const cleanAction = (action || '').trim();
    const cleanEmailDirect = (email || '').trim();

    // attempt recovery from answers if email missing or invalid
    let recoveredEmail = cleanEmailDirect;
    if (!isEmail(recoveredEmail)) {
      const fromKnown = (answers?.['s0_email'] || '').trim();
      if (isEmail(fromKnown)) recoveredEmail = fromKnown;

      if (!isEmail(recoveredEmail) && answers) {
        const anyValue = Object.values(answers).find(v => isEmail(String(v)));
        if (anyValue) recoveredEmail = String(anyValue);
      }
    }

    if (!isEmail(recoveredEmail)) {
      return json(400, { error: "Valid email is required", sawEmail: cleanEmailDirect || null, recoveredFromAnswers: !!answers });
    }
    if (!cleanAction) return json(400, { error: "Action text is required" });

    const id = Math.random().toString(36).slice(2) + Date.now().toString(36);

    const payload = {
      id,
      timestamp: new Date().toISOString(),
      email: recoveredEmail,
      step_key: stepKey ?? "",
      step_title: stepTitle ?? "",
      action: cleanAction,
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

    // Log a tiny breadcrumb to Netlify function logs
    console.log("submitNextAction->POST to Zapier", {
      hasWebhook: !!webhook,
      hasEmail: !!recoveredEmail,
      step: payload.step_key,
    });

    const resp = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const text = await resp.text().catch(() => "");

    if (!resp.ok) {
      console.error("Zapier webhook non-2xx:", resp.status, text.slice(0, 300));
      // Echo back details so you can see them in the browser Network tab
      return json(resp.status || 502, {
        error: "Zapier webhook error",
        status: resp.status,
        bodyPreview: text.slice(0, 500),
      });
    }

    return json(200, {
      ok: true,
      id,
      zapStatus: resp.status,
      zapBodyPreview: text.slice(0, 120),
    });
  } catch (err: any) {
    console.error("submitNextAction fatal error:", err);
    return json(500, {
      error: err?.message || "Unexpected error in submitNextAction",
      stackPreview: err?.stack ? String(err.stack).split("\n").slice(0, 3).join("\n") : undefined,
    });
  }
};