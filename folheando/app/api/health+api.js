import { getSupabaseServerConfig } from '../../lib/supabaseServer';

export function GET() {
  const { url, publishableKey, secretKey, jwksUrl } = getSupabaseServerConfig();

  return Response.json({
    ok: true,
    service: 'folheando-api',
    supabaseConfigured: Boolean(url && publishableKey),
    supabaseAdminConfigured: Boolean(url && secretKey),
    jwksConfigured: Boolean(jwksUrl),
    timestamp: new Date().toISOString(),
  });
}
