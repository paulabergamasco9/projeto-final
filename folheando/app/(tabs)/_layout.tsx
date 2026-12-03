import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';

function IconeExplorar() {
  return (
    <View style={styles.iconeCirculo}>
      <View style={styles.bussolaAgulha} />
    </View>
  );
}

function IconeEstante() {
  return (
    <View style={styles.livroContainer}>
      <View style={styles.livroPaginaEsq} />
      <View style={styles.livroPaginaDir} />
    </View>
  );
}

function IconeCadastrar() {
  return <Text style={styles.setaCadastrar}>↗</Text>;
}

function IconePerfil() {
  return (
    <View style={styles.perfilContainer}>
      <View style={styles.perfilCabeca} />
      <View style={styles.perfilOmbros} />
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#FFFFFF',
        tabBarInactiveTintColor: 'rgba(255, 255, 255, 0.75)',
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Explorar',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.iconeWrapper, focused && styles.iconeAtivo]}>
              <IconeExplorar />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="estante"
        options={{
          title: 'Estante',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.iconeWrapper, focused && styles.iconeAtivo]}>
              <IconeEstante />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="cadastrar"
        options={{
          title: 'Cadastrar',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.iconeWrapper, focused && styles.iconeAtivo]}>
              <IconeCadastrar />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.iconeWrapper, focused && styles.iconeAtivo]}>
              <IconePerfil />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#C85A28',
    borderTopWidth: 0,
    height: 64,
    paddingBottom: 6,
    paddingTop: 6,
    elevation: 8,
  },
  tabItem: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  iconeWrapper: {
    width: 34,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconeAtivo: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  // Ícone Explorar (Bússola)
  iconeCirculo: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.6,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bussolaAgulha: {
    width: 8,
    height: 8,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
  },
  // Ícone Estante (Livro aberto)
  livroContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  livroPaginaEsq: {
    width: 10,
    height: 15,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
    borderRightWidth: 0.8,
  },
  livroPaginaDir: {
    width: 10,
    height: 15,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
    borderLeftWidth: 0.8,
  },
  // Ícone Cadastrar (Seta diagonal do protótipo)
  setaCadastrar: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 22,
  },
  // Ícone Perfil
  perfilContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  perfilCabeca: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    marginBottom: 2,
  },
  perfilOmbros: {
    width: 16,
    height: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderColor: '#FFFFFF',
  },
});