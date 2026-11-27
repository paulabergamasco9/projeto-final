import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function CadastrarLivroScreen() {
  const router = useRouter();
  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [categoria, setCategoria] = useState('Literatura');
  const [totalPaginas, setTotalPaginas] = useState('');
  const [sinopse, setSinopse] = useState('');

  const [capaUri, setCapaUri] = useState<string | null>(null);
  const [pdfAsset, setPdfAsset] = useState<any>(null);
  const [enviando, setEnviando] = useState(false);

  async function escolherCapa() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled) setCapaUri(res.assets[0].uri);
  }

  async function escolherPDF() {
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
    if (!res.canceled) setPdfAsset(res.assets[0]);
  }

  async function uploadArquivo(uri: string, bucket: string, extensao: string) {
    const response = await fetch(uri);
    const blob = await response.blob();
    const nomeArquivo = `${Date.now()}.${extensao}`;

    const { error } = await supabase.storage.from(bucket).upload(nomeArquivo, blob);
    if (error) throw error;

    const { data } = supabase.storage.from(bucket).getPublicUrl(nomeArquivo);
    return data.publicUrl;
  }

  async function cadastrarLivro() {
    if (!titulo || !autor || !totalPaginas) {
      return Alert.alert('Atenção', 'Preencha Título, Autor e Total de Páginas.');
    }

    setEnviando(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Faça login para cadastrar.');

      let capa_url = null;
      let arquivo_url = null;

      if (capaUri) capa_url = await uploadArquivo(capaUri, 'capas', 'jpg');
      if (pdfAsset) arquivo_url = await uploadArquivo(pdfAsset.uri, 'livros_pdf', 'pdf');

      const { error } = await supabase.from('livros').insert({
        titulo,
        autor,
        categoria,
        sinopse,
        total_paginas: parseInt(totalPaginas, 10),
        capa_url,
        arquivo_url,
        publico: true,
        user_id: user.id,
      });

      if (error) throw error;

      Alert.alert('Sucesso', 'Livro cadastrado no acervo!');
      setTitulo('');
      setAutor('');
      setTotalPaginas('');
      setSinopse('');
      setCapaUri(null);
      setPdfAsset(null);
      router.push('/(tabs)');
    } catch (err: any) {
      Alert.alert('Erro', err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.topoLaranja} />

      <View style={styles.conteudo}>
        <TouchableOpacity style={styles.boxUpload} onPress={escolherPDF}>
          <Text style={styles.textoUpload}>
            {pdfAsset ? `📄 ${pdfAsset.name}` : 'Anexar PDF'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnCapa} onPress={escolherCapa}>
          <Text style={styles.textoBtnCapa}>
            {capaUri ? '✓ Capa Selecionada' : 'Selecionar Capa'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>Título</Text>
        <TextInput style={styles.input} placeholder="Título" value={titulo} onChangeText={setTitulo} />

        <Text style={styles.label}>Autor</Text>
        <TextInput style={styles.input} placeholder="Autor" value={autor} onChangeText={setAutor} />

        <Text style={styles.label}>Categoria (Literatura, Tecnologia, Apostilas)</Text>
        <TextInput style={styles.input} placeholder="Categoria" value={categoria} onChangeText={setCategoria} />

        <Text style={styles.label}>Total de Páginas</Text>
        <TextInput
          style={styles.input}
          placeholder="Total de páginas"
          keyboardType="numeric"
          value={totalPaginas}
          onChangeText={setTotalPaginas}
        />

        <Text style={styles.label}>Sinopse</Text>
        <TextInput
          style={[styles.input, { height: 80 }]}
          placeholder="Breve descrição do livro"
          multiline
          value={sinopse}
          onChangeText={setSinopse}
        />

        <TouchableOpacity style={styles.botaoCadastrar} onPress={cadastrarLivro} disabled={enviando}>
          <Text style={styles.textoCadastrar}>
            {enviando ? 'Enviando...' : 'Cadastrar Livro'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  topoLaranja: { height: 48, backgroundColor: '#C85A28' },
  conteudo: { padding: 24 },
  boxUpload: {
    alignSelf: 'center',
    width: 140,
    height: 150,
    backgroundColor: '#E5E5E5',
    borderWidth: 1,
    borderColor: '#999',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
  textoUpload: { color: '#555', textAlign: 'center', fontSize: 13 },
  btnCapa: {
    alignSelf: 'center',
    backgroundColor: '#C85A28',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 20,
  },
  textoBtnCapa: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  label: { fontSize: 13, color: '#4A2C2A', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFF',
    marginBottom: 14,
  },
  botaoCadastrar: {
    backgroundColor: '#C85A28',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  textoCadastrar: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
});