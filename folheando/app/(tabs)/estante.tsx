import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../lib/supabase';

const ABAS = ['Lendo', 'Quero Ler', 'Concluido'];

export default function EstanteScreen() {
  const [itens, setItens] = useState<any[]>([]);
  const [statusAtivo, setStatusAtivo] = useState('Lendo');
  const [busca, setBusca] = useState('');

  // Modal de atualizar página
  const [itemEditando, setItemEditando] = useState<any>(null);
  const [novaPagina, setNovaPagina] = useState('');

  useFocusEffect(
    useCallback(() => {
      carregarEstante();
    }, [])
  );

  async function carregarEstante() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('estante')
      .select('*, livros(*)')
      .eq('user_id', user.id);

    if (data) setItens(data);
  }

  async function salvarProgresso() {
    if (!itemEditando) return;
    const pag = parseInt(novaPagina, 10) || 0;
    const total = itemEditando.livros.total_paginas;

    // Define o status automaticamente conforme a página
    let novoStatus = 'Lendo';
    if (pag === 0) novoStatus = 'Quero Ler';
    if (pag >= total) novoStatus = 'Concluido';

    const { error } = await supabase
      .from('estante')
      .update({
        pagina_atual: Math.min(pag, total),
        status: novoStatus,
        atualizado_em: new Date().toISOString(),
      })
      .eq('id', itemEditando.id);

    if (!error) {
      setItemEditando(null);
      carregarEstante();
    } else {
      Alert.alert('Erro', error.message);
    }
  }

  const filtrados = itens.filter(
    (i) =>
      i.status === statusAtivo &&
      (i.livros.titulo.toLowerCase().includes(busca.toLowerCase()) ||
        i.livros.autor.toLowerCase().includes(busca.toLowerCase()))
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TextInput
          style={styles.busca}
          placeholder="Buscar livro ou autor..."
          value={busca}
          onChangeText={setBusca}
        />

        <View style={styles.abas}>
          {ABAS.map((aba) => (
            <TouchableOpacity
              key={aba}
              style={[styles.aba, statusAtivo === aba && styles.abaAtiva]}
              onPress={() => setStatusAtivo(aba)}
            >
              <Text style={[styles.abaTexto, statusAtivo === aba && styles.abaTextoAtivo]}>
                {aba === 'Concluido' ? 'Concluídos' : aba}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={filtrados}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20 }}
        renderItem={({ item }) => {
          const pct = Math.min(
            100,
            Math.round((item.pagina_atual / item.livros.total_paginas) * 100)
          );

          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => {
                setItemEditando(item);
                setNovaPagina(String(item.pagina_atual));
              }}
            >
              <Image
                source={{ uri: item.livros.capa_url || 'https://via.placeholder.com/80x110' }}
                style={styles.capa}
              />
              <View style={styles.info}>
                <Text style={styles.titulo}>{item.livros.titulo}</Text>
                <Text style={styles.autor}>{item.livros.autor}</Text>
                <Text style={styles.paginas}>
                  Pág. {item.pagina_atual} / {item.livros.total_paginas} ({pct}%)
                </Text>
                <View style={styles.barraFundo}>
                  <View style={[styles.barraPreenchida, { width: `${pct}%` }]} />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <Modal visible={!!itemEditando} transparent animationType="fade">
        <View style={styles.modalFundo}>
          <View style={styles.modalCaixa}>
            <Text style={styles.modalTitulo}>Atualizar Leitura</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Página atual"
              value={novaPagina}
              onChangeText={setNovaPagina}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={styles.btnSalvar} onPress={salvarProgresso}>
                <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Salvar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnCancelar} onPress={() => setItemEditando(null)}>
                <Text style={{ color: '#C85A28' }}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  header: { padding: 20, paddingTop: 48, backgroundColor: '#FFF' },
  busca: { borderWidth: 1, borderColor: '#C85A28', borderRadius: 8, padding: 10, marginBottom: 12 },
  abas: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  aba: { borderWidth: 1, borderColor: '#C85A28', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 },
  abaAtiva: { backgroundColor: '#C85A28' },
  abaTexto: { color: '#C85A28', fontSize: 12 },
  abaTextoAtivo: { color: '#FFF', fontWeight: 'bold' },
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  capa: { width: 55, height: 80, borderRadius: 6, marginRight: 12, backgroundColor: '#EEE' },
  info: { flex: 1, justifyContent: 'center' },
  titulo: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  autor: { fontSize: 12, color: '#666', marginBottom: 6 },
  paginas: { fontSize: 11, color: '#C85A28', marginBottom: 4 },
  barraFundo: { height: 6, backgroundColor: '#E8D5CC', borderRadius: 3 },
  barraPreenchida: { height: 6, backgroundColor: '#C85A28', borderRadius: 3 },
  modalFundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  modalCaixa: { width: '80%', backgroundColor: '#FFF', padding: 20, borderRadius: 12 },
  modalTitulo: { fontSize: 16, fontWeight: 'bold', marginBottom: 12, color: '#4A2C2A' },
  input: { borderWidth: 1, borderColor: '#C85A28', borderRadius: 8, padding: 10, marginBottom: 16 },
  btnSalvar: { flex: 1, backgroundColor: '#C85A28', padding: 10, borderRadius: 8, alignItems: 'center' },
  btnCancelar: { flex: 1, borderWidth: 1, borderColor: '#C85A28', padding: 10, borderRadius: 8, alignItems: 'center' },
});