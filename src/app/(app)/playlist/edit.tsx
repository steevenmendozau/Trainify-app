// Editor de rutinas (RF-07 crear/editar, RF-08 configurar bloques, RF-09 bloques especiales;
// CU-07, CU-08). Sin ?id= crea una rutina nueva; con ?id=<rutina propia> la edita.
// Cabecera y lista hacen scroll juntas (ScrollViewContainer + NestedReorderableList); el arrastre
// empieza en el asa ⠿ de cada bloque y ↑/↓ lo mueven sin arrastrar (web, accesibilidad).
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Text, View, type ListRenderItemInfo } from 'react-native';
import {
  NestedReorderableList,
  ScrollViewContainer,
  useReorderableDrag,
  type ReorderableListReorderEvent,
} from 'react-native-reorderable-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddBlockBar } from '@/components/editor/add-block-bar';
import { ExerciseBlockEditor } from '@/components/editor/exercise-block-editor';
import { PlaylistMetaForm } from '@/components/editor/playlist-meta-form';
import { SpecialBlockEditor } from '@/components/editor/special-block-editor';
import { usePlaylistDraft, type BlockPatch } from '@/components/editor/use-playlist-draft';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { subscribe } from '@/lib/exercise-picker';
import { confirm, notify } from '@/lib/notify';
import { useAuth } from '@/providers/auth-provider';
import {
  firstError,
  hasErrors,
  needsRemoveConfirmation,
  playlistEditorService,
  validateDraft,
  type DraftBlock,
  type DraftErrors,
} from '@/services/playlist-editor.service';
import { SPECIAL_BLOCK_LABELS } from '@/services/playlist-detail.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

export default function PlaylistEditorScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { session } = useAuth();
  // Solo hace falta al editar (loadForEdit); una rutina nueva se guarda con la sesión del servidor
  const userId = session?.user.id;
  const editor = usePlaylistDraft();
  const { draft, dirty } = editor;

  const [loadError, setLoadError] = useState<{ id: string; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  // Tras guardar se sale sin preguntar (el aviso de éxito navega antes de que se vuelva a renderizar)
  const allowLeave = useRef(false);

  // ─── Carga (solo al editar) ───
  const loading = !!id && editor.loadedId !== id && loadError?.id !== id;
  const { load } = editor;
  useEffect(() => {
    if (!id || !userId) return;
    let cancelled = false;
    playlistEditorService
      .loadForEdit(id, userId)
      .then((d) => !cancelled && load(d))
      .catch((err) => !cancelled && setLoadError({ id, message: err instanceof Error ? err.message : 'No se pudo cargar la rutina.' }));
    return () => {
      cancelled = true;
    };
  }, [id, userId, load]);

  // ─── Ejercicios elegidos en el banco (/exercises?mode=pick) ───
  const { addExercises } = editor;
  useEffect(() => subscribe(addExercises), [addExercises]);

  // ─── Salir con cambios sin guardar ───
  // Intercepta atrás, el gesto de volver y cualquier navegación que saque la pantalla del stack
  usePreventRemove(dirty, ({ data }) => {
    if (allowLeave.current) return navigation.dispatch(data.action);
    confirm('¿Descartar cambios sin guardar?', 'Si sales ahora perderás lo que cambiaste en esta rutina.', {
      confirmText: 'Descartar',
      cancelText: 'Seguir editando',
      destructive: true,
    }).then((discard) => discard && navigation.dispatch(data.action));
  });

  // Web: cerrar la pestaña o recargar también avisa
  useEffect(() => {
    if (Platform.OS !== 'web' || !dirty) return;
    const onBeforeUnload = (e: { preventDefault: () => void }) => e.preventDefault();
    globalThis.addEventListener?.('beforeunload', onBeforeUnload);
    return () => globalThis.removeEventListener?.('beforeunload', onBeforeUnload);
  }, [dirty]);

  // ─── Validación en vivo ───
  const errors = validateDraft(draft);
  const visibleErrors: DraftErrors = {
    ...errors,
    // El nombre vacío no se marca en rojo hasta que se toca o se intenta guardar
    name: submitted || nameTouched ? errors.name : undefined,
    general: submitted ? errors.general : undefined,
  };

  // ─── Acciones ───
  const onRemove = async (block: DraftBlock) => {
    if (needsRemoveConfirmation(block)) {
      const label = block.kind === 'EXERCISE' ? block.exercise?.name : SPECIAL_BLOCK_LABELS[block.kind];
      const ok = await confirm(`¿Quitar ${label ?? 'este bloque'}?`, 'Se perderá su configuración.', {
        confirmText: 'Quitar',
        cancelText: 'Cancelar',
        destructive: true,
      });
      if (!ok) return;
    }
    editor.removeBlock(block.key);
  };

  // El banco en modo selección devuelve lo elegido por el canal exercise-picker (ver efecto de arriba)
  const onAddExercise = () => router.push({ pathname: '/exercises', params: { mode: 'pick' } });

  const onSave = async () => {
    setSubmitted(true);
    if (hasErrors(errors)) {
      notify('Revisa la rutina', firstError(errors) ?? 'Hay campos incompletos.');
      return;
    }
    setSaving(true);
    try {
      const savedId = await playlistEditorService.savePlaylist(draft);
      allowLeave.current = true;
      notify(draft.id ? 'Cambios guardados' : 'Rutina creada', `"${draft.name.trim()}" ya está en tu biblioteca.`, () =>
        router.replace(`/playlist/${savedId}`),
      );
    } catch (err) {
      notify('No se pudo guardar', err instanceof Error ? err.message : 'Ocurrió un error.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Lista ───
  // Número de cada ejercicio (los bloques especiales no cuentan), como en el detalle de rutina
  const numbers: Record<string, number> = {};
  let n = 0;
  for (const b of draft.blocks) if (b.kind === 'EXERCISE') numbers[b.key] = ++n;

  const renderItem = ({ item, index }: ListRenderItemInfo<DraftBlock>) => (
    <BlockCell
      block={item}
      number={numbers[item.key] ?? 0}
      errors={visibleErrors.blocks[item.key]}
      onChange={(patch) => editor.updateBlock(item.key, patch)}
      onToggleMode={() => editor.toggleMode(item.key)}
      onRemove={() => onRemove(item)}
      onMoveUp={index > 0 ? () => editor.move(item.key, -1) : undefined}
      onMoveDown={index < draft.blocks.length - 1 ? () => editor.move(item.key, 1) : undefined}
    />
  );

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => editor.reorder(from, to);

  if (loading || (id && loadError?.id === id)) {
    return (
      <View style={[styles.root, styles.center]}>
        <View style={[styles.back, { top: insets.top + 16 }]}>
          <BackButton onPress={goBack} />
        </View>
        {loadError?.id === id ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{loadError.message}</Text>
            <Button title="Volver" variant="ghost" onPress={goBack} />
          </View>
        ) : (
          <ActivityIndicator color={colors.primary500} />
        )}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollViewContainer
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
          <View style={styles.header}>
            <BackButton onPress={goBack} />
            <ScreenTitle
              title={id ? 'Editar rutina' : 'Nueva rutina'}
              subtitle="Arma tu playlist: ejercicios, descansos y calentamiento en el orden que quieras."
            />
          </View>

          <PlaylistMetaForm
            name={draft.name}
            description={draft.description}
            visibility={draft.visibility}
            errors={visibleErrors}
            onChange={(patch) => {
              if (patch.name !== undefined) setNameTouched(true);
              editor.setMeta(patch);
            }}
          />

          <View style={styles.blocksHeader}>
            <Text style={styles.sectionTitle}>Bloques</Text>
            <Text style={styles.sectionMeta}>
              {n} {n === 1 ? 'ejercicio' : 'ejercicios'} · {draft.blocks.length} {draft.blocks.length === 1 ? 'bloque' : 'bloques'}
            </Text>
          </View>

          {draft.blocks.length === 0 ? (
            <View style={[styles.empty, !!visibleErrors.general && styles.emptyError]}>
              <Text style={styles.emptyTitle}>Tu rutina está vacía</Text>
              <Text style={styles.emptyText}>
                Agrega ejercicios del banco y, si quieres, bloques de calentamiento, descanso, hidratación o estiramiento.
              </Text>
            </View>
          ) : (
            <NestedReorderableList
              data={draft.blocks}
              keyExtractor={(b) => b.key}
              renderItem={renderItem}
              onReorder={onReorder}
              ItemSeparatorComponent={Separator}
              scrollEnabled={false}
            />
          )}

          {!!visibleErrors.general && <Text style={styles.generalError}>{visibleErrors.general}</Text>}

          <AddBlockBar onAddExercise={onAddExercise} onAddSpecial={editor.addSpecial} />
        </ScrollViewContainer>

        {/* Guardar, fijo abajo */}
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Button title={id ? 'Guardar cambios' : 'Guardar rutina'} loading={saving} onPress={onSave} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

type CellProps = {
  block: DraftBlock;
  number: number;
  errors?: DraftErrors['blocks'][string];
  onChange: (patch: BlockPatch) => void;
  onToggleMode: () => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
};

/** Celda de la lista: aquí sí existe el contexto de reorderable-list para useReorderableDrag. */
function BlockCell({ block, number, errors, onChange, onToggleMode, onRemove, onMoveUp, onMoveDown }: CellProps) {
  const drag = useReorderableDrag();
  const common = { errors, onRemove, onMoveUp, onMoveDown, onDrag: drag };

  return block.kind === 'EXERCISE' ? (
    <ExerciseBlockEditor block={block} number={number} onChange={onChange} onToggleMode={onToggleMode} {...common} />
  ) : (
    <SpecialBlockEditor block={block} onChange={onChange} {...common} />
  );
}

function Separator() {
  const styles = useStyles();
  return <View style={styles.separator} />;
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: spacing.screenX },
  content: {
    paddingHorizontal: spacing.screenX,
    paddingBottom: 32,
    gap: 28,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  header: { gap: 16 },
  blocksHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: -12 },
  sectionTitle: { ...typography.sectionTitle, color: colors.neutral50 },
  sectionMeta: { ...typography.bodySmRegular, color: colors.neutral500 },
  separator: { height: 12 },
  empty: {
    gap: 6,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderGhost,
    alignItems: 'center',
  },
  emptyError: { borderColor: colors.primary500 },
  emptyTitle: { ...typography.bodyMdBold, color: colors.neutral50 },
  emptyText: { ...typography.bodySmRegular, color: colors.neutral400, textAlign: 'center' },
  generalError: { ...typography.bodySmMedium, color: colors.primary300, marginTop: -16 },
  footer: {
    paddingHorizontal: spacing.screenX,
    paddingTop: 12,
    backgroundColor: colors.neutral900,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  errorBox: { gap: 16, padding: spacing.screenX, alignItems: 'center' },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
}));
