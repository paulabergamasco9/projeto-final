import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

export default function LoginScreen() {
  const router = useRouter();
  const [modoCadastro, setModoCadastro] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function handleAuth() {
    if (!email || !senha || (modoCadastro && !nome)) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    setCarregando(true);
    try {
      if (modoCadastro) {
        const { error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { data: { nome } }, // Dispara o trigger que cria o perfil
        });
        if (error) throw error;
        Alert.alert('Sucesso', 'Conta criada! Já pode entrar.');
        setModoCadastro(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password: senha,
        });
        if (error) throw error;
        router.replace('/(tabs)');
      }
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.barraTopo} />

      <View style={styles.conteudo}>
        <Text style={styles.logo}>Folheando</Text>
        <Text style={styles.subtitulo}>Acervo de Livros Digital</Text>

        {modoCadastro && (
          <View style={styles.campo}>
            <Text style={styles.label}>Nome</Text>
            <TextInput
              style={styles.input}
              placeholder="Nome"
              value={nome}
              onChangeText={setNome}
            />
          </View>
        )}

        <View style={styles.campo}>
          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            placeholder="E-mail"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.campo}>
          <Text style={styles.label}>Senha</Text>
          <TextInput
            style={styles.input}
            placeholder="Senha"
            secureTextEntry
            value={senha}
            onChangeText={setSenha}
          />
        </View>

        <TouchableOpacity style={styles.botao} onPress={handleAuth} disabled={carregando}>
          <Text style={styles.textoBotao}>
            {carregando ? 'Aguarde...' : modoCadastro ? 'Cadastrar' : 'Entrar'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setModoCadastro(!modoCadastro)}>
          <Text style={styles.link}>
            {modoCadastro ? 'Já tem conta? Entrar' : 'Criar conta'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.barraBase} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6', justifyContent: 'space-between' },
  barraTopo: { height: 28, backgroundColor: '#C85A28' },
  barraBase: { height: 28, backgroundColor: '#C85A28' },
  conteudo: { paddingHorizontal: 32 },
  logo: { fontSize: 32, fontWeight: 'bold', color: '#4A2C2A', textAlign: 'center' },
  subtitulo: { fontSize: 13, color: '#7A5C58', textAlign: 'center', marginBottom: 36 },
  campo: { marginBottom: 16 },
  label: { fontSize: 13, color: '#4A2C2A', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFF',
  },
  botao: {
    backgroundColor: '#C85A28',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  textoBotao: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  link: { color: '#C85A28', textAlign: 'center', marginTop: 16, fontSize: 14 },
});