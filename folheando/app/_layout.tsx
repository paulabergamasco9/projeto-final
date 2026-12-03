import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const [verificado, setVerificado] = useState(false);
  const [logado, setLogado] = useState(false);

  useEffect(() => {
    // 1. Verifica se já tem alguém logado ao abrir o app
    supabase.auth.getSession().then(({ data: { session } }) => {
      setLogado(!!session);
      setVerificado(true);
    });

    // 2. Escuta quando o usuário faz login ou clica em Sair
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setLogado(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!verificado) return;

    const estaNoLogin = segments[0] === 'login';

    // Se não estiver logado, força ir para a tela de Login
    if (!logado && !estaNoLogin) {
      router.replace('/login');
    } else if (logado && estaNoLogin) {
      // Se já estiver logado, manda para a tela principal (Explorar)
      router.replace('/(tabs)');
    }
  }, [logado, verificado, segments]);

  return (
    <View style={styles.fundoExterno}>
      <View style={styles.molduraMobile}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="livro/[id]" />
        </Stack>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fundoExterno: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E5E5E5' : '#FAF9F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  molduraMobile: {
    flex: 1,
    width: '100%',
    height: '100%',
    maxWidth: Platform.OS === 'web' ? 420 : '100%',
    backgroundColor: '#FAF9F6',
    overflow: 'hidden',
  },
});