import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function PerfilScreen() {
  const router = useRouter();
  const [nome, setNome] = useState('Leitor');
  const [totalLivros, setTotalLivros] = useState(0);
  const [paginasLidas, setPaginasLidas] = useState(0);

  useFocusEffect(
    useCallback(() => {
      carregarPerfil();
    }, [])
  );

  async function carregarPerfil() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: perfil } = await supabase
      .from('profiles')
      .select('nome')
      .eq('id', user.id)
      .single();
    if (perfil) setNome(perfil.nome);

    const { data: estante } = await supabase
      .from('estante')
      .select('pagina_atual')
      .eq('user_id', user.id);

    if (estante) {
      setTotalLivros(estante.length);
      const soma = estante.reduce((acc, item) => acc + (item.pagina_atual || 0), 0);
      setPaginasLidas(soma);
    }
  }

  async function sair() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  return (
    <View style={styles.container}>
      <View style={styles.topoLaranja} />

      <View style={styles.conteudo}>
        <View style={styles.avatar}>
          <Text style={{ fontSize: 40 }}>👤</Text>
        </View>

        <Text style={styles.nome}>{nome}</Text>
        <Text style={styles.sub}>Resumo de Leitura</Text>

        <View style={styles.metricas}>
          <View style={styles.metricaBox}>
            <Text style={styles.numero}>{totalLivros}</Text>
            <Text style={styles.rotulo}>Total de livros</Text>
          </View>

          <View style={styles.metricaBox}>
            <Text style={styles.numero}>{paginasLidas}</Text>
            <Text style={styles.rotulo}>Páginas Lidas</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.botaoSair} onPress={sair}>
          <Text style={styles.textoSair}>Sair</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  topoLaranja: { height: 150, backgroundColor: '#C85A28' },
  conteudo: { alignItems: 'center', marginTop: -50, paddingHorizontal: 32 },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3C6B4',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
    marginBottom: 12,
  },
  nome: { fontSize: 22, fontWeight: 'bold', color: '#222' },
  sub: { fontSize: 14, color: '#666', marginBottom: 32 },
  metricas: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginBottom: 48 },
  metricaBox: { alignItems: 'center' },
  numero: { fontSize: 22, fontWeight: 'bold', color: '#222' },
  rotulo: { fontSize: 13, color: '#4A2C2A', marginTop: 4 },
  botaoSair: {
    width: '100%',
    backgroundColor: '#C85A28',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  textoSair: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
});