const DOMINIOS_PERMITIDOS = ['gutenberg.org', 'gutendex.com', 'wikisource.org'];

function isDominioPermitido(urlString) {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return DOMINIOS_PERMITIDOS.some(
      (dominio) => host === dominio || host.endsWith(`.${dominio}`)
    );
  } catch {
    return false;
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return Response.json(
      { error: 'Parâmetro "url" é obrigatório.' },
      { status: 400 }
    );
  }

  if (!isDominioPermitido(targetUrl)) {
    return Response.json(
      { error: 'Domínio não permitido para proxy de leitura.' },
      { status: 403 }
    );
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Folheando/1.0 (+https://folheando.app)',
      },
    });

    if (!upstream.ok) {
      return Response.json(
        { error: `Falha ao buscar conteúdo (${upstream.status}).` },
        { status: upstream.status }
      );
    }

    const texto = await upstream.text();
    return new Response(texto, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
      },
    });
  } catch {
    return Response.json(
      { error: 'Erro ao conectar ao servidor de origem.' },
      { status: 502 }
    );
  }
}
