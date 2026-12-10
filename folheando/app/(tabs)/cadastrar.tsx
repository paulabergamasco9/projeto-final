import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

const LOGO_FOLHEANDO = require('../../assets/images/logo-folheando.png');

const CATEGORIAS = [
  'Romance',
  'Suspense',
  'Ficção',
  'Fantasia',
  'Clássicos',
  'História & Filosofia',
];

function mostrarMensagem(titulo: string, mensagem: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${titulo}\n\n${mensagem}`);
  } else {
    Alert.alert(titulo, mensagem);
  }
}

async function lerArquivoTextoComAcentos(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('iso-8859-1').decode(buffer);
  }
}

export default function CadastrarLivroScreen() {
  const router = useRouter();

  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [categoria, setCategoria] = useState('Romance');
  const [totalPaginas, setTotalPaginas] = useState('');
  const [capaUrl, setCapaUrl] = useState('');
  const [sinopse, setSinopse] = useState('');
  const [adicionarNaEstante, setAdicionarNaEstante] = useState(true);

  const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(null);
  const [tipoArquivo, setTipoArquivo] = useState<'TXT' | 'PDF' | null>(null);
  const [textoExtraido, setTextoExtraido] = useState<string>('');
  const [salvando, setSalvando] = useState(false);

  function selecionarArquivoLivro() {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      mostrarMensagem(
        'Aviso',
        'A seleção de arquivos está disponível diretamente pelo navegador.'
      );
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.pdf,text/plain,application/pdf';

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      const nomeLower = file.name.toLowerCase();
      const ehPdf = nomeLower.endsWith('.pdf') || file.type === 'application/pdf';
      const ehTxt = nomeLower.endsWith('.txt') || file.type.startsWith('text/');

      if (!ehPdf && !ehTxt) {
        mostrarMensagem(
          'Formato não suportado',
          'Selecione um arquivo no formato .TXT ou .PDF.'
        );
        return;
      }

      setArquivoSelecionado(file);

      if (!titulo.trim()) {
        const nomeSemExtensao = file.name
          .replace(/\.(txt|pdf)$/i, '')
          .replace(/[_-]+/g, ' ');
        setTitulo(nomeSemExtensao.trim());
      }

      if (ehTxt) {
        setTipoArquivo('TXT');
        const conteudo = await lerArquivoTextoComAcentos(file);
        const limpo = conteudo.replace(/\r\n/g, '\n').trim();
        setTextoExtraido(limpo);

        const paginasEstimadas = Math.max(1, Math.ceil(limpo.length / 1300));
        if (!totalPaginas.trim()) {
          setTotalPaginas(String(paginasEstimadas));
        }
      } else {
        setTipoArquivo('PDF');
        setTextoExtraido('');
      }
    };

    input.click();
  }

  function removerArquivo() {
    setArquivoSelecionado(null);
    setTipoArquivo(null);
    setTextoExtraido('');
  }

  async function handleCadastrarLivro() {
    if (!titulo.trim() || !autor.trim()) {
      mostrarMensagem('Campos obrigatórios', 'Preencha o título e o autor do livro.');
      return;
    }

    setSalvando(true);
    try {
      const {
        data: { user },
        error: erroAuth,
      } = await supabase.auth.getUser();

      if (erroAuth || !user) {
        mostrarMensagem(
          'Login necessário',
          'Faça login na aba Perfil antes de cadastrar um livro.'
        );
        return;
      }

      let urlPdfPublica: string | null = null;

      if (arquivoSelecionado && tipoArquivo === 'PDF') {
        const nomeSeguro = arquivoSelecionado.name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9._-]/g, '_');

        const caminhoStorage = `${user.id}/${Date.now()}_${nomeSeguro}`;

        const { error: erroUpload } = await supabase.storage
          .from('livros')
          .upload(caminhoStorage, arquivoSelecionado, {
            contentType: 'application/pdf',
            upsert: true,
          });

        if (erroUpload) {
          mostrarMensagem('Erro ao enviar PDF', erroUpload.message);
          return;
        }

        const { data: pubData } = supabase.storage
          .from('livros')
          .getPublicUrl(caminhoStorage);

        urlPdfPublica = pubData?.publicUrl || null;
      }

      const paginasNum = parseInt(totalPaginas, 10) || 200;

      const { data: livroCriado, error: erroInsert } = await supabase
        .from('livros')
        .insert({
          titulo: titulo.trim(),
          autor: autor.trim(),
          categoria,
          total_paginas: paginasNum,
          capa_url: capaUrl.trim() || null,
          sinopse:
            sinopse.trim() ||
            `Obra "${titulo.trim()}" de ${autor.trim()}, cadastrada no Folheando.`,
          conteudo_texto: tipoArquivo === 'TXT' ? textoExtraido : null,
          arquivo_url: urlPdfPublica,
          user_id: user.id,
        })
        .select('id')
        .single();

      if (erroInsert || !livroCriado) {
        mostrarMensagem(
          'Erro ao cadastrar',
          erroInsert?.message || 'Não foi possível salvar o livro no banco.'
        );
        return;
      }

      if (adicionarNaEstante) {
        await supabase.from('estante').insert({
          user_id: user.id,
          livro_id: livroCriado.id,
          pagina_atual: 1,
          status: 'Lendo',
          atualizado_em: new Date().toISOString(),
        });
      }

      setTitulo('');
      setAutor('');
      setTotalPaginas('');
      setCapaUrl('');
      setSinopse('');
      removerArquivo();

      mostrarMensagem('Sucesso!', 'Livro cadastrado com sucesso!');
      router.push('/(tabs)' as any);
    } catch (e: any) {
      mostrarMensagem('Erro inesperado', e?.message || String(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitulo}>CADASTRAR LIVRO</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoWrapper}>
          <Image
            source={LOGO_FOLHEANDO}
            style={styles.logoImagem}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.tituloPagina}>Novo Livro</Text>
        <Text style={styles.subtituloPagina}>
          Cadastre uma obra e anexe o arquivo para ler no aplicativo
        </Text>

        <Text style={styles.label}>Arquivo do Livro (.TXT ou .PDF)</Text>
        {arquivoSelecionado ? (
          <View style={styles.cardArquivoSelecionado}>
            <View style={styles.badgeTipo}>
              <Text style={styles.txtBadgeTipo}>{tipoArquivo}</Text>
            </View>

            <View style={styles.infoArquivo}>
              <Text style={styles.nomeArquivo} numberOfLines={1}>
                {arquivoSelecionado.name}
              </Text>
              <Text style={styles.detalheArquivo}>
                {tipoArquivo === 'TXT'
                  ? `${Math.max(1, Math.ceil(textoExtraido.length / 1300))} páginas detectadas`
                  : `${(arquivoSelecionado.size / (1024 * 1024)).toFixed(2)} MB`}
              </Text>
            </View>

            <TouchableOpacity style={styles.btnRemoverArquivo} onPress={removerArquivo}>
              <Text style={styles.txtRemoverArquivo}>✕</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.areaUpload}
            activeOpacity={0.8}
            onPress={selecionarArquivoLivro}
          >
            <Text style={styles.iconeUpload}>📄</Text>
            <Text style={styles.tituloUpload}>Anexar arquivo do livro</Text>
            <Text style={styles.subtituloUpload}>
              Toque para escolher um arquivo .TXT (leitor paginado) ou .PDF
            </Text>
          </TouchableOpacity>
        )}

        <Text style={styles.label}>Título *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Dom Casmurro"
          placeholderTextColor="#9A8480"
          value={titulo}
          onChangeText={setTitulo}
        />

        <Text style={styles.label}>Autor *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Machado de Assis"
          placeholderTextColor="#9A8480"
          value={autor}
          onChangeText={setAutor}
        />

        <Text style={styles.label}>Categoria</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
        >
          {CATEGORIAS.map((cat) => {
            const ativo = categoria === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, ativo && styles.chipAtivo]}
                onPress={() => setCategoria(cat)}
              >
                <Text style={[styles.textoChip, ativo && styles.textoChipAtivo]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.label}>Total de Páginas</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: 256"
          placeholderTextColor="#9A8480"
          keyboardType="numeric"
          value={totalPaginas}
          onChangeText={setTotalPaginas}
        />

        <Text style={styles.label}>Link da Capa (opcional)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://..."
          placeholderTextColor="#9A8480"
          autoCapitalize="none"
          value={capaUrl}
          onChangeText={setCapaUrl}
        />

        <Text style={styles.label}>Sinopse (opcional)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Resumo sobre a história do livro..."
          placeholderTextColor="#9A8480"
          multiline
          value={sinopse}
          onChangeText={setSinopse}
        />

        <TouchableOpacity
          style={styles.checkboxRow}
          activeOpacity={0.8}
          onPress={() => setAdicionarNaEstante((v) => !v)}
        >
          <View style={[styles.checkbox, adicionarNaEstante && styles.checkboxAtivo]}>
            {adicionarNaEstante && <Text style={styles.checkMarca}>✓</Text>}
          </View>
          <Text style={styles.checkboxLabel}>
            Adicionar também na minha Estante (Lendo)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btnCadastrar, salvando && styles.btnDesabilitado]}
          activeOpacity={0.85}
          disabled={salvando}
          onPress={handleCadastrarLivro}
        >
          {salvando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.txtBtnCadastrar}>Salvar Livro</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  topBar: {
    backgroundColor: '#C85A28',
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  topBarTitulo: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  logoWrapper: {
    width: '100%',
    height: 112,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoImagem: {
    width: 310,
    height: 310,
  },
  scroll: { padding: 20, paddingBottom: 100 },
  tituloPagina: {
    fontSize: 22,
    fontWeight: '900',
    color: '#C85A28',
    textAlign: 'center',
  },
  subtituloPagina: {
    fontSize: 13,
    color: '#6E5B57',
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3A2320',
    marginBottom: 6,
    marginTop: 10,
  },
  areaUpload: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#C85A28',
    backgroundColor: '#FDF2EC',
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 6,
  },
  iconeUpload: { fontSize: 26, marginBottom: 4 },
  tituloUpload: {
    fontSize: 14,
    fontWeight: '700',
    color: '#C85A28',
  },
  subtituloUpload: {
    fontSize: 12,
    color: '#6E5B57',
    textAlign: 'center',
    marginTop: 3,
  },
  cardArquivoSelecionado: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
  },
  badgeTipo: {
    backgroundColor: '#C85A28',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 10,
  },
  txtBadgeTipo: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  infoArquivo: { flex: 1 },
  nomeArquivo: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2D1B18',
  },
  detalheArquivo: {
    fontSize: 11,
    color: '#6E5B57',
    marginTop: 2,
  },
  btnRemoverArquivo: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  txtRemoverArquivo: {
    fontSize: 15,
    color: '#9A8480',
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#2D1B18',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  chipsScroll: { marginBottom: 4 },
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
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 18,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#C85A28',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkboxAtivo: {
    backgroundColor: '#C85A28',
  },
  checkMarca: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 13,
    color: '#3A2320',
    fontWeight: '600',
  },
  btnCadastrar: {
    backgroundColor: '#C85A28',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnDesabilitado: { opacity: 0.6 },
  txtBtnCadastrar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});