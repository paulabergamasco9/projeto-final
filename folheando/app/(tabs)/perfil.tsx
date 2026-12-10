import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../lib/supabase';

type AvatarItem = {
  id: string;
  nome: string;
  imagem: any;
};

const AVATARES_GALERIA: AvatarItem[] = [
  { id: 'avatar1', nome: 'Astronauta', imagem: require('../../assets/images/avatar1.png') },
  { id: 'avatar2', nome: 'Mago', imagem: require('../../assets/images/avatar2.png') },
  { id: 'avatar3', nome: 'Feiticeira', imagem: require('../../assets/images/avatar3.png') },
  { id: 'avatar4', nome: 'Mergulhador', imagem: require('../../assets/images/avatar4.png') },
  { id: 'avatar5', nome: 'Guerreira', imagem: require('../../assets/images/avatar5.png') },
    { id: 'avatar6', nome: 'Pirata', imagem: require('../../assets/images/avatar6.png') },
];

function mostrarMensagem(titulo: string, mensagem: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${titulo}\n\n${mensagem}`);
  } else {
    Alert.alert(titulo, mensagem);
  }
}

function redimensionarImagemWeb(file: File, tamanho = 220): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = tamanho;
        canvas.height = tamanho;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erro ao processar imagem'));
          return;
        }

        const lado = Math.min(img.width, img.height);
        const sx = (img.width - lado) / 2;
        const sy = (img.height - lado) / 2;

        ctx.drawImage(img, sx, sy, lado, lado, 0, 0, tamanho, tamanho);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Não foi possível carregar a imagem.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.readAsDataURL(file);
  });
}

export default function PerfilScreen() {
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // Dados do usuário logado
  const [usuario, setUsuario] = useState<any>(null);
  const [nomeUsuario, setNomeUsuario] = useState('');
  const [avatarId, setAvatarId] = useState<string>(AVATARES_GALERIA[0]?.id || 'avatar1');
  const [avatarFotoUrl, setAvatarFotoUrl] = useState<string | null>(null);

  // Edição de nome e modal de avatar
  const [editandoNome, setEditandoNome] = useState(false);
  const [novoNomeInput, setNovoNomeInput] = useState('');
  const [modalAvatarAberto, setModalAvatarAberto] = useState(false);

  // Estatísticas da Estante
  const [stats, setStats] = useState({ total: 0, lendo: 0, concluidos: 0 });

  // Formulário de Login / Cadastro (quando deslogado)
  const [modoCadastro, setModoCadastro] = useState(false);
  const [nomeCadastro, setNomeCadastro] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  useFocusEffect(
    useCallback(() => {
      carregarPerfil();
    }, [])
  );

  async function carregarPerfil() {
    setCarregando(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setUsuario(null);
        return;
      }

      setUsuario(user);

      const meta = user.user_metadata || {};
      const nomeSalvo =
        meta.nome ||
        meta.full_name ||
        (user.email ? user.email.split('@')[0] : 'Leitor');

      setNomeUsuario(nomeSalvo);
      setNovoNomeInput(nomeSalvo);
      setAvatarId(meta.avatar_id || AVATARES_GALERIA[0]?.id || 'avatar1');
      setAvatarFotoUrl(meta.avatar_url || null);

      const { data: estanteData } = await supabase
        .from('estante')
        .select('status')
        .eq('user_id', user.id);

      if (estanteData) {
        const total = estanteData.length;
        const lendo = estanteData.filter((i: any) => i.status === 'Lendo').length;
        const concluidos = estanteData.filter(
          (i: any) => i.status === 'Concluido' || i.status === 'Concluído'
        ).length;
        setStats({ total, lendo, concluidos });
      }
    } finally {
      setCarregando(false);
    }
  }

  async function handleAutenticar() {
    if (!email.trim() || !senha.trim()) {
      mostrarMensagem('Campos obrigatórios', 'Preencha e-mail e senha.');
      return;
    }

    if (modoCadastro && !nomeCadastro.trim()) {
      mostrarMensagem('Nome obrigatório', 'Informe seu nome para criar a conta.');
      return;
    }

    setSalvando(true);
    try {
      if (modoCadastro) {
        const nomeLimpo = nomeCadastro.trim();
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: {
            data: {
              nome: nomeLimpo,
              full_name: nomeLimpo,
              avatar_id: AVATARES_GALERIA[0]?.id || 'avatar1',
            },
          },
        });

        if (error) {
          mostrarMensagem('Erro ao cadastrar', error.message);
          return;
        }

        if (data.session) {
          await carregarPerfil();
        } else {
          mostrarMensagem(
            'Conta criada!',
            'Verifique seu e-mail para confirmar o cadastro ou faça login.'
          );
          setModoCadastro(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
        });

        if (error) {
          mostrarMensagem('Erro ao entrar', error.message);
          return;
        }

        await carregarPerfil();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function salvarNovoNome() {
    const nomeLimpo = novoNomeInput.trim();
    if (!nomeLimpo) {
      mostrarMensagem('Aviso', 'O nome não pode ficar em branco.');
      return;
    }

    setSalvando(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          nome: nomeLimpo,
          full_name: nomeLimpo,
        },
      });

      if (error) {
        mostrarMensagem('Erro ao atualizar nome', error.message);
        return;
      }

      setNomeUsuario(nomeLimpo);
      setEditandoNome(false);
    } finally {
      setSalvando(false);
    }
  }

  async function selecionarAvatarGaleria(item: AvatarItem) {
    setSalvando(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          avatar_id: item.id,
          avatar_url: null,
        },
      });

      if (error) {
        mostrarMensagem('Erro ao salvar avatar', error.message);
        return;
      }

      setAvatarId(item.id);
      setAvatarFotoUrl(null);
      setModalAvatarAberto(false);
    } finally {
      setSalvando(false);
    }
  }

  function escolherFotoDispositivo() {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      mostrarMensagem(
        'Aviso',
        'A seleção de foto personalizada está disponível pelo navegador.'
      );
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      setSalvando(true);
      try {
        const base64Url = await redimensionarImagemWeb(file, 220);
        const { error } = await supabase.auth.updateUser({
          data: {
            avatar_url: base64Url,
          },
        });

        if (error) {
          mostrarMensagem('Erro ao salvar foto', error.message);
          return;
        }

        setAvatarFotoUrl(base64Url);
        setModalAvatarAberto(false);
      } catch (e: any) {
        mostrarMensagem('Erro na imagem', e?.message || 'Não foi possível usar a foto.');
      } finally {
        setSalvando(false);
      }
    };
    input.click();
  }

  async function handleSair() {
    await supabase.auth.signOut();
    setUsuario(null);
    setEmail('');
    setSenha('');
  }

  if (carregando) {
    return (
      <View style={styles.centralizado}>
        <ActivityIndicator size="large" color="#C85A28" />
        <Text style={styles.textoCarregando}>Carregando perfil...</Text>
      </View>
    );
  }

  // ==========================================================
  // TELA DE LOGIN / CADASTRO (QUANDO DESLOGADO)
  // ==========================================================
  if (!usuario) {
    return (
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Text style={styles.topBarTitulo}>FOLHEANDO</Text>
        </View>

        <ScrollView contentContainerStyle={styles.authScroll}>
          <Text style={styles.authTitulo}>
            {modoCadastro ? 'Criar Conta' : 'Entrar no Perfil'}
          </Text>
          <Text style={styles.authSubtitulo}>
            {modoCadastro
              ? 'Crie sua conta para salvar livros e personalizar seu perfil'
              : 'Acesse sua estante, progresso de leitura e notas'}
          </Text>

          {modoCadastro && (
            <>
              <Text style={styles.label}>Seu Nome *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Maria Clara"
                placeholderTextColor="#9A8480"
                value={nomeCadastro}
                onChangeText={setNomeCadastro}
              />
            </>
          )}

          <Text style={styles.label}>E-mail *</Text>
          <TextInput
            style={styles.input}
            placeholder="seuemail@exemplo.com"
            placeholderTextColor="#9A8480"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Senha *</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#9A8480"
            secureTextEntry
            value={senha}
            onChangeText={setSenha}
          />

          <TouchableOpacity
            style={styles.btnPrimario}
            activeOpacity={0.85}
            disabled={salvando}
            onPress={handleAutenticar}
          >
            {salvando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.txtBtnPrimario}>
                {modoCadastro ? 'Cadastrar' : 'Entrar'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnAlternarAuth}
            onPress={() => setModoCadastro((v) => !v)}
          >
            <Text style={styles.txtAlternarAuth}>
              {modoCadastro
                ? 'Já tem uma conta? Entrar'
                : 'Ainda não tem conta? Criar agora'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ==========================================================
  // TELA DO PERFIL LOGADO
  // ==========================================================
  const avatarAtual =
    AVATARES_GALERIA.find((a) => a.id === avatarId) || AVATARES_GALERIA[0];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.perfilScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.perfilHeaderBg}>
          <Text style={styles.topBarTitulo}>MEU PERFIL</Text>
        </View>

        <View style={styles.avatarWrapper}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setModalAvatarAberto(true)}
            style={styles.avatarCirculo}
          >
            <View style={styles.avatarClip}>
              <Image
                source={avatarFotoUrl ? { uri: avatarFotoUrl } : avatarAtual.imagem}
                style={[
                  styles.avatarImagem,
                  !avatarFotoUrl && styles.avatarImagemZoom,
                ]}
                resizeMode="cover"
              />
            </View>

            <View style={styles.badgeEditarAvatar}>
              <Text style={styles.txtBadgeAvatar}>✎</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnTrocarAvatar}
            onPress={() => setModalAvatarAberto(true)}
          >
            <Text style={styles.txtTrocarAvatar}>Alterar avatar</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoUsuarioBox}>
          {editandoNome ? (
            <View style={styles.edicaoNomeBox}>
              <TextInput
                style={styles.inputEditarNome}
                value={novoNomeInput}
                onChangeText={setNovoNomeInput}
                placeholder="Digite seu nome"
                placeholderTextColor="#9A8480"
                autoFocus
              />
              <View style={styles.acoesNomeRow}>
                <TouchableOpacity
                  style={styles.btnCancelarMini}
                  onPress={() => {
                    setNovoNomeInput(nomeUsuario);
                    setEditandoNome(false);
                  }}
                >
                  <Text style={styles.txtCancelarMini}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnSalvarMini}
                  disabled={salvando}
                  onPress={salvarNovoNome}
                >
                  <Text style={styles.txtSalvarMini}>
                    {salvando ? 'Salvando...' : 'Salvar'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.nomeLinha}>
              <Text style={styles.nomePrincipal}>{nomeUsuario}</Text>
              <TouchableOpacity
                style={styles.btnEditarNome}
                onPress={() => {
                  setNovoNomeInput(nomeUsuario);
                  setEditandoNome(true);
                }}
              >
                <Text style={styles.txtBtnEditarNome}>Editar</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={styles.emailUsuario}>{usuario.email}</Text>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNumero}>{stats.total}</Text>
            <Text style={styles.statLabel}>Na Estante</Text>
          </View>

          <View style={styles.statDivisor} />

          <View style={styles.statItem}>
            <Text style={styles.statNumero}>{stats.lendo}</Text>
            <Text style={styles.statLabel}>Lendo</Text>
          </View>

          <View style={styles.statDivisor} />

          <View style={styles.statItem}>
            <Text style={styles.statNumero}>{stats.concluidos}</Text>
            <Text style={styles.statLabel}>Concluídos</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.btnSair}
          activeOpacity={0.85}
          onPress={handleSair}
        >
          <Text style={styles.txtBtnSair}>Sair da Conta</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ==========================================================
          MODAL DE SELEÇÃO DE AVATAR
         ========================================================== */}
      <Modal
        visible={modalAvatarAberto}
        transparent
        animationType="fade"
        onRequestClose={() => setModalAvatarAberto(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>Escolha seu Avatar</Text>
              <TouchableOpacity onPress={() => setModalAvatarAberto(false)}>
                <Text style={styles.modalFechar}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalGridScroll}
              contentContainerStyle={styles.gridAvatares}
              showsVerticalScrollIndicator={false}
            >
              {AVATARES_GALERIA.map((item) => {
                const selecionado = !avatarFotoUrl && avatarId === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.itemAvatarGrid,
                      selecionado && styles.itemAvatarGridAtivo,
                    ]}
                    disabled={salvando}
                    onPress={() => selecionarAvatarGaleria(item)}
                  >
                    <View
                      style={[
                        styles.bordaMiniAvatar,
                        selecionado && styles.bordaMiniAvatarAtivo,
                      ]}
                    >
                      <View style={styles.miniAvatarClip}>
                        <Image
                          source={item.imagem}
                          style={styles.miniAvatarImagem}
                          resizeMode="cover"
                        />
                      </View>
                    </View>
                    <Text style={styles.nomePresetAvatar} numberOfLines={1}>
                      {item.nome}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={styles.btnUploadFoto}
              disabled={salvando}
              onPress={escolherFotoDispositivo}
            >
              <Text style={styles.txtBtnUploadFoto}>
                Enviar foto do dispositivo
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  centralizado: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAF9F6',
  },
  textoCarregando: { marginTop: 10, color: '#7A5C58', fontSize: 14 },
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
  authScroll: { padding: 22, paddingBottom: 80 },
  authTitulo: { fontSize: 24, fontWeight: '900', color: '#C85A28', marginTop: 10 },
  authSubtitulo: { fontSize: 13, color: '#6E5B57', marginTop: 4, marginBottom: 18 },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3A2320',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#2D1B18',
  },
  btnPrimario: {
    backgroundColor: '#C85A28',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 22,
  },
  txtBtnPrimario: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  btnAlternarAuth: { alignItems: 'center', marginTop: 16, padding: 8 },
  txtAlternarAuth: { color: '#C85A28', fontSize: 13, fontWeight: '700' },

  perfilScroll: { paddingBottom: 90 },
  perfilHeaderBg: {
    backgroundColor: '#C85A28',
    height: 130,
    paddingTop: 14,
    paddingHorizontal: 18,
  },
  avatarWrapper: { alignItems: 'center', marginTop: -58 },
  avatarCirculo: {
    width: 114,
    height: 114,
    borderRadius: 57,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    position: 'relative',
  },
  avatarClip: {
    width: 108,
    height: 108,
    borderRadius: 54,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImagem: {
    width: 108,
    height: 108,
  },
  avatarImagemZoom: {
    transform: [{ scale: 1.4 }],
  },
  badgeEditarAvatar: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#C85A28',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  txtBadgeAvatar: { color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' },
  btnTrocarAvatar: { marginTop: 8, paddingVertical: 2, paddingHorizontal: 10 },
  txtTrocarAvatar: { color: '#C85A28', fontSize: 12, fontWeight: '700' },

  infoUsuarioBox: {
    alignItems: 'center',
    paddingHorizontal: 22,
    marginTop: 10,
  },
  nomeLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nomePrincipal: {
    fontSize: 21,
    fontWeight: '800',
    color: '#2D1B18',
    textAlign: 'center',
  },
  btnEditarNome: {
    backgroundColor: '#FDF2EC',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  txtBtnEditarNome: { color: '#C85A28', fontSize: 11, fontWeight: '700' },
  emailUsuario: { fontSize: 13, color: '#6E5B57', marginTop: 4 },

  edicaoNomeBox: { width: '100%', maxWidth: 320, alignItems: 'center' },
  inputEditarNome: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: '#2D1B18',
    textAlign: 'center',
  },
  acoesNomeRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  btnCancelarMini: { paddingHorizontal: 14, paddingVertical: 6 },
  txtCancelarMini: { color: '#7A5C58', fontSize: 12, fontWeight: '600' },
  btnSalvarMini: {
    backgroundColor: '#C85A28',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  txtSalvarMini: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEAE6',
    borderRadius: 14,
    marginHorizontal: 22,
    marginTop: 22,
    paddingVertical: 16,
    elevation: 2,
  },
  statItem: { alignItems: 'center', flex: 1 },
  statNumero: { fontSize: 20, fontWeight: '900', color: '#C85A28' },
  statLabel: { fontSize: 12, color: '#6E5B57', marginTop: 2, fontWeight: '600' },
  statDivisor: { width: 1, height: 32, backgroundColor: '#EFEAE6' },

  btnSair: {
    marginHorizontal: 22,
    marginTop: 26,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C85A28',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  txtBtnSair: { color: '#C85A28', fontSize: 14, fontWeight: '700' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(45, 27, 24, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FAF9F6',
    borderRadius: 16,
    padding: 18,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitulo: { fontSize: 17, fontWeight: '800', color: '#2D1B18' },
  modalFechar: { fontSize: 18, color: '#7A5C58', padding: 4 },
  modalGridScroll: {
    maxHeight: 340,
  },
  gridAvatares: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 6,
  },
  itemAvatarGrid: {
    width: '30%',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemAvatarGridAtivo: {
    backgroundColor: '#FDF2EC',
    borderColor: '#C85A28',
  },
  bordaMiniAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  bordaMiniAvatarAtivo: {
    borderColor: '#C85A28',
  },
  miniAvatarClip: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniAvatarImagem: {
    width: 54,
    height: 54,
    transform: [{ scale: 1.4 }],
  },
  nomePresetAvatar: { fontSize: 11, color: '#3A2320', fontWeight: '600' },
  btnUploadFoto: {
    marginTop: 14,
    backgroundColor: '#C85A28',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  txtBtnUploadFoto: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});