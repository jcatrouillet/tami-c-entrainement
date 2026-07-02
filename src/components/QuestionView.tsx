import type { AnswerState, Choice, Question } from '../types';
import GridSVG from './visuals/GridSVG';
import CubeSVG from './visuals/CubeSVG';
import CodingGrid from './visuals/CodingGrid';
import SolidSVG from './visuals/SolidSVG';
import NetSVG from './visuals/NetSVG';
import DecoCube from './visuals/DecoCube';
import DecoSequence from './visuals/DecoSequence';
import { letter } from '../generators/common';

interface Props {
  question: Question;
  answer?: AnswerState;
  onSelect: (choiceId: string) => void;
  reveal: boolean; // affiche la correction
  disabled?: boolean;
}

export default function QuestionView({ question, answer, onSelect, reveal, disabled }: Props) {
  const selected = answer?.selected ?? [];
  const hasVisualChoices = question.choices.some((c) => c.visual);
  // damiers étirés : on élargit les cartes (et réduit le nombre de colonnes) pour garder
  // la même taille de cases que la grille d'origine.
  const hasStretchedGrid = question.choices.some((c) => c.visual?.kind === 'grid' && c.visual.stretch);
  const monoText = question.type === 'attention' || question.type === 'codage';

  function choiceState(c: Choice): 'correct' | 'wrong' | 'selected' | 'idle' {
    const isSel = selected.includes(c.id);
    if (reveal) {
      if (question.correct.includes(c.id)) return 'correct';
      if (isSel) return 'wrong';
      return 'idle';
    }
    return isSel ? 'selected' : 'idle';
  }

  return (
    <div className="space-y-5">
      {/* Énoncé */}
      <div className="space-y-4">
        <p className="text-lg font-semibold leading-snug">{question.promptText}</p>

        {question.promptVisual?.kind === 'grid' && (
          <div className="flex justify-center">
            <GridSVG cells={question.promptVisual.cells} stretch={question.promptVisual.stretch} className="h-40 w-40 sm:h-48 sm:w-48" />
          </div>
        )}
        {question.promptVisual?.kind === 'deco-sequence' && (
          <DecoSequence data={question.promptVisual} />
        )}
        {question.promptVisual?.kind === 'solid' && (
          <div className="flex justify-center">
            <SolidSVG data={question.promptVisual} className="h-44 w-56 sm:h-52 sm:w-72" />
          </div>
        )}
        {question.promptVisual?.kind === 'net' && (
          <div className="flex justify-center">
            <NetSVG data={question.promptVisual} className="h-36 w-48 sm:h-40 sm:w-56" />
          </div>
        )}

        {question.reference?.kind === 'coding-grid' && (
          <div className="card p-3">
            <CodingGrid
              entries={question.reference.entries}
              highlight={reveal ? extractWord(question.promptText) : undefined}
            />
          </div>
        )}
      </div>

      {/* Propositions */}
      <div
        className={
          hasStretchedGrid
            ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'
            : hasVisualChoices
              ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5'
              : 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'
        }
      >
        {question.choices.map((c, i) => {
          const st = choiceState(c);
          const base =
            'relative flex items-center gap-3 rounded-xl border p-3 text-left transition active:scale-[0.99]';
          const tone =
            st === 'correct'
              ? 'border-emerald-500 bg-emerald-500/15'
              : st === 'wrong'
                ? 'border-rose-500 bg-rose-500/15'
                : st === 'selected'
                  ? 'border-olive-400 bg-olive-500/20 ring-1 ring-olive-400'
                  : 'border-olive-900/70 bg-ink-900/40 hover:border-olive-700 hover:bg-olive-900/30';
          return (
            <button
              key={c.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(c.id)}
              className={`${base} ${tone} ${hasVisualChoices ? 'flex-col items-stretch' : ''}`}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-800 text-xs font-bold text-olive-200">
                {letter(i)}
              </span>
              {c.visual?.kind === 'grid' && (
                <GridSVG
                  cells={c.visual.cells}
                  stretch={c.visual.stretch}
                  className={
                    c.visual.stretch
                      ? 'mx-auto h-40 w-[240px] sm:h-48 sm:w-[288px]'
                      : 'mx-auto h-24 w-24 sm:h-28 sm:w-28'
                  }
                />
              )}
              {c.visual?.kind === 'cube' && (
                <CubeSVG cube={c.visual} className="mx-auto h-24 w-24 sm:h-28 sm:w-28" />
              )}
              {c.visual?.kind === 'deco-cube' && (
                <DecoCube cube={c.visual} className="mx-auto h-24 w-24 sm:h-28 sm:w-28" />
              )}
              {c.text && (
                <span className={`flex-1 ${monoText ? 'font-mono tracking-wider' : ''} text-[15px]`}>
                  {c.text}
                </span>
              )}
              {st === 'correct' && <span className="absolute right-2 top-2 text-emerald-400">✓</span>}
              {st === 'wrong' && <span className="absolute right-2 top-2 text-rose-400">✗</span>}
            </button>
          );
        })}
      </div>

      {/* Explication (correction) */}
      {reveal && (
        <div className="card animate-fade-in border-olive-700/60 p-4 text-sm text-sand-100">
          <span className="font-semibold text-olive-200">Explication — </span>
          {question.explanation}
        </div>
      )}
    </div>
  );
}

// Extrait le mot entre guillemets « … » de l'énoncé du codage (pour surligner la grille).
function extractWord(prompt: string): string | undefined {
  const m = prompt.match(/«\s*(.+?)\s*»/);
  return m?.[1];
}
