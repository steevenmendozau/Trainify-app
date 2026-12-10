// Buscador de rutinas públicas y de usuarios (se abre con la lupa del Home).
// Con el campo vacío muestra sugerencias: las rutinas más guardadas y los creadores con más rutinas.
// Busca mientras se escribe, con una pausa de 300 ms. Cada resultado lleva la búsqueda a la que
// pertenece (key): mientras no coincida con la actual se muestra el indicador de carga, y las
// respuestas de búsquedas ya reemplazadas se descartan.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaylistRow } from '@/components/home/playlist-row';
import { SearchBar } from '@/components/exercise/search-bar';
import { UserRow } from '@/components/search/user-row';
import { BackButton } from '@/components/ui/back-button';
import { SettingSelector } from '@/components/ui/setting-selector';
import type { UserSearchResult } from '@/repositories/playlist.repository';
import { searchService, type PlaylistResults } from '@/services/search.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

type Tab = 'playlists' | 'users';
type State =
  | { status: 'error'; message: string }
  | { status: 'done'; tab: 'playlists'; data: PlaylistResults }
  | { status: 'done'; tab: 'users'; data: UserSearchResult[] };

const DEBOUNCE_MS = 300;

export default function SearchScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('playlists');
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ key: string; state: State } | null>(null);
  const query = text.trim();
  const key = `${tab}|${query}`;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(
      async () => {
        let state: State;
        try {
          state =
            tab === 'playlists'
              ? { status: 'done', tab, data: await searchService.playlists(query) }
              : { status: 'done', tab, data: await searchService.users(query) };
        } catch (err) {
          state = { status: 'error', message: err instanceof Error ? err.message : strings().search.error };
        }
        if (!cancelled) setResult({ key, state });
      },
      // Al cambiar de pestaña o borrar el texto no hace falta esperar
      query ? DEBOUNCE_MS : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, tab, query]);

  const state = result?.key === key ? result.state : null;
  const count = state?.status === 'done' ? (state.tab === 'playlists' ? state.data.items.length : state.data.length) : 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
        <Text style={styles.title} accessibilityRole="header">
          {t.search.title}
        </Text>
      </View>

      <View style={styles.controls}>
        <SearchBar value={text} onChangeText={setText} placeholder={t.search.placeholder[tab]} autoFocus />
        <SettingSelector
          label={t.search.tabsLabel}
          showLabel={false}
          value={tab}
          onChange={setTab}
          options={(['playlists', 'users'] as const).map((v) => ({ value: v, label: t.search.tabs[v] }))}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        {!state && <ActivityIndicator color={colors.primary500} style={styles.loader} />}

        {state?.status === 'error' && <Text style={styles.error}>{state.message}</Text>}

        {state?.status === 'done' && count === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{t.search.empty(query)}</Text>
            <Text style={styles.emptyHint}>{t.search.emptyHint}</Text>
          </View>
        )}

        {state?.status === 'done' && count > 0 && (
          <>
            <Text style={styles.label}>{query ? t.search.results(count) : t.search.suggested[state.tab]}</Text>
            <View style={styles.list}>
              {state.tab === 'playlists'
                ? state.data.items.map((p) => (
                    <PlaylistRow
                      key={p.id}
                      playlist={p}
                      owner={state.data.owners[p.owner_id]}
                      onPress={() => router.push(`/playlist/${p.id}`)}
                      onPlay={() => router.push(`/playlist/${p.id}`)}
                    />
                  ))
                : state.data.map((u) => (
                    <UserRow key={u.user_id} user={u} onPress={() => router.push(`/user/${u.user_id}`)} />
                  ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.screenX },
  title: { ...typography.titleXL, color: colors.neutral50 },
  controls: { gap: 14, paddingHorizontal: spacing.screenX, paddingTop: 18, paddingBottom: 8 },
  loader: { marginTop: 48 },
  error: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center', marginTop: 48, paddingHorizontal: spacing.screenX },
  empty: { gap: 6, marginTop: 48, paddingHorizontal: spacing.screenX, alignItems: 'center' },
  emptyTitle: { ...typography.bodyMdBold, color: colors.neutral100, textAlign: 'center' },
  emptyHint: { ...typography.bodySmRegular, color: colors.neutral400, textAlign: 'center' },
  label: { ...typography.bodySmMedium, color: colors.neutral400, paddingHorizontal: spacing.screenX, marginTop: 16, marginBottom: 16 },
  list: { gap: 20 },
}));
