import React, { useEffect, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

const CATEGORIAS = ['Todos', 'Literatura', 'Tecnologia', 'Apostilas', 'HQs', 'Romance', 'Ficção', 'Biografia', 'Didáticos']

export default function ExplorarScreen() {
  const router = useRouter();
  const [livros, setLivros] = useState<any[]>([]);
  const [busca, setBusca] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');

  useEffect(() => {
    buscarLivros();
  }, [categoriaAtiva]);

  async function buscarLivros() {
    let query = supabase.from('livros').select('*').eq('publico', true);

    if (categoriaAtiva !== 'Todos') {
      query = query.eq('categoria', categoriaAtiva);
    }

    const { data, error } = await query.order('created_at', { ascending: false });
    if (!error && data) setLivros(data);
  }

  const livrosFiltrados = livros.filter(
    (item) =>
      item.titulo.toLowerCase().includes(busca.toLowerCase()) ||
      item.autor.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.titulo}>FOLHEANDO</Text>
        <Text style={styles.subtitulo}>Sua estante pessoal e acervo</Text>

        <TextInput
          style={styles.busca}
          placeholder="Buscar livro ou autor..."
          value={busca}
          onChangeText={setBusca}
        />

        <View style={styles.chips}>
          {CATEGORIAS.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, categoriaAtiva === cat && styles.chipAtivo]}
              onPress={() => setCategoriaAtiva(cat)}
            >
              <Text style={[styles.chipTexto, categoriaAtiva === cat && styles.chipTextoAtivo]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={livrosFiltrados}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.lista}
        columnWrapperStyle={{ justifyContent: 'space-between' }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/livro/${item.id}`)}
          >
            <Image
              source={{ uri: item.capa_url || 'https://via.placeholder.com/150x220' }}
              style={styles.capa}
            />
            <Text style={styles.livroTitulo} numberOfLines={2}>{item.titulo}</Text>
            <Text style={styles.livroAutor} numberOfLines={1}>{item.autor}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  header: { padding: 20, paddingTop: 48, backgroundColor: '#FFF' },
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#C85A28' },
  subtitulo: { fontSize: 13, color: '#666', marginBottom: 12 },
  busca: {
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  chipAtivo: { backgroundColor: '#C85A28' },
  chipTexto: { fontSize: 12, color: '#C85A28' },
  chipTextoAtivo: { color: '#FFF', fontWeight: 'bold' },
  lista: { padding: 20 },
  card: { width: '47%', marginBottom: 20 },
  capa: { width: '100%', height: 190, borderRadius: 8, backgroundColor: '#E5E5E5', marginBottom: 6 },
  livroTitulo: { fontSize: 13, fontWeight: 'bold', color: '#222' },
  livroAutor: { fontSize: 11, color: '#666' },
});