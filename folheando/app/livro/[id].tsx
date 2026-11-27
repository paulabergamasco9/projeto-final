import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../../lib/supabase';

export default function DetalhesLivroScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [livro, setLivro] = useState<any>(null);
  const [notas, setNotas] = useState<any[]>([]);
  const [naEstante, setNaEstante] = useState<any>(null);

  // Estados do Modal de Nota
  const [modalVisivel, setModalVisivel] = useState(false);
  const [textoNota, setTextoNota] = useState('');
  const [paginaNota, setPaginaNota] = useState('');

  useEffect(() => {
    carregarDados();
  }, [id]);

  async function carregarDados() {
    const { data: { user } } = await supabase.auth.getUser();

    // 1. Busca os dados do livro
    const { data: dadosLivro } = await supabase
      .from('livros')
      .select('*')
      .eq('id', id)
      .single();
    if (dadosLivro) setLivro(dadosLivro);

    if (user) {
      // 2. Verifica se já está na estante do usuário
      const { data: itemEstante } = await supabase
        .from('estante')
        .select('*')
        .eq('livro_id', id)
        .eq('user_id', user.id)
        .maybeSingle();
      setNaEstante(itemEstante);

      // 3. Busca as notas pessoais deste livro
      const { data: listaNotas } = await supabase
        .from('notas')
        .select('*')
        .eq('livro_id', id)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (listaNotas) setNotas(listaNotas);
    }
  }

  async function abrirPDF() {
    if (!livro?.arquivo_url) {
      Alert.alert('Aviso', 'Este livro não possui arquivo PDF anexado.');
      return;
    }
    await WebBrowser.openBrowserAsync(livro.arquivo_url);
  }

  async function adicionarNaEstante() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Alert.alert('Erro', 'Faça login primeiro.');

    const { error } = await supabase.from('estante').insert({
      user_id: user.id,
      livro_id: id,
      status: 'Quero Ler',
      pagina_atual: 0,
    });

    if (error) Alert.alert('Aviso', 'Este livro já está na sua estante.');
    else {
      Alert.alert('Sucesso', 'Livro adicionado à sua estante!');
      carregarDados();
    }
  }

  async function salvarNota() {
    if (!textoNota.trim()) return Alert.alert('Atenção', 'Escreva sua anotação.');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('notas').insert({
      livro_id: id,
      user_id: user.id,
      conteudo: textoNota,
      pagina: paginaNota ? parseInt(paginaNota, 10) : null,
    });

    if (!error) {
      setTextoNota('');
      setPaginaNota('');
      setModalVisivel(false);
      carregarDados();
    }
  }

  if (!livro) return null;

  const progresso = naEstante
    ? Math.min(100, Math.round((naEstante.pagina_atual / livro.total_paginas) * 100))
    : 0;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.topoLaranja}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.voltar}>← Voltar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.conteudo}>
        <Image
          source={{ uri: livro.capa_url || 'https://via.placeholder.com/150x220' }}
          style={styles.capa}
        />

        <Text style={styles.titulo}>{livro.titulo}</Text>
        <Text style={styles.autor}>{livro.autor}</Text>

        <View style={styles.badge}>
          <Text style={styles.badgeTexto}>{livro.categoria}</Text>
        </View>

        <View style={styles.botoesLinha}>
          <TouchableOpacity style={styles.botaoPrincipal} onPress={abrirPDF}>
            <Text style={styles.textoBotaoPrincipal}>Ler / Baixar PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.botaoSecundario} onPress={adicionarNaEstante}>
            <Text style={styles.textoBotaoSecundario}>
              {naEstante ? '✓ Na Estante' : '+ Minha Estante'}
            </Text>
          </TouchableOpacity>
        </View>

        {naEstante && (
          <View style={styles.blocoProgresso}>
            <Text style={styles.label}>
              Página atual: {naEstante.pagina_atual} de {livro.total_paginas} ({progresso}%)
            </Text>
            <View style={styles.barraFundo}>
              <View style={[styles.barraPreenchida, { width: `${progresso}%` }]} />
            </View>
          </View>
        )}

        <Text style={styles.secaoTitulo}>Sinopse</Text>
        <Text style={styles.sinopse}>{livro.sinopse || 'Sem sinopse cadastrada.'}</Text>

        <View style={styles.notasHeader}>
          <Text style={styles.secaoTitulo}>Minhas Notas</Text>
          <TouchableOpacity style={styles.botaoNota} onPress={() => setModalVisivel(true)}>
            <Text style={styles.textoBotaoNota}>+ Adicionar Nota</Text>
          </TouchableOpacity>
        </View>

        {notas.map((n) => (
          <View key={n.id} style={styles.cardNota}>
            {n.pagina && <Text style={styles.notaPagina}>Página {n.pagina}</Text>}
            <Text style={styles.notaTexto}>{n.conteudo}</Text>
          </View>
        ))}
      </View>

      {/* Modal correspondente à tela "Notas" do Figma */}
      <Modal visible={modalVisivel} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.topoLaranja}>
            <TouchableOpacity onPress={() => setModalVisivel(false)}>
              <Text style={styles.voltar}>← Cancelar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalConteudo}>
            <Text style={styles.logoModal}>Folheando</Text>
            <Text style={styles.subModal}>Nova anotação de leitura</Text>

            <TextInput
              style={styles.areaNota}
              placeholder="Escreva aqui seu resumo ou trecho favorito..."
              multiline
              value={textoNota}
              onChangeText={setTextoNota}
            />

            <Text style={styles.label}>Número de Páginas (opcional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 42"
              keyboardType="numeric"
              value={paginaNota}
              onChangeText={setPaginaNota}
            />

            <TouchableOpacity style={styles.botaoSalvar} onPress={salvarNota}>
              <Text style={styles.textoBotaoPrincipal}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  topoLaranja: { backgroundColor: '#C85A28', height: 110, paddingTop: 48, paddingHorizontal: 20 },
  voltar: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  conteudo: { alignItems: 'center', paddingHorizontal: 24, marginTop: -55, paddingBottom: 40 },
  capa: { width: 130, height: 190, borderRadius: 8, backgroundColor: '#DDD', marginBottom: 12 },
  titulo: { fontSize: 20, fontWeight: 'bold', color: '#222', textAlign: 'center' },
  autor: { fontSize: 14, color: '#666', marginBottom: 8 },
  badge: {
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 3,
    marginBottom: 16,
  },
  badgeTexto: { color: '#C85A28', fontSize: 12 },
  botoesLinha: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  botaoPrincipal: { backgroundColor: '#C85A28', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
  textoBotaoPrincipal: { color: '#FFF', fontWeight: 'bold' },
  botaoSecundario: { borderWidth: 1, borderColor: '#C85A28', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
  textoBotaoSecundario: { color: '#C85A28', fontWeight: 'bold' },
  blocoProgresso: { width: '100%', marginBottom: 20 },
  label: { fontSize: 13, color: '#4A2C2A', marginBottom: 6 },
  barraFundo: { height: 8, backgroundColor: '#E8D5CC', borderRadius: 4 },
  barraPreenchida: { height: 8, backgroundColor: '#C85A28', borderRadius: 4 },
  secaoTitulo: { alignSelf: 'flex-start', fontSize: 16, fontWeight: 'bold', color: '#4A2C2A', marginBottom: 6 },
  sinopse: { alignSelf: 'flex-start', fontSize: 14, color: '#555', lineHeight: 20, marginBottom: 24 },
  notasHeader: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', alignItems: 'center', marginBottom: 12 },
  botaoNota: { borderWidth: 1, borderColor: '#C85A28', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
  textoBotaoNota: { color: '#C85A28', fontSize: 12, fontWeight: 'bold' },
  cardNota: { width: '100%', backgroundColor: '#FFF', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#E8D5CC', marginBottom: 10 },
  notaPagina: { fontSize: 11, fontWeight: 'bold', color: '#C85A28', marginBottom: 4 },
  notaTexto: { fontSize: 14, color: '#333' },
  modalContainer: { flex: 1, backgroundColor: '#FAF9F6' },
  modalConteudo: { padding: 24 },
  logoModal: { fontSize: 28, fontWeight: 'bold', color: '#4A2C2A', textAlign: 'center' },
  subModal: { fontSize: 13, color: '#7A5C58', textAlign: 'center', marginBottom: 20 },
  areaNota: { borderWidth: 1, borderColor: '#C85A28', borderRadius: 10, height: 160, padding: 12, backgroundColor: '#FFF', textAlignVertical: 'top', marginBottom: 16 },
  input: { borderWidth: 1, borderColor: '#C85A28', borderRadius: 8, padding: 12, backgroundColor: '#FFF', marginBottom: 20 },
  botaoSalvar: { backgroundColor: '#C85A28', padding: 14, borderRadius: 8, alignItems: 'center' },
});