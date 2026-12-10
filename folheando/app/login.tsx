import React, { useState } from 'react';
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

const LOGO_FOLHEANDO = require('../assets/images/logo-folheando.png');

export default function LoginScreen() {
  const router = useRouter();
  const [modoCadastro, setModoCadastro] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState<{ texto: string; tipo: 'erro' | 'sucesso' } | null>(null);

  async function handleAuth() {
    setMensagem(null);

    if (!email.trim() || !senha.trim() || (modoCadastro && !nome.trim())) {
      setMensagem({ texto: 'Preencha todos os campos.', tipo: 'erro' });
      return;
    }

    if (senha.length < 6) {
      setMensagem({ texto: 'A senha precisa ter pelo menos 6 caracteres.', tipo: 'erro' });
      return;
    }

    setCarregando(true);
    try {
      if (modoCadastro) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: { data: { nome: nome.trim() } },
        });
        if (error) throw error;

        setMensagem({ texto: 'Conta criada! Agora clique em Entrar.', tipo: 'sucesso' });
        setModoCadastro(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
        });
        if (error) throw error;

        router.replace('/(tabs)');
      }
    } catch (error: any) {
      console.error('Erro auth:', error);
      setMensagem({ texto: error.message || 'Erro ao conectar com o Supabase.', tipo: 'erro' });
    } finally {
      setCarregando(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.barraTopo} />
<View style={styles.conteudo}>
        <Image
          source={LOGO_FOLHEANDO}
          style={styles.logoImagem}
          resizeMode="contain"
        />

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
            placeholder="Senha (mínimo 6 caracteres)"
            secureTextEntry
            value={senha}
            onChangeText={setSenha}
          />
        </View>

        {mensagem && (
          <Text style={mensagem.tipo === 'erro' ? styles.textoErro : styles.textoSucesso}>
            {mensagem.texto}
          </Text>
        )}

        <TouchableOpacity style={styles.botao} onPress={handleAuth} disabled={carregando}>
          <Text style={styles.textoBotao}>
            {carregando ? 'Aguarde...' : modoCadastro ? 'Cadastrar' : 'Entrar'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setMensagem(null);
            setModoCadastro(!modoCadastro);
          }}
        >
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
logoImagem: {
    width: 220,
    height: 220,
    alignSelf: 'center',
    marginTop: -20,
    marginBottom: -10,
  },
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
  textoErro: { color: '#C62828', fontSize: 13, textAlign: 'center', marginBottom: 10 },
  textoSucesso: { color: '#2E7D32', fontSize: 13, textAlign: 'center', marginBottom: 10 },
  botao: {
    backgroundColor: '#C85A28',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  textoBotao: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  link: { color: '#C85A28', textAlign: 'center', marginTop: 16, fontSize: 14 },
});