import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

type LivroEstante = {
  estanteId: string;
  livroId: string;
  titulo: string;
  autor: string;
  categoria: string;
  capa: string | null;
  sinopse: string;
  paginas: number;
  paginaAtual: number;
  status: string;
  paginaWiki?: string;
  textoImportado?: string;
  arquivoUrl?: string;
};

const FILTROS_STATUS = ['Todos', 'Lendo', 'Quero Ler', 'Concluídos'];

const MAPA_CLASSICOS_WIKI: Record<string, { paginaWiki: string; sinopse: string }> = {
  'dom casmurro': {
    paginaWiki: 'Dom Casmurro',
    sinopse:
      'Bento Santiago narra sua juventude e o casamento com Capitu, construindo um dos maiores enigmas literários da língua portuguesa.',
  },
  'memórias póstumas de brás cubas': {
    paginaWiki: 'Memórias Póstumas de Brás Cubas',
    sinopse:
      'Narrado por um defunto-autor, o romance inaugura o Realismo no Brasil com humor fino, ironia e crítica social.',
  },
  'o cortiço': {
    paginaWiki: 'O Cortiço',
    sinopse:
      'Obra-prima do Naturalismo brasileiro que retrata a vida coletiva, as ambições e as paixões em uma habitação popular carioca.',
  },
  'quincas borba': {
    paginaWiki: 'Quincas Borba',
    sinopse:
      'Rubião herda a fortuna e o cachorro do filósofo Quincas Borba, mudando-se para o Rio de Janeiro onde enfrenta a ambição da alta sociedade.',
  },
  iracema: {
    paginaWiki: 'Iracema',
    sinopse:
      'Lenda poética do Ceará sobre o encontro entre a índia tabajara Iracema e o guerreiro português Martim.',
  },
  'o alienista': {
    paginaWiki: 'O Alienista',
    sinopse:
      'O Dr. Simão Bacamarte funda a Casa Verde em Itaguaí para estudar a mente humana e acaba internando quase toda a cidade.',
  },
  'a moreninha': {
    paginaWiki: 'A Moreninha',
    sinopse:
      'Durante um feriado na ilha de Paquetá, o estudante Augusto faz uma aposta sobre o amor que muda sua vida ao conhecer Carolina.',
  },
  senhora: {
    paginaWiki: 'Senhora',
    sinopse:
      'Após enriquecer repentinamente, Aurélia Camargo decide comprar o casamento com Fernando Seixas, o homem que a havia abandonado por interesse.',
  },
  'o ateneu': {
    paginaWiki: 'O Ateneu',
    sinopse:
      'Sérgio relembra sua adolescência em um rígido internato carioca dirigido pelo autoritário Aristarco.',
  },
  'triste fim de policarpo quaresma': {
    paginaWiki: 'Triste Fim de Policarpo Quaresma',
    sinopse:
      'O idealista major Policarpo Quaresma dedica a vida ao amor pelo Brasil, mas enfrenta a incompreensão e a burocracia do país.',
  },
  'a escrava isaura': {
    paginaWiki: 'A Escrava Isaura',
    sinopse:
      'A história de Isaura, jovem educada na fazenda de Leôncio que luta por sua liberdade e dignidade no Brasil imperial.',
  },
  'o primo basílio': {
    paginaWiki: 'O Primo Basílio',
    sinopse:
      'Em Lisboa, a rotina burguesa de Luísa é abalada pela chegada de seu primo Basílio e pela chantagem da criada Juliana.',
  },
};

const CARACTERES_POR_PAGINA_LEITOR = 1300;

function mostrarMensagem(titulo: string, mensagem: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${titulo}\n\n${mensagem}`);
  } else {
    Alert.alert(titulo, mensagem);
  }
}

function limparHtmlWiki(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<table[\s\S]*?<\/table>/gi, '')
    .replace(
      /<div[^>]*class="[^"]*(ws-noexport|noprint|mw-editsection|toc|references|reflist)[^"]*"[\s\S]*?<\/div>/gi,
      ''
    )
    .replace(/<span[^>]*class="[^"]*mw-editsection[^"]*"[\s\S]*?<\/span>/gi, '')
    .replace(/<sup[^>]*class="[^"]*reference[^"]*"[\s\S]*?<\/sup>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/\[editar\]/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function limparTextoGutenberg(bruto: string): string {
  let texto = bruto.replace(/\r\n/g, '\n');
  const inicioMatch = texto.match(
    /\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*/i
  );
  if (inicioMatch && inicioMatch.index !== undefined) {
    texto = texto.slice(inicioMatch.index + inicioMatch[0].length);
  }
  const fimMatch = texto.match(
    /\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*/i
  );
  if (fimMatch && fimMatch.index !== undefined) {
    texto = texto.slice(0, fimMatch.index);
  }
  return texto.replace(/\n{3,}/g, '\n\n').trim();
}

function dividirTextoEmPaginas(
  texto: string,
  tamanhoPagina = CARACTERES_POR_PAGINA_LEITOR
): string[] {
  const limpo = texto.trim();
  if (!limpo) return [''];
  if (limpo.length <= tamanhoPagina) return [limpo];

  const paginas: string[] = [];
  let inicio = 0;

  while (inicio < limpo.length) {
    let fim = Math.min(inicio + tamanhoPagina, limpo.length);

    if (fim < limpo.length) {
      const quebraParagrafo = limpo.lastIndexOf('\n\n', fim);
      if (quebraParagrafo > inicio + tamanhoPagina * 0.4) {
        fim = quebraParagrafo;
      } else {
        const quebraPonto = limpo.lastIndexOf('. ', fim);
        if (quebraPonto > inicio + tamanhoPagina * 0.5) {
          fim = quebraPonto + 1;
        } else {
          const quebraEspaco = limpo.lastIndexOf(' ', fim);
          if (quebraEspaco > inicio + tamanhoPagina * 0.5) {
            fim = quebraEspaco;
          }
        }
      }
    }

    const trecho = limpo.slice(inicio, fim).trim();
    if (trecho) paginas.push(trecho);
    inicio = fim;
  }

  return paginas.length > 0 ? paginas : [limpo];
}

function normalizarStatusExibicao(status: string): string {
  if (status === 'Concluido' || status === 'Concluído') return 'Concluído';
  if (status === 'Quero Ler') return 'Quero Ler';
  return 'Lendo';
}

export default function EstanteScreen() {
  const router = useRouter();
  const [carregando, setCarregando] = useState(true);
  const [naoLogado, setNaoLogado] = useState(false);
  const [livrosEstante, setLivrosEstante] = useState<LivroEstante[]>([]);
  const [filtroAtivo, setFiltroAtivo] = useState('Todos');
  const [busca, setBusca] = useState('');

  const [livroSelecionado, setLivroSelecionado] = useState<LivroEstante | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [notas, setNotas] = useState<string[]>([]);
  const [mostrandoInputNota, setMostrandoInputNota] = useState(false);
  const [textoNovaNota, setTextoNovaNota] = useState('');


  const [lendoNoApp, setLendoNoApp] = useState(false);
  const [carregandoTexto, setCarregandoTexto] = useState(false);
  const [textoLeitor, setTextoLeitor] = useState('');
  const [paginaLeitor, setPaginaLeitor] = useState<number>(0);
  const [tamanhoFonte, setTamanhoFonte] = useState(16);

  const leitorScrollRef = useRef<ScrollView | null>(null);

  const paginasDoLeitor = useMemo(
    () => dividirTextoEmPaginas(textoLeitor, CARACTERES_POR_PAGINA_LEITOR),
    [textoLeitor]
  );

  useFocusEffect(
    useCallback(() => {
      carregarEstante();
    }, [])
  );

  async function carregarEstante() {
    setCarregando(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setNaoLogado(true);
        setLivrosEstante([]);
        return;
      }

      setNaoLogado(false);

      const { data, error } = await supabase
        .from('estante')
        .select('id, livro_id, pagina_atual, status, atualizado_em, livros(*)')
        .eq('user_id', user.id)
        .order('atualizado_em', { ascending: false });

      if (error || !data) {
        setLivrosEstante([]);
        return;
      }

      const mapeados: LivroEstante[] = (data as any[])
        .filter((item) => item?.livros)
        .map((item) => {
          const l = item.livros;
          const chaveTitulo = String(l.titulo || '').trim().toLowerCase();
          const classico = MAPA_CLASSICOS_WIKI[chaveTitulo];

          return {
            estanteId: item.id,
            livroId: item.livro_id,
            titulo: l.titulo || 'Livro sem título',
            autor: l.autor || 'Autor não informado',
            categoria: l.categoria || 'Clássicos',
            capa: l.capa_url || null,
            sinopse:
              l.sinopse ||
              classico?.sinopse ||
              'Livro salvo na sua estante do Folheando.',
            paginas: l.total_paginas || 200,
            paginaAtual: item.pagina_atual || 1,
            status: item.status || 'Lendo',
            paginaWiki: classico?.paginaWiki,
            textoImportado: l.conteudo_texto || undefined,
            arquivoUrl: l.arquivo_url || undefined,
          };
        });

      setLivrosEstante(mapeados);
    } finally {
      setCarregando(false);
    }
  }

  const livrosFiltrados = useMemo(() => {
    return livrosEstante.filter((livro) => {
      const statusNorm = normalizarStatusExibicao(livro.status);
      const passaStatus =
        filtroAtivo === 'Todos' ||
        (filtroAtivo === 'Concluídos' && statusNorm === 'Concluído') ||
        statusNorm === filtroAtivo;

      if (!passaStatus) return false;

      const termo = busca.trim().toLowerCase();
      if (!termo) return true;

      return (
        livro.titulo.toLowerCase().includes(termo) ||
        livro.autor.toLowerCase().includes(termo)
      );
    });
  }, [livrosEstante, filtroAtivo, busca]);

  function abrirLivro(livro: LivroEstante) {
    setLivroSelecionado(livro);
    setLendoNoApp(false);
    setTextoLeitor('');
    setPaginaLeitor(0);
    setNotas([]);
    setMostrandoInputNota(false);
    setTextoNovaNota('');
  }

  async function carregarLivroWikisource(paginaWiki: string): Promise<string> {
    const url = `https://pt.wikisource.org/w/api.php?action=parse&page=${encodeURIComponent(
      paginaWiki
    )}&redirects=1&prop=text|links&format=json&origin=*`;
    const res = await fetch(url);
    const data = await res.json();

    const tituloResolvido = data?.parse?.title || paginaWiki;
    const base = tituloResolvido.split('/')[0];
    const links: string[] = (data?.parse?.links || [])
      .filter((l: any) => l.ns === 0 && l.exists !== undefined)
      .map((l: any) => l['*']);

    const subpaginas = Array.from(new Set(links)).filter(
      (t) =>
        t.startsWith(`${base}/`) &&
        !/\/(Índice|Capa|Ficha|Notas|Errata|Bibliografia|Tradução)/i.test(t)
    );

    if (subpaginas.length > 0) {
      const capitulosTexto = await Promise.all(
        subpaginas.slice(0, 50).map(async (sub) => {
          const capRes = await fetch(
            `https://pt.wikisource.org/w/api.php?action=parse&page=${encodeURIComponent(
              sub
            )}&redirects=1&prop=text&format=json&origin=*`
          );
          const capData = await capRes.json();
          const nomeCap = sub.split('/').pop() || sub;
          const corpoCap = limparHtmlWiki(capData?.parse?.text?.['*'] || '');
          return `${nomeCap}\n\n${corpoCap}`;
        })
      );
      return capitulosTexto.join('\n\n');
    }

    return limparHtmlWiki(data?.parse?.text?.['*'] || '');
  }

  async function buscarTextoGutendex(titulo: string, autor: string): Promise<string> {
    const query = encodeURIComponent(`${titulo} ${autor}`.trim());
    const res = await fetch(`https://gutendex.com/books?languages=pt&search=${query}`);
    if (!res.ok) return '';

    const data = await res.json();
    const item = data?.results?.[0];
    const formats = item?.formats || {};
    const urlTxt =
      formats['text/plain; charset=utf-8'] ||
      formats['text/plain; charset=us-ascii'] ||
      formats['text/plain'];

    if (!urlTxt) return '';

    try {
      const txtRes = await fetch(urlTxt);
      if (txtRes.ok) {
        return limparTextoGutenberg(await txtRes.text());
      }
    } catch {
      // Fallback via proxy caso haja bloqueio CORS no navegador
    }

    const proxyRes = await fetch(
      `https://api.allorigins.win/raw?url=${encodeURIComponent(urlTxt)}`
    );
    if (proxyRes.ok) {
      return limparTextoGutenberg(await proxyRes.text());
    }

    return '';
  }

  function abrirPdfExterno(url: string) {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(url);
    }
  }

  async function abrirLeitorNoApp(livro: LivroEstante) {
    setLendoNoApp(true);
    setPaginaLeitor(0);

    if (livro.textoImportado) {
      setTextoLeitor(livro.textoImportado);
      return;
    }

    if (livro.arquivoUrl) {
      abrirPdfExterno(livro.arquivoUrl);
      setTextoLeitor(
        `${livro.titulo} — ${livro.autor}\n\nO arquivo PDF deste livro foi aberto em uma nova aba do navegador. Caso o navegador tenha bloqueado a abertura automática, toque no botão "Abrir PDF" na barra superior.`
      );
      return;
    }

    setCarregandoTexto(true);
    try {
      let conteudo = '';
      if (livro.paginaWiki) {
        conteudo = await carregarLivroWikisource(livro.paginaWiki);
      } else {
        conteudo = await buscarTextoGutendex(livro.titulo, livro.autor);
      }

      if (conteudo && conteudo.length > 200) {
        setTextoLeitor(conteudo);
      } else {
        setTextoLeitor(
          `${livro.titulo} — ${livro.autor}\n\n${livro.sinopse}\n\n(Não foi possível obter o texto integral automaticamente. Você também pode clicar em "Carregar .TXT" no topo para abrir um arquivo local.)`
        );
      }
    } catch {
      setTextoLeitor(livro.sinopse);
    } finally {
      setCarregandoTexto(false);
    }
  }

  function importarTxtNoLeitor() {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !livroSelecionado) {
      mostrarMensagem(
        'Aviso',
        'Selecione um arquivo .TXT no navegador para carregar o texto completo.'
      );
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,text/plain';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const conteudo = await file.text();
      if (!conteudo.trim()) return;

      const atualizado: LivroEstante = {
        ...livroSelecionado,
        textoImportado: conteudo,
      };
      setLivroSelecionado(atualizado);
      setLivrosEstante((prev) =>
        prev.map((item) =>
          item.estanteId === atualizado.estanteId ? atualizado : item
        )
      );
      setTextoLeitor(conteudo);
      setPaginaLeitor(0);
    };
    input.click();
  }

  function avancarPaginaLeitor() {
    if (paginaLeitor < paginasDoLeitor.length - 1) {
      setPaginaLeitor((p) => p + 1);
      leitorScrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }

  function voltarPaginaLeitor() {
    if (paginaLeitor > 0) {
      setPaginaLeitor((p) => p - 1);
      leitorScrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }

  async function atualizarPaginaLivro(novaPag: number) {
    if (!livroSelecionado) return;

    const total = livroSelecionado.paginas || 200;
    const paginaLimitada = Math.min(Math.max(1, novaPag), total);
    const statusAtualizado =
      paginaLimitada >= total ? 'Concluido' : 'Lendo';

    const atualizado: LivroEstante = {
      ...livroSelecionado,
      paginaAtual: paginaLimitada,
      status: statusAtualizado,
    };

    setLivroSelecionado(atualizado);
    setLivrosEstante((prev) =>
      prev.map((item) =>
        item.estanteId === atualizado.estanteId ? atualizado : item
      )
    );

    await supabase
      .from('estante')
      .update({
        pagina_atual: paginaLimitada,
        status: statusAtualizado,
        atualizado_em: new Date().toISOString(),
      })
      .eq('id', livroSelecionado.estanteId);
  }

  async function removerDaEstante(livro: LivroEstante) {
    if (removendo) return;
    setRemovendo(true);
    try {
      const { error } = await supabase
        .from('estante')
        .delete()
        .eq('id', livro.estanteId);

      if (error) {
        mostrarMensagem('Erro ao remover', error.message);
        return;
      }

      setLivrosEstante((prev) =>
        prev.filter((item) => item.estanteId !== livro.estanteId)
      );
      setLivroSelecionado(null);
      mostrarMensagem('Removido', `"${livro.titulo}" foi removido da sua Estante.`);
    } finally {
      setRemovendo(false);
    }
  }

  function salvarNota() {
    if (!textoNovaNota.trim()) return;
    setNotas((prev) => [...prev, textoNovaNota.trim()]);
    setTextoNovaNota('');
    setMostrandoInputNota(false);
  }

  function excluirNota(index: number) {
    setNotas((prev) => prev.filter((_, idx) => idx !== index));
  }

  if (livroSelecionado && lendoNoApp) {
    const temPaginaAnterior = paginaLeitor > 0;
    const temProximaPagina = paginaLeitor < paginasDoLeitor.length - 1;

    return (
      <View style={styles.container}>
        <View style={styles.leitorTopBar}>
          <TouchableOpacity
            style={styles.leitorBtnVoltar}
            onPress={() => setLendoNoApp(false)}
          >
            <Text style={styles.setaVoltar}>← Voltar</Text>
          </TouchableOpacity>

          <Text style={styles.leitorTitulo} numberOfLines={1}>
            {livroSelecionado.titulo}
          </Text>

          {livroSelecionado.arquivoUrl ? (
            <TouchableOpacity
              style={styles.leitorBtnBaixar}
              onPress={() => abrirPdfExterno(livroSelecionado.arquivoUrl!)}
            >
              <Text style={styles.leitorTxtBaixar}>Abrir PDF</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.leitorBtnBaixar}
              onPress={importarTxtNoLeitor}
            >
              <Text style={styles.leitorTxtBaixar}>Carregar .TXT</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.controlesFonte}>
          <TouchableOpacity
            style={styles.btnFonte}
            onPress={() => setTamanhoFonte((f) => Math.max(13, f - 2))}
          >
            <Text style={styles.txtBtnFonte}>A-</Text>
          </TouchableOpacity>

          <Text style={styles.labelFonte}>Fonte {tamanhoFonte}px</Text>

          <TouchableOpacity
            style={styles.btnFonte}
            onPress={() => setTamanhoFonte((f) => Math.min(26, f + 2))}
          >
            <Text style={styles.txtBtnFonte}>A+</Text>
          </TouchableOpacity>
        </View>

        {carregandoTexto ? (
          <View style={styles.centralizado}>
            <ActivityIndicator size="large" color="#C85A28" />
            <Text style={styles.textoCarregando}>
              Carregando livro completo...
            </Text>
          </View>
        ) : (
          <>
            <ScrollView
              ref={leitorScrollRef}
              contentContainerStyle={styles.leitorScrollNativo}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.leitorTituloPagina}>{livroSelecionado.titulo}</Text>
              <Text style={[styles.textoLivroCorrido, { fontSize: tamanhoFonte }]}>
                {paginasDoLeitor[paginaLeitor] || textoLeitor}
              </Text>
            </ScrollView>

            <View style={styles.barraPaginacaoLeitor}>
              <TouchableOpacity
                style={[
                  styles.btnSetaLeitor,
                  !temPaginaAnterior && styles.btnSetaDesabilitado,
                ]}
                onPress={voltarPaginaLeitor}
                disabled={!temPaginaAnterior}
              >
                <Text style={styles.txtSetaLeitor}>← Anterior</Text>
              </TouchableOpacity>

              <Text style={styles.indicadorPaginaLeitor}>
                Página {paginaLeitor + 1} de {paginasDoLeitor.length}
              </Text>

              <TouchableOpacity
                style={[
                  styles.btnSetaLeitor,
                  !temProximaPagina && styles.btnSetaDesabilitado,
                ]}
                onPress={avancarPaginaLeitor}
                disabled={!temProximaPagina}
              >
                <Text style={styles.txtSetaLeitor}>Próxima →</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    );
  }

  if (livroSelecionado) {
    const progressoPercent = Math.min(
      100,
      Math.max(
        4,
        Math.round((livroSelecionado.paginaAtual / livroSelecionado.paginas) * 100)
      )
    );

    return (
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.detalhesScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.detalhesHeaderBg}>
            <TouchableOpacity
              style={styles.botaoVoltarDetalhes}
              onPress={() => setLivroSelecionado(null)}
            >
              <Text style={styles.setaVoltar}>←</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.detalhesCapaWrapper}>
            {livroSelecionado.capa ? (
              <Image
                source={{ uri: livroSelecionado.capa }}
                style={styles.detalhesCapa}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.detalhesCapa, styles.capaEditorial]}>
                <View style={styles.faixaCapaEditorial} />
                <Text style={styles.textoCapaEditorial} numberOfLines={4}>
                  {livroSelecionado.titulo}
                </Text>
                <Text style={styles.subCapaEditorial} numberOfLines={1}>
                  {livroSelecionado.autor}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.detalhesInfoCentral}>
            <Text style={styles.detalhesTitulo}>{livroSelecionado.titulo}</Text>
            <Text style={styles.detalhesAutor}>{livroSelecionado.autor}</Text>

            <View style={styles.tagsRow}>
              <View style={styles.detalhesTagCategoria}>
                <Text style={styles.detalhesTextoCategoria}>
                  {livroSelecionado.categoria}
                </Text>
              </View>

              <View style={styles.tagGratuito}>
                <Text style={styles.textoTagGratuito}>
                  {normalizarStatusExibicao(livroSelecionado.status)}
                </Text>
              </View>
            </View>

            <View style={styles.detalhesBotoesRow}>
              <TouchableOpacity
                style={styles.botaoPdf}
                activeOpacity={0.85}
                onPress={() => abrirLeitorNoApp(livroSelecionado)}
              >
                <Text style={styles.textoBotaoPdf}>
                  {livroSelecionado.arquivoUrl ? 'Abrir PDF' : 'Ler Livro Completo'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botaoEstanteAtivo}
                activeOpacity={0.85}
                disabled={removendo}
                onPress={() => removerDaEstante(livroSelecionado)}
              >
                <Text style={styles.textoBotaoEstanteAtivo}>
                  {removendo ? 'Removendo...' : '✕ Remover da Estante'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.detalhesCorpo}>
            <View style={styles.secaoProgressoHeader}>
              <Text style={styles.labelSecao}>Página atual</Text>
              <View style={styles.controlesPagina}>
                <TouchableOpacity
                  style={styles.btnPaginaMini}
                  onPress={() =>
                    atualizarPaginaLivro(Math.max(1, livroSelecionado.paginaAtual - 10))
                  }
                >
                  <Text style={styles.txtBtnPaginaMini}>-10</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPaginaMini}
                  onPress={() =>
                    atualizarPaginaLivro(Math.max(1, livroSelecionado.paginaAtual - 1))
                  }
                >
                  <Text style={styles.txtBtnPaginaMini}>←</Text>
                </TouchableOpacity>
                <Text style={styles.textoContagemPagina}>
                  {livroSelecionado.paginaAtual} / {livroSelecionado.paginas}
                </Text>
                <TouchableOpacity
                  style={styles.btnPaginaMini}
                  onPress={() =>
                    atualizarPaginaLivro(
                      Math.min(
                        livroSelecionado.paginas,
                        livroSelecionado.paginaAtual + 1
                      )
                    )
                  }
                >
                  <Text style={styles.txtBtnPaginaMini}>→</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPaginaMini}
                  onPress={() =>
                    atualizarPaginaLivro(
                      Math.min(
                        livroSelecionado.paginas,
                        livroSelecionado.paginaAtual + 10
                      )
                    )
                  }
                >
                  <Text style={styles.txtBtnPaginaMini}>+10</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.barraProgressoFundo}>
              <View
                style={[styles.barraProgressoFill, { width: `${progressoPercent}%` }]}
              />
            </View>

            <Text style={styles.labelSecao}>Sinopse</Text>
            <Text style={styles.textoSinopse}>{livroSelecionado.sinopse}</Text>

            <Text style={styles.labelMinhasNotas}>Minhas Notas</Text>

            {notas.map((nota, idx) => (
              <View key={`${idx}-${nota}`} style={styles.itemNota}>
                <Text style={styles.textoItemNota}>{nota}</Text>
                <TouchableOpacity
                  style={styles.btnExcluirNota}
                  activeOpacity={0.75}
                  onPress={() => excluirNota(idx)}
                >
                  <Text style={styles.txtBtnExcluirNota}>Excluir</Text>
                </TouchableOpacity>
              </View>
            ))}

            {mostrandoInputNota ? (
              <View style={styles.caixaNovaNota}>
                <TextInput
                  style={styles.inputNota}
                  placeholder="Escreva sua anotação sobre o livro..."
                  placeholderTextColor="#9A8480"
                  value={textoNovaNota}
                  onChangeText={setTextoNovaNota}
                  multiline
                />
                <View style={styles.acoesNota}>
                  <TouchableOpacity
                    style={styles.btnCancelarNota}
                    onPress={() => setMostrandoInputNota(false)}
                  >
                    <Text style={styles.txtCancelarNota}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnSalvarNota} onPress={salvarNota}>
                    <Text style={styles.txtSalvarNota}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.botaoAdicionarNota}
                onPress={() => setMostrandoInputNota(true)}
              >
                <Text style={styles.textoBotaoAdicionarNota}>+ Adicionar Nota</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>

        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.85}
          onPress={() => router.push('/cadastrar' as any)}
        >
          <Text style={styles.textoFab}>+</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitulo}>MINHA ESTANTE</Text>
      </View>

      <View style={styles.header}>
        <Text style={styles.tituloHeader}>MINHA ESTANTE</Text>
        <Text style={styles.subtituloHeader}>
          {livrosEstante.length}{' '}
          {livrosEstante.length === 1 ? 'livro salvo' : 'livros salvos'}
        </Text>

        {!naoLogado && livrosEstante.length > 0 && (
          <View style={styles.caixaBusca}>
            <TextInput
              style={styles.inputBusca}
              placeholder="Filtrar livros na estante..."
              placeholderTextColor="#9A8480"
              value={busca}
              onChangeText={setBusca}
            />
            {busca.length > 0 && (
              <TouchableOpacity onPress={() => setBusca('')}>
                <Text style={styles.botaoLimpar}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {!naoLogado && (
        <View style={styles.wrapperCategorias}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.listaCategorias}
          >
            {FILTROS_STATUS.map((filtro) => {
              const ativo = filtroAtivo === filtro;
              return (
                <TouchableOpacity
                  key={filtro}
                  style={[styles.chip, ativo && styles.chipAtivo]}
                  onPress={() => setFiltroAtivo(filtro)}
                >
                  <Text style={[styles.textoChip, ativo && styles.textoChipAtivo]}>
                    {filtro}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {carregando ? (
        <View style={styles.centralizado}>
          <ActivityIndicator size="large" color="#C85A28" />
          <Text style={styles.textoCarregando}>Carregando sua estante...</Text>
        </View>
      ) : naoLogado ? (
        <View style={styles.centralizado}>
          <Text style={styles.textoVazioTitulo}>Você ainda não entrou na conta</Text>
          <Text style={styles.textoVazioSub}>
            Faça login na aba Perfil para visualizar e abrir os livros da sua estante.
          </Text>
          <TouchableOpacity
            style={styles.btnIrPerfil}
            onPress={() => router.push('/perfil' as any)}
          >
            <Text style={styles.txtBtnIrPerfil}>Ir para Perfil</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={livrosFiltrados}
          keyExtractor={(item) => item.estanteId}
          contentContainerStyle={styles.listaEstante}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.vazioBox}>
              <Text style={styles.textoVazioTitulo}>Nenhum livro por aqui</Text>
              <Text style={styles.textoVazioSub}>
                Adicione livros na aba Explorar para começar sua leitura.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const percentual = Math.min(
              100,
              Math.max(4, Math.round((item.paginaAtual / item.paginas) * 100))
            );
            const statusTexto = normalizarStatusExibicao(item.status);

            return (
              <TouchableOpacity
                style={styles.cardLivroEstante}
                activeOpacity={0.85}
                onPress={() => abrirLivro(item)}
              >
                <View style={styles.capaEstanteWrapper}>
                  {item.capa ? (
                    <Image
                      source={{ uri: item.capa }}
                      style={styles.capaEstante}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.capaEstante, styles.capaEditorial]}>
                      <View style={styles.faixaCapaEditorial} />
                      <Text style={styles.textoCapaMini} numberOfLines={3}>
                        {item.titulo}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.infoEstanteWrapper}>
                  <View style={styles.linhaTopoCard}>
                    <Text style={styles.tituloLivroEstante} numberOfLines={2}>
                      {item.titulo}
                    </Text>
                    <View style={styles.badgeStatus}>
                      <Text style={styles.txtBadgeStatus}>{statusTexto}</Text>
                    </View>
                  </View>

                  <Text style={styles.autorLivroEstante} numberOfLines={1}>
                    {item.autor}
                  </Text>

                  <View style={styles.progressoCardBox}>
                    <View style={styles.progressoTextoRow}>
                      <Text style={styles.txtPaginasCard}>
                        Pág. {item.paginaAtual} de {item.paginas}
                      </Text>
                      <Text style={styles.txtPercentCard}>{percentual}%</Text>
                    </View>
                    <View style={styles.barraProgressoCardFundo}>
                      <View
                        style={[
                          styles.barraProgressoCardFill,
                          { width: `${percentual}%` },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => router.push('/cadastrar' as any)}
      >
        <Text style={styles.textoFab}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  topBar: { backgroundColor: '#C85A28', paddingVertical: 12, paddingHorizontal: 18 },
  topBarTitulo: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  setaVoltar: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  header: { paddingTop: 14, paddingHorizontal: 18, paddingBottom: 6 },
  tituloHeader: { fontSize: 24, fontWeight: '900', color: '#C85A28', letterSpacing: 0.5 },
  subtituloHeader: { fontSize: 14, color: '#4A2C2A', marginTop: 2, marginBottom: 12 },
  caixaBusca: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C85A28',
    paddingHorizontal: 12,
    height: 40,
  },
  inputBusca: { flex: 1, fontSize: 13, color: '#4A2C2A' },
  botaoLimpar: { color: '#9A8480', fontSize: 14, paddingLeft: 8 },
  wrapperCategorias: { paddingVertical: 10 },
  listaCategorias: { paddingHorizontal: 18 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    marginRight: 8,
  },
  chipAtivo: { backgroundColor: '#C85A28' },
  textoChip: { fontSize: 12, color: '#4A2C2A', fontWeight: '500' },
  textoChipAtivo: { color: '#FFFFFF', fontWeight: '700' },
  centralizado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  textoCarregando: { marginTop: 10, color: '#7A5C58', fontSize: 14, textAlign: 'center' },
  vazioBox: { alignItems: 'center', marginTop: 48, paddingHorizontal: 20 },
  textoVazioTitulo: {
    fontSize: 16,
    fontWeight: '800',
    color: '#3A2320',
    textAlign: 'center',
  },
  textoVazioSub: {
    fontSize: 13,
    color: '#7A5C58',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  btnIrPerfil: {
    marginTop: 16,
    backgroundColor: '#C85A28',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  txtBtnIrPerfil: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  listaEstante: { paddingHorizontal: 18, paddingTop: 6, paddingBottom: 90 },
  cardLivroEstante: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EFEAE6',
    padding: 12,
    marginBottom: 12,
    elevation: 2,
  },
  capaEstanteWrapper: {
    width: 68,
    height: 100,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#EFEAE6',
  },
  capaEstante: { width: '100%', height: '100%' },
  capaEditorial: {
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
    backgroundColor: '#FDF2EC',
    borderWidth: 1,
    borderColor: '#E6C2B0',
  },
  faixaCapaEditorial: {
    width: 22,
    height: 3,
    backgroundColor: '#C85A28',
    borderRadius: 2,
  },
  textoCapaMini: {
    fontSize: 9,
    color: '#3A2320',
    textAlign: 'center',
    fontWeight: '800',
  },
  textoCapaEditorial: {
    fontSize: 12,
    color: '#3A2320',
    textAlign: 'center',
    fontWeight: '800',
    lineHeight: 16,
  },
  subCapaEditorial: {
    fontSize: 9,
    color: '#C85A28',
    fontWeight: '700',
    textAlign: 'center',
  },
  infoEstanteWrapper: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
  },
  linhaTopoCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  tituloLivroEstante: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: '#2D1B18',
  },
  badgeStatus: {
    backgroundColor: '#FDF2EC',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  txtBadgeStatus: { fontSize: 10, fontWeight: '700', color: '#C85A28' },
  autorLivroEstante: { fontSize: 12, color: '#6E5B57', marginTop: 2 },
  progressoCardBox: { marginTop: 10 },
  progressoTextoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  txtPaginasCard: { fontSize: 11, color: '#6E5B57', fontWeight: '600' },
  txtPercentCard: { fontSize: 11, color: '#C85A28', fontWeight: '700' },
  barraProgressoCardFundo: {
    height: 6,
    backgroundColor: '#EFEAE6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barraProgressoCardFill: {
    height: '100%',
    backgroundColor: '#C85A28',
    borderRadius: 3,
  },

  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#C85A28',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  textoFab: { color: '#FFFFFF', fontSize: 26, lineHeight: 28 },

  detalhesScroll: { paddingBottom: 90 },
  detalhesHeaderBg: {
    backgroundColor: '#C85A28',
    height: 150,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  botaoVoltarDetalhes: { alignSelf: 'flex-start', padding: 4 },
  detalhesCapaWrapper: { alignItems: 'center', marginTop: -90 },
  detalhesCapa: {
    width: 115,
    height: 170,
    borderRadius: 6,
    backgroundColor: '#EFEAE6',
    elevation: 5,
  },
  detalhesInfoCentral: { alignItems: 'center', paddingHorizontal: 22, marginTop: 12 },
  detalhesTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2D1B18',
    textAlign: 'center',
  },
  detalhesAutor: { fontSize: 13, color: '#6E5B57', marginTop: 3, textAlign: 'center' },
  tagsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  detalhesTagCategoria: {
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 3,
  },
  detalhesTextoCategoria: { fontSize: 11, color: '#C85A28', fontWeight: '600' },
  tagGratuito: {
    backgroundColor: '#E8F5E9',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 3,
  },
  textoTagGratuito: { fontSize: 11, color: '#2E7D32', fontWeight: '700' },
  detalhesBotoesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
  },
  botaoPdf: {
    backgroundColor: '#C85A28',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoBotaoPdf: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  botaoEstanteAtivo: {
    backgroundColor: '#FDF2EC',
    borderWidth: 1,
    borderColor: '#C85A28',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoBotaoEstanteAtivo: { color: '#9C421A', fontSize: 12, fontWeight: '700' },
  detalhesCorpo: { paddingHorizontal: 22, marginTop: 22 },
  secaoProgressoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  controlesPagina: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  btnPaginaMini: {
    backgroundColor: '#FDF2EC',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  txtBtnPaginaMini: { fontSize: 11, color: '#C85A28', fontWeight: '700' },
  textoContagemPagina: {
    fontSize: 11,
    color: '#6E5B57',
    fontWeight: '600',
    marginHorizontal: 2,
  },
  barraProgressoFundo: {
    height: 8,
    backgroundColor: '#EFEAE6',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 18,
  },
  barraProgressoFill: { height: '100%', backgroundColor: '#C85A28', borderRadius: 4 },
  labelSecao: { fontSize: 13, fontWeight: '700', color: '#2D1B18', marginBottom: 6 },
  textoSinopse: { fontSize: 13, color: '#4A2C2A', lineHeight: 19, marginBottom: 20 },
  labelMinhasNotas: {
    fontSize: 13,
    fontWeight: '700',
    color: '#C85A28',
    marginBottom: 8,
  },
  itemNota: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEAE6',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  textoItemNota: {
    flex: 1,
    fontSize: 12,
    color: '#3A2320',
    lineHeight: 17,
  },
  btnExcluirNota: {
    backgroundColor: '#FDF2EC',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 10,
  },
  txtBtnExcluirNota: {
    fontSize: 11,
    color: '#C85A28',
    fontWeight: '700',
  },
  botaoAdicionarNota: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 5,
    backgroundColor: '#FFFFFF',
  },
  textoBotaoAdicionarNota: { fontSize: 11, color: '#C85A28', fontWeight: '600' },
  caixaNovaNota: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 10,
    padding: 10,
  },
  inputNota: {
    fontSize: 13,
    color: '#3A2320',
    minHeight: 55,
    textAlignVertical: 'top',
  },
  acoesNota: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8,
  },
  btnCancelarNota: { paddingHorizontal: 12, paddingVertical: 6 },
  txtCancelarNota: { fontSize: 12, color: '#7A5C58' },
  btnSalvarNota: {
    backgroundColor: '#C85A28',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  txtSalvarNota: { fontSize: 12, color: '#FFFFFF', fontWeight: '700' },

  leitorTopBar: {
    backgroundColor: '#C85A28',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  leitorBtnVoltar: { paddingRight: 8 },
  leitorTitulo: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginHorizontal: 6,
  },
  leitorBtnBaixar: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  leitorTxtBaixar: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  controlesFonte: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEAE6',
    backgroundColor: '#FFFFFF',
  },
  btnFonte: {
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  txtBtnFonte: { color: '#C85A28', fontWeight: '700', fontSize: 12 },
  labelFonte: { fontSize: 12, color: '#6E5B57' },
  leitorScrollNativo: { padding: 22, paddingBottom: 36 },
  leitorTituloPagina: {
    fontSize: 18,
    fontWeight: '800',
    color: '#C85A28',
    marginBottom: 14,
  },
  textoLivroCorrido: { color: '#2D1B18', lineHeight: 26 },
  barraPaginacaoLeitor: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EFEAE6',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  btnSetaLeitor: {
    backgroundColor: '#C85A28',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  txtSetaLeitor: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  indicadorPaginaLeitor: { fontSize: 12, fontWeight: '700', color: '#4A2C2A' },
  btnSetaDesabilitado: { opacity: 0.35 },
});