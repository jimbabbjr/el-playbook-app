

import type { Handler } from '@netlify/functions'

// Expects ZAPIER_WEBHOOK_URL to be set in Netlify env (and `.env` when using `netlify dev`).
const ZAPIER_WEBHOOK_URL = process.env.ZAPIER_WEBHOOK_URL || ''

// Minimal CORS helper for local dev and embedded use
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export const handler: Handler = async (event, context) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: 'ok' }
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ error: 'Method not allowed' }) }
  }

  if (!ZAPIER_WEBHOOK_URL) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Missing ZAPIER_WEBHOOK_URL' }) }
  }

  try {
    const nowIso = new Date().toISOString()

    // Parse incoming payload
    const body = JSON.parse(event.body || '{}') as {
      email?: string
      action?: string
      stepKey?: string
      stepTitle?: string
      scores?: Record<string, number>
      simple?: number
      weighted?: number
      answers?: Record<string, string>
      profile?: { stage?: string; teamSize?: string; revenue?: string }
    }

    const { email, action, stepKey, stepTitle, scores, simple, weighted, answers, profile } = body

    // Basic validation — keep it human-friendly but strict enough
    if (!email || !email.includes('@')) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Valid email is required' }) }
    }
    if (!action || !action.trim()) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Action text is required' }) }
    }

    // Shape payload for Zapier/Sheets. Keep both flattened columns and JSON blobs.
    const payload = {
      timestamp: nowIso,
      email,
      step_key: stepKey || '',
      step_title: stepTitle || '',
      action,
      simple_score: typeof simple === 'number' ? simple : '',
      weighted_score: typeof weighted === 'number' ? weighted : '',
      profile_stage: profile?.stage || '',
      profile_team_size: profile?.teamSize || '',
      profile_revenue: profile?.revenue || '',
      // JSON blobs for richer analysis in Sheets or downstream tools
      scores_json: scores ? JSON.stringify(scores) : '{}',
      answers_json: answers ? JSON.stringify(answers) : '{}',
      // useful request context
      ip: event.headers['x-forwarded-for'] || event.headers['client-ip'] || '',
      user_agent: event.headers['user-agent'] || '',
      referrer: event.headers['referer'] || event.headers['referrer'] || '',
      function_id: context.invokedFunctionArn || '',
    }

    // Forward to Zapier webhook
    const resp = await fetch(ZAPIER_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      return {
        statusCode: 502,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Webhook failed', status: resp.status, body: text }),
      }
    }

    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ ok: true }) }
  } catch (err: any) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: err?.message || 'Unknown error' }),
    }
  }
}