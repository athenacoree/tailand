import React, { useState } from 'react';
import { BUSINESSES, DEGREES, JOBS } from '../data/catalog';
import { getRegionById } from '../data/regions';
import { SHORT_COURSES } from '../data/worldMeta';
import { formatBaht } from '../hooks/useGameStore';
import { GameState } from '../types/game';

interface CareerViewProps {
  state: GameState;
  initialTab?: 'jobs' | 'study' | 'business';
  onSelectJob: (jobId: string) => void;
  onWorkShift: () => void;
  onEnrollDegree: (degreeId: string) => void;
  onStudySession: () => void;
  onTakeCourse: (courseId: string) => void;
  onBuyBusiness: (bizId: string) => void;
}

type CareerTab = 'jobs' | 'study' | 'business';

export const CareerView: React.FC<CareerViewProps> = ({
  state,
  initialTab = 'jobs',
  onSelectJob,
  onWorkShift,
  onEnrollDegree,
  onStudySession,
  onTakeCourse,
  onBuyBusiness,
}) => {
  const [tab, setTab] = useState<CareerTab>(initialTab);
  const region = getRegionById(state.currentRegion);
  const activeDegree = DEGREES.find((d) => d.id === state.studyingDegreeId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Carrera y negocios
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Multiplica tus ingresos con formación universitaria y negocios propios.
          </p>
        </div>

        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl bg-white/65 p-1 ring-1 ring-slate-900/5">
          {[
            { id: 'jobs', label: 'Empleos' },
            { id: 'study', label: 'Universidad' },
            { id: 'business', label: 'Negocios' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as CareerTab)}
              className={`tap-spring min-h-[38px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#0B6E69] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'jobs' && (
        <div className="grid gap-4 md:grid-cols-2">
          {JOBS.map((job) => {
            const isCurrent = state.currentJobId === job.id;
            const degreeOk =
              !job.requiredDegreeId || state.completedDegrees.includes(job.requiredDegreeId);
            const repOk = !job.requiredReputation || state.stats.reputation >= job.requiredReputation;
            const permitOk = !job.requiresWorkPermit || state.profile.hasWorkPermit;
            const unlocked = degreeOk && repOk && permitOk;
            const adjustedPay = Math.round(job.dailyPay * region.incomeMultiplier);

            const reqParts: string[] = [];
            if (!degreeOk) {
              const degName = DEGREES.find((d) => d.id === job.requiredDegreeId)?.title ?? 'Título';
              reqParts.push(`Requiere: ${degName}`);
            }
            if (!repOk) reqParts.push(`Reputación ${job.requiredReputation}`);
            if (!permitOk) reqParts.push('Permiso laboral en Aeropuerto');

            return (
              <div
                key={job.id}
                className="surface-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    {job.sector} · {job.locationHint}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{job.title}</h3>
                  <div className="font-mono-num mt-2 text-lg font-bold text-[#0B6E69]">
                    {formatBaht(adjustedPay)}{' '}
                    <span className="text-xs font-normal text-slate-500">/ turno</span>
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500">
                    -{job.energyCost} energía · +{job.reputationGain} reputación
                  </div>
                  {reqParts.length > 0 && (
                    <div className="mt-2 text-xs font-medium text-amber-800">
                      {reqParts.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex gap-2">
                  {isCurrent ? (
                    <button
                      type="button"
                      onClick={onWorkShift}
                      className="tap-spring h-11 flex-1 rounded-2xl bg-[#0B6E69] text-xs font-semibold text-white hover:bg-[#095955]"
                    >
                      Trabajar ahora
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectJob(job.id)}
                      className={`tap-spring h-11 flex-1 rounded-2xl text-xs font-semibold ${
                        unlocked
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {unlocked ? 'Postularse' : 'Bloqueado'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'study' && (
        <div className="space-y-4">
          {activeDegree && (
            <div className="surface-card rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#0B6E69] font-medium">En curso</div>
                  <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                    {activeDegree.title}
                  </h3>
                  <p className="font-mono-num text-xs text-slate-600">
                    Progreso: {state.studyProgressDays} de {activeDegree.daysRequired} sesiones
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStudySession}
                  className="tap-spring h-11 rounded-2xl bg-[#0B6E69] px-5 text-xs font-semibold text-white hover:bg-[#095955]"
                >
                  Estudiar sesión
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {DEGREES.map((deg) => {
              const completed = state.completedDegrees.includes(deg.id);
              const studying = state.studyingDegreeId === deg.id;
              return (
                <div
                  key={deg.id}
                  className="surface-card flex flex-col justify-between rounded-3xl p-5"
                >
                  <div>
                    <div className="text-xs text-slate-500">{deg.institution}</div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">{deg.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-600">{deg.unlocksHint}</p>
                    <div className="font-mono-num mt-3 text-xs text-slate-500">
                      {deg.daysRequired} sesiones · Matrícula {formatBaht(deg.tuition)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={completed || studying}
                    onClick={() => onEnrollDegree(deg.id)}
                    className={`tap-spring mt-4 h-11 w-full rounded-2xl text-xs font-semibold ${
                      completed
                        ? 'bg-emerald-50 text-emerald-800'
                        : studying
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-[#0B6E69] text-white hover:bg-[#095955]'
                    }`}
                  >
                    {completed ? 'Título obtenido' : studying ? 'Estudiando' : `Matricularse · ${formatBaht(deg.tuition)}`}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="pt-2">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">
              Cursos rápidos y talleres certificados
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SHORT_COURSES.map((course) => {
                const done = state.completedCourseIds.includes(course.id);
                return (
                  <div
                    key={course.id}
                    className="surface-card flex flex-col justify-between rounded-3xl p-4"
                  >
                    <div>
                      <div className="text-xs text-slate-500">{course.institution}</div>
                      <h4 className="mt-1 text-sm font-semibold text-slate-900">{course.title}</h4>
                      <div className="mt-1.5 text-xs font-medium text-[#0B6E69]">
                        {course.perkLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={done}
                      onClick={() => onTakeCourse(course.id)}
                      className={`tap-spring mt-3.5 h-10 w-full rounded-2xl text-xs font-semibold ${
                        done
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-[#0B6E69] text-white hover:bg-[#095955]'
                      }`}
                    >
                      {done ? 'Completado' : `Tomar curso · ${formatBaht(course.cost)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'business' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {BUSINESSES.map((biz) => {
            const owned = state.ownedBusinessIds.includes(biz.id);
            return (
              <div
                key={biz.id}
                className="surface-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    {biz.category} · {biz.districtHint}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{biz.name}</h3>
                  <div className="font-mono-num mt-3 text-lg font-bold text-[#0B6E69]">
                    +{formatBaht(biz.dailyIncome)}{' '}
                    <span className="text-xs font-normal text-slate-500">/ día</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    +{biz.reputationGain} reputación al abrir
                  </div>
                </div>
                <button
                  type="button"
                  disabled={owned}
                  onClick={() => onBuyBusiness(biz.id)}
                  className={`tap-spring mt-4 h-11 w-full rounded-2xl text-xs font-semibold ${
                    owned
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-[#0B6E69] text-white hover:bg-[#095955]'
                  }`}
                >
                  {owned ? 'Operando diariamente' : `Abrir negocio · ${formatBaht(biz.cost)}`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
