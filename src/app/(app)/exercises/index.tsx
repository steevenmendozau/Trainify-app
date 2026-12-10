// Banco de ejercicios con buscador y filtros (RF-04, RF-05; CU-05). Sin frame en Figma:
// sigue el sistema del Home (grilla de tarjetas square) y el SRS §10.2.
// Con ?mode=pick lo abre el editor de rutinas (RF-08): las tarjetas se marcan en vez de abrir el
// detalle, y "Agregar (N)" devuelve la selección por el canal exercise-picker.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseCard } from '@/components/exercise/exercise-card';
import { PICK_BAR_HEIGHT, PickBar } from '@/components/exercise/pick-bar';
import { ActionChip, Chip, FilterChips } from '@/components/exercise/filter-chips';
import { SearchBar } from '@/components/exercise/search-bar';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { emit } from '@/lib/exercise-picker';
import { notify } from '@/lib/notify';
import {
  exerciseService,
  type ExerciseCard as ExerciseCardData,
  type ExerciseFilterChips,
  type ExerciseFilters,
  type ExercisePage,
} from '@/services/exercise.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

const GAP = 16;
const MAX_CARD = 200;
const SEARCH_DEBOUNCE_MS = 300;

type Results = ExercisePage & { key: string; error: string | null };

export default function ExerciseBankScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // 2 columnas en teléfono; más en pantallas anchas (web) para que las tarjetas no crezcan sin límite
  const available = width - spacing.screenX * 2;
  const columns = Math.max(2, Math.ceil((available + GAP) / (MAX_CARD + GAP)));
  const cardWidth = Math.floor((available - GAP * (columns - 1)) / columns);

  // ?mine=1&refresh=<ts> llega al volver de "Crear ejercicio": abre en "Solo los míos" y recarga
  const { mine, refresh, mode } = useLocalSearchParams<{ mine?: string; refresh?: string; mode?: string }>();
  const picking = mode === 'pick';

  const [text, setText] = useState('');
  const [filters, setFilters] = useState<ExerciseFilters>({ onlyCustom: mine === '1' });
  const [chips, setChips] = useState<ExerciseFilterChips | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Modo selección: ejercicios marcados, en el orden en que se eligieron (así se agregan a la rutina)
  const [picked, setPicked] = useState<ExerciseCardData[]>([]);

  // Si la pantalla ya estaba abierta debajo, los params cambian sin volver a montarla: se ajusta
  // el filtro durante el render (patrón de React para estado derivado de props, sin efecto)
  const [seenRefresh, setSeenRefresh] = useState(refresh);
  if (refresh !== seenRefresh) {
    setSeenRefresh(refresh);
    if (mine === '1') setFilters((f) => ({ ...f, onlyCustom: true }));
  }

  // Cada combinación de filtros (y cada reintento o vuelta desde "Crear") tiene su clave. Si los
  // resultados guardados son de otra clave, la página está cargando: no hace falta resetear en el efecto.
  const key = `${JSON.stringify(filters)}#${attempt}#${refresh ?? ''}`;
  const current = results?.key === key ? results : null;

  useEffect(() => {
    exerciseService
      .getFilterOptions()
      .then(setChips)
      .catch(() => setChips({ muscles: [], equipment: [], difficulties: [] }));
  }, []);

  // Búsqueda por texto con debounce para no lanzar una consulta por tecla
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.query === text ? f : { ...f, query: text })), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [text]);

  // Primera página. `cancelled` descarta la respuesta si el usuario cambió de filtro antes de que llegara.
  useEffect(() => {
    let cancelled = false;
    exerciseService
      .searchExercises(filters, 0)
      .then((page) => !cancelled && setResults({ key, ...page, error: null }))
      .catch(
        (err) =>
          !cancelled &&
          setResults({
            key,
            items: [],
            nextOffset: 0,
            hasMore: false,
            error: err instanceof Error ? err.message : strings().loadErrors.exercises,
          }),
      );
    return () => {
      cancelled = true;
    };
  }, [filters, key]);

  // Scroll infinito: siguiente página desde nextOffset
  const loadMore = async () => {
    if (!current || loadingMore || !current.hasMore) return;
    const requestKey = current.key;
    setLoadingMore(true);
    try {
      const page = await exerciseService.searchExercises(filters, current.nextOffset);
      setResults((prev) =>
        prev?.key === requestKey
          ? { ...prev, items: [...prev.items, ...page.items], nextOffset: page.nextOffset, hasMore: page.hasMore }
          : prev,
      );
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.exercises.loadMoreError);
    } finally {
      setLoadingMore(false);
    }
  };

  const togglePick = (exercise: ExerciseCardData) =>
    setPicked((all) => (all.some((e) => e.id === exercise.id) ? all.filter((e) => e.id !== exercise.id) : [...all, exercise]));

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  const confirmPick = () => {
    const delivered = emit(
      picked.map(({ id, name, muscle_group, thumbnail_url }) => ({ id, name, muscle_group, thumbnail_url })),
    );
    if (!delivered) {
      notify(t.exercises.noRoutineOpen, t.exercises.noRoutineOpenBody);
      return;
    }
    goBack();
  };

  const setFilter = (key: 'muscle' | 'equipment' | 'difficulty', value: string | undefined) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const hasActiveFilters = !!(filters.muscle || filters.equipment || filters.difficulty || filters.onlyCustom);
  const clearFilters = () => setFilters((f) => ({ query: f.query }));

  const header = (
    <View style={styles.filters}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.quickRow}>
        <Chip
          label={t.exercises.onlyMine}
          active={!!filters.onlyCustom}
          onPress={() => setFilters((f) => ({ ...f, onlyCustom: !f.onlyCustom }))}
        />
        {hasActiveFilters && <ActionChip label={t.exercises.clearFilters} onPress={clearFilters} />}
      </ScrollView>
      {chips && (
        <>
          <FilterChips label={t.exercises.muscleGroup} options={chips.muscles} selected={filters.muscle} onChange={(v) => setFilter('muscle', v)} />
          <FilterChips label={t.exercises.equipmentTitle} options={chips.equipment} selected={filters.equipment} onChange={(v) => setFilter('equipment', v)} />
          <FilterChips label={t.exercises.difficultyTitle} options={chips.difficulties} selected={filters.difficulty} onChange={(v) => setFilter('difficulty', v)} />
        </>
      )}
    </View>
  );

  const empty =
    !current ? (
      <ActivityIndicator color={colors.primary500} style={styles.loader} />
    ) : current.error ? (
      <View style={styles.message}>
        <Text style={styles.errorText}>{current.error}</Text>
        <Button title={t.common.retry} variant="ghost" onPress={() => setAttempt((a) => a + 1)} />
      </View>
    ) : (
      // CU-05, flujo alternativo 1: sin resultados → atajo a crear uno propio
      <View style={styles.message}>
        <Text style={styles.emptyTitle}>{t.exercises.emptyTitle}</Text>
        <Text style={styles.emptyText}>
          {t.exercises.emptyBody}
        </Text>
        <Button
          title={t.exercises.createCustom}
          // En modo selección, "Crear" vuelve aquí sin perder lo ya marcado
          onPress={() => router.push(picking ? { pathname: '/exercises/new', params: { mode: 'pick' } } : '/exercises/new')}
        />
      </View>
    );

  return (
    <View style={[styles.root, { paddingTop: insets.top + 16 }]}>
      <View style={styles.top}>
        <BackButton onPress={goBack} />
        <ScreenTitle
          title={picking ? t.exercises.pickTitle : t.exercises.title}
          subtitle={
            picking
              ? t.exercises.pickSubtitle
              : t.exercises.subtitle
          }
        />
        <SearchBar value={text} onChangeText={setText} />
      </View>

      <FlatList
        key={columns}
        data={current?.items ?? []}
        keyExtractor={(e) => e.id}
        numColumns={columns}
        renderItem={({ item }) => (
          picking ? (
            <ExerciseCard
              exercise={item}
              width={cardWidth}
              selected={picked.some((e) => e.id === item.id)}
              onPress={() => togglePick(item)}
            />
          ) : (
            <ExerciseCard exercise={item} width={cardWidth} onPress={() => router.push(`/exercises/${item.id}`)} />
          )
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          loadingMore ? <ActivityIndicator color={colors.primary500} style={styles.footer} /> : undefined
        }
        columnWrapperStyle={styles.columns}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 40 + (picking ? PICK_BAR_HEIGHT : 0) }]}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />

      {picking && <PickBar count={picked.length} onCancel={goBack} onConfirm={confirmPick} />}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  top: { paddingHorizontal: spacing.screenX, gap: 16, paddingBottom: 16 },
  filters: { gap: 14, marginBottom: 20, marginHorizontal: -spacing.screenX },
  quickRow: { paddingHorizontal: spacing.screenX, gap: 8 },
  list: { paddingHorizontal: spacing.screenX, paddingTop: 4 },
  columns: { gap: GAP, marginBottom: 24 },
  loader: { marginTop: 48 },
  footer: { marginVertical: 16 },
  message: { gap: 12, alignItems: 'center', paddingTop: 40, paddingHorizontal: 12 },
  emptyTitle: { ...typography.cardTitleMd, color: colors.neutral50, textAlign: 'center' },
  emptyText: { ...typography.bodyMdRegular, color: colors.neutral400, textAlign: 'center', marginBottom: 8 },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
}));
