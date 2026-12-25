import React, { useState } from 'react';
import { Shuffle, Sparkles, User, Palette, Smile, Scissors, Eye } from 'lucide-react';
import {
  BANGS_STYLE_CATALOG,
  BEAUTY_MARK_CATALOG,
  BODY_TATTOO_CATALOG,
  BROW_STYLE_CATALOG,
  EXPRESSION_CATALOG,
  EXTENDED_HAIR_COLORS,
  EXTENDED_SKIN_TONES,
  EYE_COLOR_SWATCHES,
  EYE_STYLE_CATALOG,
  FACE_TATTOO_CATALOG,
  HAIR_STYLE_CATALOG,
  HAND_POSE_CATALOG,
  LASH_STYLE_CATALOG,
  LIP_COLOR_SWATCHES,
  MOUTH_STYLE_CATALOG,
  NOSE_STYLE_CATALOG,
  randomizeAvatar,
} from '../data/avatarCatalog';
import { CharacterAppearance, GenderOption, HairStyleId } from '../types/game';
import { GameLanguage, translate } from '../i18n';

interface AvatarStudioPanelProps {
  appearance: CharacterAppearance;
  onChange: (partial: Partial<CharacterAppearance>) => void;
  onFocusChange?: (mode: 'full' | 'face') => void;
  language?: GameLanguage;
}

type StudioTab = 'body' | 'hair' | 'face' | 'tattoos' | 'pose';

const TABS: { id: StudioTab; label: string; icon: React.ReactNode; focus: 'full' | 'face' }[] = [
  { id: 'body', label: 'Cuerpo', icon: <User className="h-3.5 w-3.5" />, focus: 'full' },
  { id: 'hair', label: 'Cabello', icon: <Scissors className="h-3.5 w-3.5" />, focus: 'face' },
  { id: 'face', label: 'Rostro', icon: <Eye className="h-3.5 w-3.5" />, focus: 'face' },
  { id: 'tattoos', label: 'Tatuajes', icon: <Palette className="h-3.5 w-3.5" />, focus: 'full' },
  { id: 'pose', label: 'Expresión', icon: <Smile className="h-3.5 w-3.5" />, focus: 'face' },
];

const GENDER_OPTIONS: { id: GenderOption; label: string }[] = [
  { id: 'female', label: 'Femenino' },
  { id: 'male', label: 'Masculino' },
  { id: 'neutral', label: 'No binario' },
];

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display?: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step = 0.01, display, onChange }) => (
  <label className="block">
    <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-600">
      <span>{label}</span>
      <span className="font-mono-num text-slate-900">{display ?? value.toFixed(2)}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#0B6E69]"
    />
  </label>
);

const SwatchRow: React.FC<{
  label: string;
  swatches: { id: string; label: string; hex: string }[];
  value: string;
  onChange: (hex: string) => void;
  language: GameLanguage;
}> = ({ label, swatches, value, onChange, language }) => (
  <div>
    <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-600">
      <span>{label}</span>
      <label className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold text-[#0B6E69]">
        <span>{translate(language, 'Color libre')}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
        />
      </label>
    </div>
    <div className="flex flex-wrap items-center gap-1.5">
      {swatches.map((s) => {
        const active = value.toLowerCase() === s.hex.toLowerCase();
        return (
          <button
            key={s.id}
            type="button"
            title={translate(language, s.label)}
            aria-label={translate(language, s.label)}
            onClick={() => onChange(s.hex)}
            className={`h-7 w-7 rounded-full transition-transform ${
              active ? 'scale-110 ring-2 ring-[#0B6E69] ring-offset-2' : 'ring-1 ring-slate-900/15'
            }`}
            style={{ backgroundColor: s.hex }}
          />
        );
      })}
    </div>
  </div>
);

export const AvatarStudioPanel: React.FC<AvatarStudioPanelProps> = ({
  appearance,
  onChange,
  onFocusChange,
  language = 'es',
}) => {
  const t = (value: string) => translate(language, value);
  const [tab, setTab] = useState<StudioTab>('body');

  const selectTab = (next: StudioTab) => {
    setTab(next);
    const meta = TABS.find((t) => t.id === next);
    if (meta && onFocusChange) onFocusChange(meta.focus);
  };

  const defaultHair: HairStyleId =
    appearance.gender === 'male'
      ? 'short_crop'
      : appearance.gender === 'female'
        ? 'long_wave'
        : 'bob';

  return (
    <div className="flex flex-col gap-3.5">
      {/* Tabs + Randomizer */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTab(t.id)}
                className={`tap-spring inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  active ? 'bg-[#0B6E69] text-white shadow-sm' : 'text-slate-700 hover:bg-white/80'
                }`}
              >
                {t.icon}
                <span>{translate(language, t.label)}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onChange(randomizeAvatar(appearance))}
          className="tap-spring inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-[11.5px] font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
        >
          <Shuffle className="h-3.5 w-3.5" />
          <span>{t('Aleatorio')}</span>
        </button>
      </div>

      {/* Body tab */}
      {tab === 'body' && (
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Silueta base')}</div>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
              {GENDER_OPTIONS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onChange({ gender: g.id })}
                  className={`tap-spring rounded-xl py-2 text-xs font-semibold ${
                    appearance.gender === g.id
                      ? 'bg-[#0B6E69] text-white'
                      : 'text-slate-700 hover:bg-white/80'
                  }`}
                >
                  {t(g.label)}
                </button>
              ))}
            </div>
          </div>

          <SwatchRow
            language={language}
            label={t('Tono de piel')}
            swatches={EXTENDED_SKIN_TONES}
            value={appearance.skinColor}
            onChange={(hex) => onChange({ skinColor: hex })}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <SliderRow
              label={t('Estatura')}
              value={appearance.heightScale ?? 1}
              min={0.86}
              max={1.16}
              display={`${Math.round((appearance.heightScale ?? 1) * 168)} cm`}
              onChange={(v) => onChange({ heightScale: v })}
            />
            <SliderRow
              label={t('Grosor del cuerpo')}
              value={appearance.bodyWidth ?? 1}
              min={0.8}
              max={1.32}
              display={`${Math.round((appearance.bodyWidth ?? 1) * 100)}%`}
              onChange={(v) => onChange({ bodyWidth: v })}
            />
            <SliderRow
              label={t('Ancho de hombros')}
              value={appearance.shoulderWidth ?? 1}
              min={0.84}
              max={1.26}
              display={`${Math.round((appearance.shoulderWidth ?? 1) * 100)}%`}
              onChange={(v) => onChange({ shoulderWidth: v })}
            />
            <SliderRow
              label={t('Caderas')}
              value={appearance.hipScale ?? 1}
              min={0.82}
              max={1.3}
              display={`${Math.round((appearance.hipScale ?? 1) * 100)}%`}
              onChange={(v) => onChange({ hipScale: v })}
            />
            <SliderRow
              label={t('Tamaño de cabeza')}
              value={appearance.headScale ?? 1}
              min={0.85}
              max={1.2}
              display={`${Math.round((appearance.headScale ?? 1) * 100)}%`}
              onChange={(v) => onChange({ headScale: v })}
            />
            <SliderRow
              label={t('Largo de piernas')}
              value={appearance.legLength ?? 1}
              min={0.88}
              max={1.15}
              display={`${Math.round((appearance.legLength ?? 1) * 100)}%`}
              onChange={(v) => onChange({ legLength: v })}
            />
            <SliderRow
              label={t('Grosor de brazos')}
              value={appearance.armThickness ?? 1}
              min={0.82}
              max={1.28}
              display={`${Math.round((appearance.armThickness ?? 1) * 100)}%`}
              onChange={(v) => onChange({ armThickness: v })}
            />
          </div>
        </div>
      )}

      {/* Hair tab ("de pelo en pelo") */}
      {tab === 'hair' && (
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Peinado principal')}</div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {HAIR_STYLE_CATALOG.map((hs) => {
                const active = (appearance.hairStyle ?? defaultHair) === hs.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => onChange({ hairStyle: hs.id })}
                    className={`tap-spring rounded-xl px-2 py-2 text-left transition-colors ${
                      active ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    <div className="text-[11px] font-semibold leading-tight">{t(hs.label)}</div>
                    <div className={`text-[9.5px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                      {hs.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Flequillo')}</div>
            <div className="flex flex-wrap gap-1.5">
              {BANGS_STYLE_CATALOG.map((b) => {
                const active = (appearance.hairBangsStyle ?? 'none') === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onChange({ hairBangsStyle: b.id })}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                      active ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          <SwatchRow
            language={language}
            label={t('Color base')}
            swatches={EXTENDED_HAIR_COLORS}
            value={appearance.hairColor}
            onChange={(hex) => onChange({ hairColor: hex })}
          />
          <SwatchRow
            language={language}
            label={t('Color de mechones / reflejos')}
            swatches={EXTENDED_HAIR_COLORS}
            value={appearance.hairHighlightColor ?? appearance.hairColor}
            onChange={(hex) => onChange({ hairHighlightColor: hex })}
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <SliderRow
              label={t('Mechones (pelo en pelo)')}
              value={appearance.hairStrandDensity ?? 4}
              min={0}
              max={12}
              step={1}
              display={`${Math.round(appearance.hairStrandDensity ?? 4)}`}
              onChange={(v) => onChange({ hairStrandDensity: v })}
            />
            <SliderRow
              label={t('Volumen')}
              value={appearance.hairVolume ?? 1}
              min={0.88}
              max={1.28}
              display={`${Math.round((appearance.hairVolume ?? 1) * 100)}%`}
              onChange={(v) => onChange({ hairVolume: v })}
            />
            <SliderRow
              label={t('Altura del cabello')}
              value={appearance.hairOffsetY ?? 0}
              min={-0.03}
              max={0.04}
              step={0.002}
              display={`${Math.round((appearance.hairOffsetY ?? 0) * 1000)} mm`}
              onChange={(v) => onChange({ hairOffsetY: v })}
            />
          </div>
        </div>
      )}

      {/* Face tab */}
      {tab === 'face' && (
        <div className="max-h-[360px] space-y-4 overflow-y-auto pr-1">
          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Estilo de ojos')}</div>
            <div className="grid grid-cols-4 gap-1.5">
              {EYE_STYLE_CATALOG.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => onChange({ eyeStyle: e.id })}
                  className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                    (appearance.eyeStyle ?? 'anime') === e.id
                      ? 'bg-[#0B6E69] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          <SwatchRow
            language={language}
            label={t('Color de iris')}
            swatches={EYE_COLOR_SWATCHES}
            value={appearance.eyeColor ?? '#593722'}
            onChange={(hex) => onChange({ eyeColor: hex })}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <SliderRow
              label={t('Tamaño ojos')}
              value={appearance.eyeSize ?? 1}
              min={0.78}
              max={1.26}
              onChange={(v) => onChange({ eyeSize: v })}
            />
            <SliderRow
              label={t('Separación ojos')}
              value={appearance.eyeSpacing ?? 0}
              min={-16}
              max={16}
              step={1}
              display={`${Math.round(appearance.eyeSpacing ?? 0)}`}
              onChange={(v) => onChange({ eyeSpacing: v })}
            />
            <SliderRow
              label={t('Altura ojos')}
              value={appearance.eyeOffsetY ?? 0}
              min={-18}
              max={18}
              step={1}
              display={`${Math.round(appearance.eyeOffsetY ?? 0)}`}
              onChange={(v) => onChange({ eyeOffsetY: v })}
            />
            <SliderRow
              label={t('Inclinación ojos')}
              value={appearance.eyeTilt ?? 0}
              min={-0.32}
              max={0.32}
              onChange={(v) => onChange({ eyeTilt: v })}
            />
            <SliderRow
              label={t('Tamaño pupila')}
              value={appearance.pupilSize ?? 1}
              min={0.65}
              max={1.35}
              onChange={(v) => onChange({ pupilSize: v })}
            />
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Pestañas')}</div>
            <div className="grid grid-cols-4 gap-1.5">
              {LASH_STYLE_CATALOG.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => onChange({ lashStyle: l.id })}
                  className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                    (appearance.lashStyle ?? (appearance.gender === 'female' ? 'wispy' : 'natural')) === l.id
                      ? 'bg-[#0B6E69] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Cejas')}</div>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {BROW_STYLE_CATALOG.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onChange({ browStyle: b.id })}
                  className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                    (appearance.browStyle ?? 'soft') === b.id
                      ? 'bg-[#0B6E69] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              <SliderRow
                label={t('Grosor cejas')}
                value={appearance.browThickness ?? 7.5}
                min={3}
                max={15}
                step={0.5}
                display={`${(appearance.browThickness ?? 7.5).toFixed(1)}`}
                onChange={(v) => onChange({ browThickness: v })}
              />
              <SliderRow
                label={t('Altura cejas')}
                value={appearance.browOffsetY ?? 0}
                min={-16}
                max={16}
                step={1}
                display={`${Math.round(appearance.browOffsetY ?? 0)}`}
                onChange={(v) => onChange({ browOffsetY: v })}
              />
              <SliderRow
                label={t('Inclinación')}
                value={appearance.browTilt ?? 0}
                min={-0.3}
                max={0.3}
                onChange={(v) => onChange({ browTilt: v })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Nariz')}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {NOSE_STYLE_CATALOG.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onChange({ noseStyle: n.id })}
                    className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                      (appearance.noseStyle ?? 'button') === n.id
                        ? 'bg-[#0B6E69] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {n.label}
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <SliderRow
                  label={t('Tamaño')}
                  value={appearance.noseSize ?? 1}
                  min={0.65}
                  max={1.45}
                  onChange={(v) => onChange({ noseSize: v })}
                />
                <SliderRow
                  label={t('Altura')}
                  value={appearance.noseOffsetY ?? 0}
                  min={-16}
                  max={16}
                  step={1}
                  display={`${Math.round(appearance.noseOffsetY ?? 0)}`}
                  onChange={(v) => onChange({ noseOffsetY: v })}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Boca y sonrisa')}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {MOUTH_STYLE_CATALOG.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ mouthStyle: m.id })}
                    className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                      (appearance.mouthStyle ?? 'smile') === m.id
                        ? 'bg-[#0B6E69] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <SliderRow
                  label={t('Tamaño')}
                  value={appearance.mouthSize ?? 1}
                  min={0.7}
                  max={1.4}
                  onChange={(v) => onChange({ mouthSize: v })}
                />
                <SliderRow
                  label={t('Altura')}
                  value={appearance.mouthOffsetY ?? 0}
                  min={-14}
                  max={16}
                  step={1}
                  display={`${Math.round(appearance.mouthOffsetY ?? 0)}`}
                  onChange={(v) => onChange({ mouthOffsetY: v })}
                />
              </div>
            </div>
          </div>

          <SwatchRow
            language={language}
            label={t('Color de labios')}
            swatches={LIP_COLOR_SWATCHES}
            value={appearance.lipColor ?? '#DE6C76'}
            onChange={(hex) => onChange({ lipColor: hex })}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <SliderRow
              label={t('Rubor en mejillas')}
              value={appearance.blushIntensity ?? 0.52}
              min={0}
              max={1}
              display={`${Math.round((appearance.blushIntensity ?? 0.52) * 100)}%`}
              onChange={(v) => onChange({ blushIntensity: v })}
            />
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => onChange({ freckles: !appearance.freckles })}
                className={`w-full rounded-xl py-2 text-[11.5px] font-semibold ${
                  appearance.freckles
                    ? 'bg-[#0B6E69] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {appearance.freckles ? 'Pecas: Sí' : 'Pecas: No'}
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Lunar')}</div>
            <div className="grid grid-cols-4 gap-1.5">
              {BEAUTY_MARK_CATALOG.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => onChange({ beautyMark: bm.id })}
                  className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                    (appearance.beautyMark ?? 'none') === bm.id
                      ? 'bg-[#0B6E69] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {bm.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tattoos tab */}
      {tab === 'tattoos' && (
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Tatuaje facial')}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {FACE_TATTOO_CATALOG.map((ft) => (
                <button
                  key={ft.id}
                  type="button"
                  onClick={() => onChange({ faceTattoo: ft.id })}
                  className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                    (appearance.faceTattoo ?? 'none') === ft.id
                      ? 'bg-[#0B6E69] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {ft.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">{t('Tatuaje corporal')}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {BODY_TATTOO_CATALOG.map((bt) => (
                <button
                  key={bt.id}
                  type="button"
                  onClick={() => onChange({ bodyTattoo: bt.id })}
                  className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                    (appearance.bodyTattoo ?? 'none') === bt.id
                      ? 'bg-[#0B6E69] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {bt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2.5 text-[11.5px] font-medium text-slate-700 ring-1 ring-slate-200">
              <span>{t('Color de tinta')}</span>
              <input
                type="color"
                value={appearance.tattooColor ?? '#1E293B'}
                onChange={(e) => onChange({ tattooColor: e.target.value })}
                className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </label>
            <SliderRow
              label={t('Intensidad de tinta')}
              value={appearance.tattooOpacity ?? 0.78}
              min={0.2}
              max={1}
              display={`${Math.round((appearance.tattooOpacity ?? 0.78) * 100)}%`}
              onChange={(v) => onChange({ tattooOpacity: v })}
            />
          </div>
        </div>
      )}

      {/* Expressions & Kawaii Hand Poses tab */}
      {tab === 'pose' && (
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-[#0B6E69]" />
              <span>{t('Expresión facial (guiños y caras kawaii)')}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {EXPRESSION_CATALOG.map((ex) => {
                const active = (appearance.expression ?? 'normal') === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onChange({ expression: ex.id })}
                    className={`tap-spring flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold ${
                      active ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span className="text-base leading-none">{ex.emoji}</span>
                    <span>{t(ex.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-600">
              Pose de mano (vista previa y selfies)
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {HAND_POSE_CATALOG.map((hp) => {
                const active = (appearance.handPose ?? 'none') === hp.id;
                return (
                  <button
                    key={hp.id}
                    type="button"
                    onClick={() => onChange({ handPose: hp.id })}
                    className={`tap-spring flex flex-col items-center gap-0.5 rounded-xl py-2 text-[10.5px] font-semibold ${
                      active ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span className="text-base leading-none">{hp.emoji}</span>
                    <span>{t(hp.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
