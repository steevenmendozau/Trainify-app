// Estado del editor de rutinas: el borrador en memoria y sus acciones (plan del Paso 2).
// `baseline` es la huella de lo último cargado o guardado; si difiere, hay cambios sin guardar.
import { useMemo, useReducer } from 'react';
import { reorderItems } from 'react-native-reorderable-list';

import {
  draftSnapshot,
  emptyDraft,
  makeExerciseBlock,
  makeSpecialBlock,
  toggleMode,
  type DraftExercise,
  type DraftSpecial,
  type EditorExercise,
  type PlaylistDraft,
  type SpecialKind,
} from '@/services/playlist-editor.service';

type Meta = Partial<Pick<PlaylistDraft, 'name' | 'description' | 'visibility' | 'coverUrl' | 'coverFile'>>;
export type BlockPatch = Partial<Omit<DraftExercise, 'key' | 'id' | 'kind' | 'exercise'>> &
  Partial<Pick<DraftSpecial, 'notes'>>;

type State = {
  draft: PlaylistDraft;
  baseline: string;
  /** id de la rutina cargada (edición); undefined en una rutina nueva o mientras carga */
  loadedId?: string;
};

type Action =
  | { type: 'load'; draft: PlaylistDraft }
  | { type: 'setMeta'; patch: Meta }
  | { type: 'addExercises'; exercises: EditorExercise[] }
  | { type: 'addSpecial'; kind: SpecialKind }
  | { type: 'updateBlock'; key: string; patch: BlockPatch }
  | { type: 'toggleMode'; key: string }
  | { type: 'removeBlock'; key: string }
  | { type: 'reorder'; from: number; to: number }
  | { type: 'move'; key: string; delta: -1 | 1 };

function reducer(state: State, action: Action): State {
  const { draft } = state;
  const withBlocks = (blocks: PlaylistDraft['blocks']): State => ({ ...state, draft: { ...draft, blocks } });

  switch (action.type) {
    case 'load':
      return { draft: action.draft, baseline: draftSnapshot(action.draft), loadedId: action.draft.id };
    case 'setMeta':
      return { ...state, draft: { ...draft, ...action.patch } };
    case 'addExercises':
      return withBlocks([...draft.blocks, ...action.exercises.map(makeExerciseBlock)]);
    case 'addSpecial':
      return withBlocks([...draft.blocks, makeSpecialBlock(action.kind)]);
    case 'updateBlock':
      // El patch solo trae campos del tipo de bloque que lo envía
      return withBlocks(draft.blocks.map((b) => (b.key === action.key ? ({ ...b, ...action.patch } as typeof b) : b)));
    case 'toggleMode':
      return withBlocks(draft.blocks.map((b) => (b.key === action.key && b.kind === 'EXERCISE' ? toggleMode(b) : b)));
    case 'removeBlock':
      return withBlocks(draft.blocks.filter((b) => b.key !== action.key));
    case 'reorder':
      if (action.from === action.to) return state;
      return withBlocks(reorderItems(draft.blocks, action.from, action.to));
    case 'move': {
      const from = draft.blocks.findIndex((b) => b.key === action.key);
      const to = from + action.delta;
      if (from < 0 || to < 0 || to >= draft.blocks.length) return state;
      return withBlocks(reorderItems(draft.blocks, from, to));
    }
  }
}

export function usePlaylistDraft() {
  const [state, dispatch] = useReducer(reducer, undefined, (): State => {
    const draft = emptyDraft();
    return { draft, baseline: draftSnapshot(draft) };
  });

  // dispatch es estable, así que las acciones también: se pueden usar como dependencias de efectos
  const actions = useMemo(
    () => ({
      load: (draft: PlaylistDraft) => dispatch({ type: 'load', draft }),
      setMeta: (patch: Meta) => dispatch({ type: 'setMeta', patch }),
      addExercises: (exercises: EditorExercise[]) => dispatch({ type: 'addExercises', exercises }),
      addSpecial: (kind: SpecialKind) => dispatch({ type: 'addSpecial', kind }),
      updateBlock: (key: string, patch: BlockPatch) => dispatch({ type: 'updateBlock', key, patch }),
      toggleMode: (key: string) => dispatch({ type: 'toggleMode', key }),
      removeBlock: (key: string) => dispatch({ type: 'removeBlock', key }),
      reorder: (from: number, to: number) => dispatch({ type: 'reorder', from, to }),
      move: (key: string, delta: -1 | 1) => dispatch({ type: 'move', key, delta }),
    }),
    [],
  );

  return {
    ...actions,
    draft: state.draft,
    loadedId: state.loadedId,
    dirty: draftSnapshot(state.draft) !== state.baseline,
  };
}
