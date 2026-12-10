import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

const LOGO_FOLHEANDO = require('../../assets/images/logo-folheando.png');

type LivroCatalogo = {
  id: string;
  titulo: string;
  autor: string;
  categoria: string;
  capa: string | null;
  sinopse: string;
  paginas: number;
  paginaWiki?: string;
  urlTxtGutenberg?: string;
  textoImportado?: string;
  arquivoUrl?: string;
};

type RegistroEstante = {
  estanteId: string;
  livroId: string;
  paginaAtual: number;
  status: string;
};

const CATEGORIAS = [
  'Todos',
  'Romance',
  'Contos & Crônicas',
  'Clássicos',
  'Poesia',
  'História & Filosofia',
];

const LIVROS_COMPLETOS_PT: LivroCatalogo[] = [
  {
    id: 'wiki-dom-casmurro',
    titulo: 'Dom Casmurro',
    autor: 'Machado de Assis',
    categoria: 'Romance',
    capa: 'https://covers.openlibrary.org/b/title/Dom%20Casmurro-L.jpg',
    sinopse:
      'Bento Santiago narra sua juventude e o casamento com Capitu, construindo um dos maiores enigmas literários da língua portuguesa.',
    paginas: 256,
    paginaWiki: 'Dom Casmurro',
  },
  {
    id: 'wiki-bras-cubas',
    titulo: 'Memórias Póstumas de Brás Cubas',
    autor: 'Machado de Assis',
    categoria: 'Clássicos',
    capa: 'https://covers.openlibrary.org/b/title/Memorias%20Postumas%20de%20Bras%20Cubas-L.jpg',
    sinopse:
      'Narrado por um defunto-autor, o romance inaugura o Realismo no Brasil com humor fino, ironia e crítica social.',
    paginas: 240,
    paginaWiki: 'Memórias Póstumas de Brás Cubas',
  },
  {
    id: 'wiki-cortico',
    titulo: 'O Cortiço',
    autor: 'Aluísio Azevedo',
    categoria: 'Romance',
    capa: 'https://covers.openlibrary.org/b/title/O%20Cortico-L.jpg',
    sinopse:
      'Obra-prima do Naturalismo brasileiro que retrata a vida coletiva, as ambições e as paixões em uma habitação popular carioca.',
    paginas: 264,
    paginaWiki: 'O Cortiço',
  },
  {
    id: 'wiki-quincas-borba',
    titulo: 'Quincas Borba',
    autor: 'Machado de Assis',
    categoria: 'Clássicos',
    capa: 'https://covers.openlibrary.org/b/title/Quincas%20Borba-L.jpg',
    sinopse:
      'Rubião herda a fortuna e o cachorro do filósofo Quincas Borba, mudando-se para o Rio de Janeiro onde enfrenta a ambição da alta sociedade.',
    paginas: 272,
    paginaWiki: 'Quincas Borba',
  },
  {
    id: 'wiki-iracema',
    titulo: 'Iracema',
    autor: 'José de Alencar',
    categoria: 'Romance',
    capa: 'https://covers.openlibrary.org/b/title/Iracema-L.jpg',
    sinopse:
      'Lenda poética do Ceará sobre o encontro entre a índia tabajara Iracema e o guerreiro português Martim.',
    paginas: 136,
    paginaWiki: 'Iracema',
  },
  {
    id: 'wiki-alienista',
    titulo: 'O Alienista',
    autor: 'Machado de Assis',
    categoria: 'Contos & Crônicas',
    capa: 'https://covers.openlibrary.org/b/title/O%20Alienista-L.jpg',
    sinopse:
      'O Dr. Simão Bacamarte funda a Casa Verde em Itaguaí para estudar a mente humana e acaba internando quase toda a cidade.',
    paginas: 112,
    paginaWiki: 'O Alienista',
  },
  {
    id: 'wiki-moreninha',
    titulo: 'A Moreninha',
    autor: 'Joaquim Manuel de Macedo',
    categoria: 'Romance',
    capa: 'https://covers.openlibrary.org/b/title/A%20Moreninha-L.jpg',
    sinopse:
      'Durante um feriado na ilha de Paquetá, o estudante Augusto faz uma aposta sobre o amor que muda sua vida ao conhecer Carolina.',
    paginas: 192,
    paginaWiki: 'A Moreninha',
  },
  {
    id: 'wiki-senhora',
    titulo: 'Senhora',
    autor: 'José de Alencar',
    categoria: 'Romance',
    capa: 'https://covers.openlibrary.org/b/title/Senhora-L.jpg',
    sinopse:
      'Após enriquecer repentinamente, Aurélia Camargo decide comprar o casamento com Fernando Seixas, o homem que a havia abandonado por interesse.',
    paginas: 280,
    paginaWiki: 'Senhora',
  },
  {
    id: 'wiki-ateneu',
    titulo: 'O Ateneu',
    autor: 'Raul Pompeia',
    categoria: 'Clássicos',
    capa: 'https://covers.openlibrary.org/b/title/O%20Ateneu-L.jpg',
    sinopse:
      'Sérgio relembra sua adolescência em um rígido internato carioca dirigido pelo autoritário Aristarco.',
    paginas: 224,
    paginaWiki: 'O Ateneu',
  },
  {
    id: 'wiki-triste-fim',
    titulo: 'Triste Fim de Policarpo Quaresma',
    autor: 'Lima Barreto',
    categoria: 'Clássicos',
    capa: 'https://covers.openlibrary.org/b/title/Triste%20Fim%20de%20Policarpo%20Quaresma-L.jpg',
    sinopse:
      'O idealista major Policarpo Quaresma dedica a vida ao amor pelo Brasil, mas enfrenta a incompreensão e a burocracia do país.',
    paginas: 248,
    paginaWiki: 'Triste Fim de Policarpo Quaresma',
  },
  {
    id: 'wiki-escrava-isaura',
    titulo: 'A Escrava Isaura',
    autor: 'Bernardo Guimarães',
    categoria: 'Romance',
    capa: 'https://covers.openlibrary.org/b/title/A%20Escrava%20Isaura-L.jpg',
    sinopse:
      'A história de Isaura, jovem educada na fazenda de Leôncio que luta por sua liberdade e dignidade no Brasil imperial.',
    paginas: 208,
    paginaWiki: 'A Escrava Isaura',
  },
  {
    id: 'wiki-primo-basilio',
    titulo: 'O Primo Basílio',
    autor: 'Eça de Queirós',
    categoria: 'Romance',
    capa: 'https://covers.openlibrary.org/b/title/O%20Primo%20Basilio-L.jpg',
    sinopse:
      'Em Lisboa, a rotina burguesa de Luísa é abalada pela chegada de seu primo Basílio e pela chantagem da criada Juliana.',
    paginas: 384,
    paginaWiki: 'O Primo Basílio',
  },
];

const LIVROS_POR_PAGINA = 6;
const CARACTERES_POR_PAGINA_LEITOR = 1300;

function mostrarMensagem(titulo: string, mensagem: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${titulo}\n\n${mensagem}`);
  } else {
    Alert.alert(titulo, mensagem);
  }
}

function chaveLivro(titulo: string, autor: string): string {
  return `${titulo.trim().toLowerCase()}::${autor.trim().toLowerCase()}`;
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

function classificarCategoriaGutendex(subjects: string[] = []): string {
  const texto = subjects.join(' ').toLowerCase();
  if (texto.includes('poetry') || texto.includes('poesia')) return 'Poesia';
  if (texto.includes('short stories') || texto.includes('contos'))
    return 'Contos & Crônicas';
  if (texto.includes('history') || texto.includes('philosophy'))
    return 'História & Filosofia';
  if (texto.includes('fiction') || texto.includes('romance')) return 'Romance';
  return 'Clássicos';
}

function mapearGutendex(item: any): LivroCatalogo | null {
  const formats = item?.formats || {};
  const urlTxt =
    formats['text/plain; charset=utf-8'] ||
    formats['text/plain; charset=us-ascii'] ||
    formats['text/plain'];

  if (!urlTxt) return null;

  const autorBruto = item?.authors?.[0]?.name || 'Autor não informado';
  const autorFormatado = autorBruto.includes(',')
    ? autorBruto
        .split(',')
        .map((p: string) => p.trim())
        .reverse()
        .join(' ')
    : autorBruto;

  const categoria = classificarCategoriaGutendex(item?.subjects);

  return {
    id: `gut-${item.id}`,
    titulo: String(item.title || '').trim(),
    autor: autorFormatado,
    categoria,
    capa: formats['image/jpeg'] || null,
    sinopse:
      (Array.isArray(item.summaries) && item.summaries[0]) ||
      `Obra integral em português de ${autorFormatado}, disponível gratuitamente pelo Projeto Gutenberg.`,
    paginas: 220,
    urlTxtGutenberg: urlTxt,
  };
}

export default function ExplorarScreen() {
  const router = useRouter();
  const [livrosSupabase, setLivrosSupabase] = useState<LivroCatalogo[]>([]);
  const [livrosGutendex, setLivrosGutendex] = useState<LivroCatalogo[]>([]);
  const [livros, setLivros] = useState<LivroCatalogo[]>(LIVROS_COMPLETOS_PT);
  const [paginaCatalogo, setPaginaCatalogo] = useState<number>(1);
  const [busca, setBusca] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');
  const [carregando, setCarregando] = useState(false);

  const [mapaEstante, setMapaEstante] = useState<Record<string, RegistroEstante>>({});
  const [salvandoEstante, setSalvandoEstante] = useState(false);

  const [livroSelecionado, setLivroSelecionado] = useState<LivroCatalogo | null>(null);
  const [paginaAtual, setPaginaAtual] = useState<number>(1);
  const [notas, setNotas] = useState<string[]>([]);
  const [mostrandoInputNota, setMostrandoInputNota] = useState(false);
  const [textoNovaNota, setTextoNovaNota] = useState('');

  const [lendoNoApp, setLendoNoApp] = useState(false);
  const [carregandoTexto, setCarregandoTexto] = useState(false);
  const [textoLeitor, setTextoLeitor] = useState('');
  const [paginaLeitor, setPaginaLeitor] = useState<number>(0);
  const [tamanhoFonte, setTamanhoFonte] = useState(16);

  const leitorScrollRef = useRef<ScrollView | null>(null);
  const catalogoListRef = useRef<FlatList<LivroCatalogo> | null>(null);

  const catalogoCompleto = useMemo(() => {
    const vistos = new Set<string>();
    const combinado: LivroCatalogo[] = [];

    for (const item of [...livrosSupabase, ...LIVROS_COMPLETOS_PT, ...livrosGutendex]) {
      const chave = item.titulo.toLowerCase().trim();
      if (!chave || vistos.has(chave)) continue;
      vistos.add(chave);
      combinado.push(item);
    }

    return combinado;
  }, [livrosSupabase, livrosGutendex]);

  const totalPaginasCatalogo = Math.max(1, Math.ceil(livros.length / LIVROS_POR_PAGINA));
  const livrosDaPaginaAtual = useMemo(() => {
    const inicio = (paginaCatalogo - 1) * LIVROS_POR_PAGINA;
    return livros.slice(inicio, inicio + LIVROS_POR_PAGINA);
  }, [livros, paginaCatalogo]);

  const paginasDoLeitor = useMemo(
    () => dividirTextoEmPaginas(textoLeitor, CARACTERES_POR_PAGINA_LEITOR),
    [textoLeitor]
  );

  useEffect(() => {
    carregarAcervoGutendexPt();
  }, []);

  useEffect(() => {
    if (busca.trim()) return;
    if (categoriaAtiva === 'Todos') {
      setLivros(catalogoCompleto);
    } else {
      setLivros(catalogoCompleto.filter((l) => l.categoria === categoriaAtiva));
    }
  }, [catalogoCompleto, categoriaAtiva]);

  useFocusEffect(
    useCallback(() => {
      carregarLivrosCadastradosSupabase();
      sincronizarEstanteSupabase();
    }, [])
  );

  async function carregarLivrosCadastradosSupabase() {
    try {
      const { data: dadosDb } = await supabase.from('livros').select('*');
      if (!dadosDb) return;

      const mapeados: LivroCatalogo[] = dadosDb
        .filter((d: any) => d.conteudo_texto || d.arquivo_url || d.user_id)
        .reverse()
        .map((d: any) => ({
          id: `db-${d.id}`,
          titulo: d.titulo,
          autor: d.autor,
          categoria: d.categoria || 'Clássicos',
          capa: d.capa_url || null,
          sinopse: d.sinopse || 'Livro cadastrado no Folheando.',
          paginas: d.total_paginas || 200,
          textoImportado: d.conteudo_texto || undefined,
          arquivoUrl: d.arquivo_url || undefined,
        }));

      setLivrosSupabase(mapeados);
    } catch {
    }
  }

  async function carregarAcervoGutendexPt() {
    try {
      const res = await fetch('https://gutendex.com/books?languages=pt');
      if (!res.ok) return;
      const data = await res.json();
      const results: any[] = data?.results || [];

      const extras: LivroCatalogo[] = [];
      for (const item of results) {
        const mapeado = mapearGutendex(item);
        if (mapeado) extras.push(mapeado);
      }

      setLivrosGutendex(extras);
    } catch {

    }
  }

  async function sincronizarEstanteSupabase() {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('estante')
        .select('id, livro_id, pagina_atual, status, livros(id, titulo, autor)')
        .eq('user_id', user.id);

      if (!data) return;

      const novoMapa: Record<string, RegistroEstante> = {};
      for (const item of data as any[]) {
        if (item?.livros?.titulo) {
          const chave = chaveLivro(item.livros.titulo, item.livros.autor || '');
          novoMapa[chave] = {
            estanteId: item.id,
            livroId: item.livro_id,
            paginaAtual: item.pagina_atual || 1,
            status: item.status || 'Lendo',
          };
        }
      }
      setMapaEstante(novoMapa);
    } catch {
    }
  }

  function filtrarPorCategoria(cat: string) {
    setCategoriaAtiva(cat);
    setBusca('');
    setPaginaCatalogo(1);
    if (cat === 'Todos') {
      setLivros(catalogoCompleto);
    } else {
      setLivros(catalogoCompleto.filter((l) => l.categoria === cat));
    }
  }

  async function handlePesquisar() {
    const termo = busca.trim();
    if (!termo) {
      filtrarPorCategoria('Todos');
      return;
    }

    setCategoriaAtiva('');
    setPaginaCatalogo(1);
    setCarregando(true);

    const locais = catalogoCompleto.filter(
      (l) =>
        l.titulo.toLowerCase().includes(termo.toLowerCase()) ||
        l.autor.toLowerCase().includes(termo.toLowerCase())
    );

    try {
      const res = await fetch(
        `https://gutendex.com/books?languages=pt&search=${encodeURIComponent(termo)}`
      );
      const data = await res.json();
      const results: any[] = data?.results || [];

      const vistos = new Set(locais.map((l) => l.titulo.toLowerCase().trim()));
      const externos: LivroCatalogo[] = [];

      for (const item of results) {
        const mapeado = mapearGutendex(item);
        if (!mapeado) continue;
        const chave = mapeado.titulo.toLowerCase();
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        externos.push(mapeado);
      }

      setLivros([...locais, ...externos]);
    } catch {
      setLivros(locais);
    } finally {
      setCarregando(false);
    }
  }

  function irParaPaginaCatalogo(novaPagina: number) {
    const destino = Math.min(Math.max(1, novaPagina), totalPaginasCatalogo);
    setPaginaCatalogo(destino);
    catalogoListRef.current?.scrollToOffset({ offset: 0, animated: true });
  }

  function abrirDetalhes(livro: LivroCatalogo) {
    const chave = chaveLivro(livro.titulo, livro.autor);
    const registro = mapaEstante[chave];

    setLivroSelecionado(livro);
    setLendoNoApp(false);
    setTextoLeitor('');
    setPaginaLeitor(0);
    setPaginaAtual(registro?.paginaAtual || 1);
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

  async function carregarLivroGutenberg(urlTxt: string): Promise<string> {
    try {
      const res = await fetch(urlTxt);
      if (res.ok) {
        const bruto = await res.text();
        return limparTextoGutenberg(bruto);
      }
    } catch {
  
    }

    const proxyRes = await fetch(
      `https://api.allorigins.win/raw?url=${encodeURIComponent(urlTxt)}`
    );
    if (proxyRes.ok) {
      const brutoProxy = await proxyRes.text();
      return limparTextoGutenberg(brutoProxy);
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

  async function abrirLeitorNoApp(livro: LivroCatalogo) {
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
      } else if (livro.urlTxtGutenberg) {
        conteudo = await carregarLivroGutenberg(livro.urlTxtGutenberg);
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

      const atualizado: LivroCatalogo = {
        ...livroSelecionado,
        textoImportado: conteudo,
      };
      setLivroSelecionado(atualizado);
      setLivrosSupabase((prev) =>
        prev.map((item) => (item.id === atualizado.id ? atualizado : item))
      );
      setLivros((prev) =>
        prev.map((item) => (item.id === atualizado.id ? atualizado : item))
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

  async function alternarEstante(livro: LivroCatalogo) {
    if (!livro || salvandoEstante) return;
    setSalvandoEstante(true);

    try {
      const {
        data: { user },
        error: erroAuth,
      } = await supabase.auth.getUser();

      if (erroAuth || !user) {
        mostrarMensagem(
          'Login necessário',
          'Entre na sua conta na aba Perfil antes de adicionar livros à Estante.'
        );
        return;
      }

      let { data: livroDb } = await supabase
        .from('livros')
        .select('id')
        .eq('titulo', livro.titulo)
        .eq('autor', livro.autor)
        .maybeSingle();

      if (!livroDb) {
        let { data: criado, error: erroLivro } = await supabase
          .from('livros')
          .insert({
            titulo: livro.titulo,
            autor: livro.autor,
            capa_url: livro.capa,
            total_paginas: livro.paginas || 200,
          })
          .select('id')
          .single();

        if (erroLivro) {
          const tentativaCompleta = await supabase
            .from('livros')
            .insert({
              titulo: livro.titulo,
              autor: livro.autor,
              capa_url: livro.capa,
              total_paginas: livro.paginas || 200,
              categoria: livro.categoria || 'Clássicos',
              sinopse: livro.sinopse || '',
              user_id: user.id,
            })
            .select('id')
            .single();

          criado = tentativaCompleta.data;
          erroLivro = tentativaCompleta.error;
        }

        if (erroLivro || !criado) {
          mostrarMensagem(
            'Erro ao cadastrar livro',
            erroLivro?.message || 'Não foi possível salvar o livro no Supabase.'
          );
          return;
        }
        livroDb = criado;
      }

      const chave = chaveLivro(livro.titulo, livro.autor);

      const { data: jaExiste, error: erroBusca } = await supabase
        .from('estante')
        .select('id')
        .eq('user_id', user.id)
        .eq('livro_id', livroDb.id)
        .maybeSingle();

      if (erroBusca) {
        mostrarMensagem('Erro ao consultar estante', erroBusca.message);
        return;
      }

      if (jaExiste) {
        const { error: erroDelete } = await supabase
          .from('estante')
          .delete()
          .eq('id', jaExiste.id);

        if (erroDelete) {
          mostrarMensagem('Erro ao remover', erroDelete.message);
          return;
        }

        setMapaEstante((prev) => {
          const copia = { ...prev };
          delete copia[chave];
          return copia;
        });
        mostrarMensagem('Removido', `"${livro.titulo}" foi removido da sua Estante.`);
        return;
      }

      const pagInicial = Math.min(Math.max(1, paginaAtual), livro.paginas || 200);
      const { data: novoRegistro, error: erroEstante } = await supabase
        .from('estante')
        .insert({
          user_id: user.id,
          livro_id: livroDb.id,
          pagina_atual: pagInicial,
          status: 'Lendo',
          atualizado_em: new Date().toISOString(),
        })
        .select('id, livro_id, pagina_atual, status')
        .single();

      if (erroEstante || !novoRegistro) {
        mostrarMensagem(
          'Erro ao adicionar na estante',
          erroEstante?.message || 'Não foi possível salvar na estante.'
        );
        return;
      }

      setMapaEstante((prev) => ({
        ...prev,
        [chave]: {
          estanteId: novoRegistro.id,
          livroId: novoRegistro.livro_id,
          paginaAtual: novoRegistro.pagina_atual,
          status: novoRegistro.status,
        },
      }));

      mostrarMensagem('Adicionado!', `"${livro.titulo}" foi salvo na sua Estante!`);
    } catch (e: any) {
      mostrarMensagem('Erro inesperado', e?.message || String(e));
    } finally {
      setSalvandoEstante(false);
    }
  }

  async function atualizarPaginaLivro(novaPag: number) {
    setPaginaAtual(novaPag);
    if (!livroSelecionado) return;

    const chave = chaveLivro(livroSelecionado.titulo, livroSelecionado.autor);
    const registro = mapaEstante[chave];
    if (!registro) return;

    const total = livroSelecionado.paginas || 200;
    const statusAtualizado =
      novaPag === 0 ? 'Quero Ler' : novaPag >= total ? 'Concluido' : 'Lendo';

    await supabase
      .from('estante')
      .update({
        pagina_atual: Math.min(novaPag, total),
        status: statusAtualizado,
        atualizado_em: new Date().toISOString(),
      })
      .eq('id', registro.estanteId);

    setMapaEstante((prev) => ({
      ...prev,
      [chave]: {
        ...registro,
        paginaAtual: Math.min(novaPag, total),
        status: statusAtualizado,
      },
    }));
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
    const chaveAtual = chaveLivro(livroSelecionado.titulo, livroSelecionado.autor);
    const adicionado = !!mapaEstante[chaveAtual];
    const progressoPercent = Math.min(
      100,
      Math.max(4, Math.round((paginaAtual / livroSelecionado.paginas) * 100))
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
                  {livroSelecionado.arquivoUrl ? '✓ PDF Anexado' : '✓ Livro Completo'}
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
                style={[styles.botaoEstante, adicionado && styles.botaoEstanteAtivo]}
                activeOpacity={0.85}
                disabled={salvandoEstante}
                onPress={() => alternarEstante(livroSelecionado)}
              >
                <Text
                  style={[
                    styles.textoBotaoEstante,
                    adicionado && styles.textoBotaoEstanteAtivo,
                  ]}
                >
                  {salvandoEstante
                    ? 'Salvando...'
                    : adicionado
                    ? '✓ Na Estante'
                    : '+ Minha Estante'}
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
                  onPress={() => atualizarPaginaLivro(Math.max(1, paginaAtual - 10))}
                >
                  <Text style={styles.txtBtnPaginaMini}>-10</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPaginaMini}
                  onPress={() => atualizarPaginaLivro(Math.max(1, paginaAtual - 1))}
                >
                  <Text style={styles.txtBtnPaginaMini}>←</Text>
                </TouchableOpacity>
                <Text style={styles.textoContagemPagina}>
                  {paginaAtual} / {livroSelecionado.paginas}
                </Text>
                <TouchableOpacity
                  style={styles.btnPaginaMini}
                  onPress={() =>
                    atualizarPaginaLivro(
                      Math.min(livroSelecionado.paginas, paginaAtual + 1)
                    )
                  }
                >
                  <Text style={styles.txtBtnPaginaMini}>→</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPaginaMini}
                  onPress={() =>
                    atualizarPaginaLivro(
                      Math.min(livroSelecionado.paginas, paginaAtual + 10)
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
        <Text style={styles.setaVoltar}>←</Text>
      </View>

      <View style={styles.header}>
        <View style={styles.logoWrapper}>
          <Image
            source={LOGO_FOLHEANDO}
            style={styles.logoImagem}
            resizeMode="contain"
          />
        </View>

        <View style={styles.caixaBusca}>
          <TextInput
            style={styles.inputBusca}
            placeholder="Buscar livro ou autor (ex: Machado, Alencar, Eça)..."
            placeholderTextColor="#9A8480"
            value={busca}
            onChangeText={setBusca}
            onSubmitEditing={handlePesquisar}
            returnKeyType="search"
          />
          {busca.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setBusca('');
                filtrarPorCategoria('Todos');
              }}
            >
              <Text style={styles.botaoLimpar}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.wrapperCategorias}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listaCategorias}
        >
          {CATEGORIAS.map((cat) => {
            const ativo = categoriaAtiva === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, ativo && styles.chipAtivo]}
                onPress={() => filtrarPorCategoria(cat)}
              >
                <Text style={[styles.textoChip, ativo && styles.textoChipAtivo]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {carregando ? (
        <View style={styles.centralizado}>
          <ActivityIndicator size="large" color="#C85A28" />
          <Text style={styles.textoCarregando}>Buscando livros...</Text>
        </View>
      ) : (
        <FlatList
          ref={catalogoListRef}
          data={livrosDaPaginaAtual}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.linhaGrid}
          contentContainerStyle={styles.listaLivros}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.textoVazio}>Nenhum livro encontrado.</Text>
          }
          ListFooterComponent={
            livros.length > 0 ? (
              <View style={styles.paginacaoCatalogo}>
                <TouchableOpacity
                  style={[
                    styles.btnSetaCatalogo,
                    paginaCatalogo <= 1 && styles.btnSetaDesabilitado,
                  ]}
                  onPress={() => irParaPaginaCatalogo(paginaCatalogo - 1)}
                  disabled={paginaCatalogo <= 1}
                >
                  <Text style={styles.txtSetaCatalogo}>←</Text>
                </TouchableOpacity>

                <Text style={styles.textoPaginaCatalogo}>
                  Página {paginaCatalogo} de {totalPaginasCatalogo}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.btnSetaCatalogo,
                    paginaCatalogo >= totalPaginasCatalogo && styles.btnSetaDesabilitado,
                  ]}
                  onPress={() => irParaPaginaCatalogo(paginaCatalogo + 1)}
                  disabled={paginaCatalogo >= totalPaginasCatalogo}
                >
                  <Text style={styles.txtSetaCatalogo}>→</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => abrirDetalhes(item)}
            >
              <View style={styles.capaContainer}>
                {item.capa ? (
                  <Image
                    source={{ uri: item.capa }}
                    style={styles.capa}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.capa, styles.capaEditorial]}>
                    <View style={styles.faixaCapaEditorial} />
                    <Text style={styles.textoCapaEditorial} numberOfLines={4}>
                      {item.titulo}
                    </Text>
                    <Text style={styles.subCapaEditorial} numberOfLines={1}>
                      {item.autor}
                    </Text>
                  </View>
                )}
              </View>

              <Text style={styles.tituloLivro} numberOfLines={2}>
                {item.titulo}
              </Text>
              <Text style={styles.autorLivro} numberOfLines={1}>
                {item.autor}
              </Text>
            </TouchableOpacity>
          )}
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
  topBar: { backgroundColor: '#C85A28', paddingVertical: 10, paddingHorizontal: 16 },
  setaVoltar: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  header: { paddingTop: 10, paddingHorizontal: 18, paddingBottom: 6 },
  logoWrapper: {
    width: '100%',
    height: 112,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  logoImagem: {
    width: 310,
    height: 310,
  },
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
  textoVazio: { textAlign: 'center', color: '#7A5C58', marginTop: 40 },
  listaLivros: { paddingHorizontal: 22, paddingTop: 6, paddingBottom: 90 },
  linhaGrid: { justifyContent: 'space-between', marginBottom: 18 },
  card: { width: '46%' },
  capaContainer: {
    width: '100%',
    aspectRatio: 0.68,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#EFEAE6',
    marginBottom: 6,
    elevation: 2,
  },
  capa: { width: '100%', height: '100%' },
  capaEditorial: {
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FDF2EC',
    borderWidth: 1,
    borderColor: '#E6C2B0',
  },
  faixaCapaEditorial: {
    width: 28,
    height: 3,
    backgroundColor: '#C85A28',
    borderRadius: 2,
    marginTop: 4,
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
  tituloLivro: { fontSize: 12, fontWeight: '700', color: '#3A2320' },
  autorLivro: { fontSize: 11, color: '#8C7A76', marginTop: 2 },
  paginacaoCatalogo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  btnSetaCatalogo: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#C85A28',
    justifyContent: 'center',
    alignItems: 'center',
  },
  txtSetaCatalogo: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  textoPaginaCatalogo: { fontSize: 13, fontWeight: '700', color: '#4A2C2A' },
  btnSetaDesabilitado: { opacity: 0.35 },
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
  botaoEstante: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  botaoEstanteAtivo: { backgroundColor: '#FDF2EC' },
  textoBotaoEstante: { color: '#C85A28', fontSize: 12, fontWeight: '700' },
  textoBotaoEstanteAtivo: { color: '#9C421A' },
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
});