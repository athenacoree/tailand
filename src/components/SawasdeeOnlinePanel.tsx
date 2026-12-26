import { useEffect, useState } from 'react';
import { Cloud, CloudDownload, CloudUpload, FileSignature, Gavel, LogOut, X } from 'lucide-react';
import type { GameState } from '../types/game';
import { gameRest, getValidSession, readStoredSession, signInAnonymously, signInWithPassword, signOutGameAccount, signUpWithPassword, type GameAuthSession } from '../services/supabaseAuth';

interface Props {
  gameState: GameState;
  onImportSave: (rawJson: string) => boolean;
  onClose: () => void;
}
type ContractRow = { id: string; party_a: string; party_b: string; terms: Record<string, unknown>; status: string; signatures: string[]; created_at: string };
type PropertyRow = { id: string; title: string; region_id: string; contract_id: string | null; ownership: Array<{ ownerId: string; sharePercent: number }> };
type CaseRow = { id: string; party_a: string; party_b: string; contract_id: string | null; disputed_property_ids: string[]; status: string; filed_at: string };
type CaseEventRow = { id: string; case_id: string; actor_id: string | null; event_type: string; details: { text?: string } | null; created_at: string };
const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm text-slate-800 outline-none focus:border-teal-600';
const buttonClass = 'rounded-xl bg-[#0B6E69] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50';
export function SawasdeeOnlinePanel({ gameState, onImportSave, onClose }: Props) {
  const [session, setSession] = useState<GameAuthSession | null>(() => readStoredSession());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [caseEvents, setCaseEvents] = useState<CaseEventRow[]>([]);
  const [partnerId, setPartnerId] = useState('');
  const [contractShareA, setContractShareA] = useState('50');
  const [propertyTitle, setPropertyTitle] = useState('');
  const [propertyRegion, setPropertyRegion] = useState<string>(gameState.currentRegion);
  const [contractForProperty, setContractForProperty] = useState('');
  const [casePartnerId, setCasePartnerId] = useState('');
  const [caseContractId, setCaseContractId] = useState('');
  const [claimText, setClaimText] = useState('');
  const [selectedCase, setSelectedCase] = useState('');
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<string[]>([]);
  const [tab, setTab] = useState<'account' | 'property' | 'court'>('account');

  // Abrir este panel no inicia una sesión ni realiza una conexión automática.
  // La sesión local ya se lee en el inicializador del estado.

  const loadRecords = async (active: GameAuthSession) => {
    const [contractRows, propertyRows, caseRows, eventRows] = await Promise.all([
      gameRest('prenuptial_contracts?select=id,party_a,party_b,terms,status,signatures,created_at&order=created_at.desc', active),
      gameRest('player_properties?select=id,title,region_id,contract_id,ownership&order=created_at.desc', active),
      gameRest('divorce_cases?select=id,party_a,party_b,contract_id,disputed_property_ids,status,filed_at&order=filed_at.desc', active),
      gameRest('divorce_case_events?select=id,case_id,actor_id,event_type,details,created_at&order=created_at.asc', active),
    ]);
    setContracts(contractRows || []);
    setProperties(propertyRows || []);
    setCases(caseRows || []);
    setCaseEvents(eventRows || []);
  };
  useEffect(() => {
    if (!session) return;
    let alive = true;
    loadRecords(session).catch(error => { if (alive) setMessage(error.message); });
    return () => { alive = false; };
  }, [session?.user.id]);

  const withBusy = async (task: () => Promise<void>) => {
    setBusy(true); setMessage('');
    try { await task(); } catch (error) { setMessage(error instanceof Error ? error.message : 'No se pudo completar la operación.'); }
    finally { setBusy(false); }
  };
  const connectAsGuest = () => withBusy(async () => {
    const active = await getValidSession() || await signInAnonymously();
    setSession(active);
    setMessage('Conectado como invitado. Ya puedes entrar al mundo compartido.');
  });
  const authenticate = () => withBusy(async () => {
    if (!email.trim() || password.length < 8) throw new Error('Introduce un correo y una contraseña de al menos 8 caracteres.');
    if (mode === 'signup') {
      const result = await signUpWithPassword(email, password);
      if (!result.session) { setMessage('Cuenta creada. Revisa tu correo para confirmar la dirección y después inicia sesión.'); return; }
      setSession(result.session); setMessage('Cuenta creada y sesión iniciada.');
    } else {
      const next = await signInWithPassword(email, password);
      setSession(next); setMessage('Sesión iniciada correctamente.');
    }
  });
  const saveCloud = () => withBusy(async () => {
    const active = await getValidSession();
    if (!active) { setSession(null); throw new Error('La sesión expiró. Vuelve a iniciar sesión.'); }
    await gameRest('game_saves?on_conflict=player_id', active, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ player_id: active.user.id, save_data: gameState, updated_at: new Date().toISOString() }),
    });
    setSession(active); setMessage('Partida guardada en la nube.');
  });
  const restoreCloud = () => withBusy(async () => {
    const active = await getValidSession();
    if (!active) { setSession(null); throw new Error('La sesión expiró. Vuelve a iniciar sesión.'); }
    const rows = await gameRest(`game_saves?player_id=eq.${encodeURIComponent(active.user.id)}&select=save_data&limit=1`, active);
    if (!rows?.[0]?.save_data) throw new Error('Esta cuenta todavía no tiene una partida guardada.');
    if (!window.confirm('La partida local actual será reemplazada por la copia de la nube. ¿Continuar?')) return;
    if (!onImportSave(JSON.stringify(rows[0].save_data))) throw new Error('La copia de la nube no es válida.');
    setMessage('Partida restaurada desde la nube.');
  });
  const createContract = () => withBusy(async () => {
    const active = await getValidSession();
    if (!active) throw new Error('Inicia sesión primero.');
    const other = partnerId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(other)) throw new Error('Introduce el UUID válido de la otra persona.');
    if (other === active.user.id) throw new Error('No puedes crear un contrato contigo mismo.');
    const agreedShare = Number(contractShareA);
    if (!Number.isFinite(agreedShare) || agreedShare < 0 || agreedShare > 100) throw new Error('La participación de la primera parte debe estar entre 0 y 100%.');
    await gameRest('prenuptial_contracts', active, {
      method: 'POST', headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ party_a: active.user.id, party_b: other, terms: { version: 1, property_share_party_a: Number(contractShareA), property_share_party_b: 100 - Number(contractShareA), rule: 'La propiedad se distribuye según estas participaciones pactadas y no puede retirarse unilateralmente.', game_profile: gameState.profile.name }, signatures: [], status: 'draft' }),
    });
    await loadRecords(active); setMessage('Borrador de contrato creado. La otra persona debe iniciar sesión y firmarlo para activarlo.');
  });
  const signContract = (contractId: string) => withBusy(async () => {
    const active = await getValidSession();
    if (!active) throw new Error('Inicia sesión primero.');
    await gameRest('rpc/sign_prenuptial_contract', active, { method: 'POST', body: JSON.stringify({ contract_id: contractId }) });
    await loadRecords(active); setMessage('Firma registrada. El contrato se activa cuando firman ambas partes.');
  });
  const registerProperty = () => withBusy(async () => {
    const active = await getValidSession();
    if (!active) throw new Error('Inicia sesión primero.');
    if (propertyTitle.trim().length < 3) throw new Error('Escribe un nombre de propiedad de al menos 3 caracteres.');
    if (contractForProperty) {
      const agreement = contracts.find(c => c.id === contractForProperty);
      if (!agreement || agreement.status !== 'active') throw new Error('Selecciona un contrato activo.');
      const share = Number(agreement.terms?.[agreement.party_a === active.user.id ? 'property_share_party_a' : 'property_share_party_b']);
      if (!Number.isFinite(share) || share < 0 || share > 100) throw new Error('El contrato no contiene participaciones válidas.');
      await gameRest('rpc/register_prenuptial_property', active, {
        method: 'POST',
        body: JSON.stringify({ property_title: propertyTitle.trim(), property_region: propertyRegion.trim(), prenup_id: contractForProperty, creator_share: share }),
      });
      setMessage('Propiedad registrada con las participaciones pactadas en el contrato.');
    } else {
      await gameRest('player_properties', active, {
        method: 'POST', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ property_key: `home_${Date.now()}`, title: propertyTitle.trim(), region_id: propertyRegion, created_by: active.user.id, contract_id: null, ownership: [{ ownerId: active.user.id, sharePercent: 100 }] }),
      });
      setMessage('Propiedad registrada a tu nombre.');
    }
    setPropertyTitle(''); await loadRecords(active);
  });
  const fileCase = () => withBusy(async () => {
    const active = await getValidSession();
    if (!active) throw new Error('Inicia sesión primero.');
    const other = casePartnerId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(other)) throw new Error('Introduce el UUID de la otra parte.');
    const created = await gameRest('rpc/file_divorce_case', active, { method: 'POST', body: JSON.stringify({ other_party_id: other, prenup_id: caseContractId || null, property_ids: selectedPropertyIds }) });
    await loadRecords(active); setSelectedCase(created); setMessage('Disputa presentada. El expediente conserva las participaciones actuales; ninguna parte puede retirar unilateralmente la propiedad.');
  });
  const requestReview = () => withBusy(async () => {
    const active = await getValidSession();
    if (!active) throw new Error('Inicia sesión primero.');
    if (!selectedCase) throw new Error('Selecciona un expediente.');
    await gameRest('rpc/request_divorce_review', active, { method: 'POST', body: JSON.stringify({ case_id: selectedCase }) });
    await loadRecords(active); setMessage('Expediente enviado a revisión judicial. Las propiedades siguen con sus participaciones actuales.');
  });
  const submitClaim = () => withBusy(async () => {
    const active = await getValidSession();
    if (!active) throw new Error('Inicia sesión primero.');
    if (!selectedCase || claimText.trim().length < 3) throw new Error('Selecciona un caso y escribe una reclamación.');
    await gameRest('rpc/submit_divorce_claim', active, { method: 'POST', body: JSON.stringify({ case_id: selectedCase, claim_text: claimText.trim() }) });
    setClaimText(''); setMessage('Reclamación añadida al expediente.'); await loadRecords(active);
  });

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Cuenta y sistemas online">
      <section className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/60 bg-[#F7FBFA] p-4 shadow-2xl sm:p-5">
        <header className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2"><span className="rounded-xl bg-teal-100 p-2 text-teal-800"><Cloud size={18}/></span><div><h2 className="text-base font-bold text-slate-900">Cuenta y vida compartida</h2><p className="text-[11px] text-slate-500">{session ? session.user.email || session.user.id : 'Juega offline o conecta una cuenta'}</p></div></div>
          <button onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-200" aria-label="Cerrar"><X size={18}/></button>
        </header>
        <div className="mb-4 flex gap-1 rounded-xl bg-slate-200/70 p-1">
          {(['account','property','court'] as const).map(item => <button key={item} onClick={() => setTab(item)} className={`flex-1 rounded-lg px-2 py-2 text-xs font-semibold ${tab===item?'bg-white text-teal-800 shadow-sm':'text-slate-600'}`}>{item==='account'?'Cuenta y partidas':item==='property'?'Contratos y casas':'Juzgado'}</button>)}
        </div>
        {tab === 'account' && (
          <div className="space-y-3">
            {!session ? <><p className="text-sm text-slate-600">Crea una cuenta para respaldar la partida y compartir propiedades. Tu partida local sigue funcionando sin registrarte.</p><button className={`${buttonClass} w-full`} disabled={busy} onClick={connectAsGuest}>{busy?'Conectando…':'Continuar como invitado (sin cuenta)'}</button><div className="flex gap-2"><button onClick={() => setMode('login')} className={`flex-1 rounded-xl py-2 text-xs font-semibold ${mode==='login'?'bg-teal-700 text-white':'bg-slate-200 text-slate-700'}`}>Entrar</button><button onClick={() => setMode('signup')} className={`flex-1 rounded-xl py-2 text-xs font-semibold ${mode==='signup'?'bg-teal-700 text-white':'bg-slate-200 text-slate-700'}`}>Crear cuenta</button></div><input className={fieldClass} type="email" autoComplete="email" placeholder="Correo electrónico" value={email} onChange={e=>setEmail(e.target.value)}/><input className={fieldClass} type="password" autoComplete={mode==='signup'?'new-password':'current-password'} placeholder="Contraseña (mínimo 8 caracteres)" value={password} onChange={e=>setPassword(e.target.value)}/><button className={`${buttonClass} w-full`} disabled={busy} onClick={authenticate}>{busy?'Conectando…':mode==='signup'?'Crear cuenta':'Iniciar sesión'}</button></> : <><div className="rounded-2xl border border-teal-100 bg-teal-50 p-3 text-xs text-teal-900">Cuenta conectada. ID de jugador: <span className="break-all font-mono">{session.user.id}</span></div><div className="grid grid-cols-2 gap-2"><button className={buttonClass} disabled={busy} onClick={saveCloud}><CloudUpload size={14} className="mr-1 inline"/>Guardar</button><button className={buttonClass} disabled={busy} onClick={restoreCloud}><CloudDownload size={14} className="mr-1 inline"/>Restaurar</button></div><button onClick={()=>withBusy(async()=>{await signOutGameAccount();setSession(null);setMessage('Sesión cerrada. La partida local permanece guardada.');})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"><LogOut size={14} className="mr-1 inline"/>Cerrar sesión</button></>}
          </div>
        )}
        {tab === 'property' && (
          <div className="space-y-3">
            {!session ? <p className="text-sm text-slate-600">Inicia sesión para gestionar contratos y propiedades entre jugadores.</p> : <>
              <div className="rounded-2xl bg-white p-3"><h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800"><FileSignature size={16}/>Contrato prenupcial</h3><p className="mb-2 text-xs text-slate-500">El contrato solo se activa cuando ambas personas lo firman. Usa el UUID del otro jugador.</p><input className={fieldClass} placeholder="UUID de la otra persona" value={partnerId} onChange={e=>setPartnerId(e.target.value)}/><label className="mt-2 block text-xs text-slate-600">Participación de quien crea el contrato (%)<input className={`${fieldClass} mt-1`} type="number" min="0" max="100" value={contractShareA} onChange={e=>setContractShareA(e.target.value)}/><span className="mt-1 block">La otra parte tendrá {100-(Number(contractShareA)||0)}%.</span></label><button className={`${buttonClass} mt-2 w-full`} disabled={busy} onClick={createContract}>Crear borrador</button></div>
              <div className="rounded-2xl bg-white p-3"><h3 className="mb-2 text-sm font-bold text-slate-800">Registrar propiedad</h3><input className={fieldClass} placeholder="Nombre de la casa o propiedad" value={propertyTitle} onChange={e=>setPropertyTitle(e.target.value)}/><input className={`${fieldClass} mt-2`} placeholder="Región (ej. bangkok_sukhumvit)" value={propertyRegion} onChange={e=>setPropertyRegion(e.target.value)}/><select className={`${fieldClass} mt-2`} value={contractForProperty} onChange={e=>setContractForProperty(e.target.value)}><option value="">Propiedad individual (100% mía)</option>{contracts.filter(c=>c.status==='active').map(c=><option key={c.id} value={c.id}>Copropiedad · contrato {c.id.slice(0,8)}</option>)}</select>{contractForProperty && <p className="mt-2 rounded-lg bg-teal-50 p-2 text-xs text-teal-900">Participación fijada en el contrato: {Number(contracts.find(c=>c.id===contractForProperty)?.party_a===session.user.id ? contracts.find(c=>c.id===contractForProperty)?.terms?.property_share_party_a ?? 50 : contracts.find(c=>c.id===contractForProperty)?.terms?.property_share_party_b ?? 50)}% para ti. No se puede cambiar al registrar la casa.</p>}<button className={`${buttonClass} mt-2 w-full`} disabled={busy} onClick={registerProperty}>Registrar propiedad</button></div>
              <div className="space-y-2"><h3 className="text-sm font-bold text-slate-800">Mis contratos</h3>{contracts.length===0&&<p className="text-xs text-slate-500">Todavía no hay contratos visibles para esta cuenta.</p>}{contracts.map(c=><div key={c.id} className="rounded-xl border border-slate-200 bg-white p-3 text-xs"><div className="flex justify-between gap-2"><b>{c.status==='active'?'Activo':c.status==='draft'?'Borrador':c.status}</b><span className="font-mono text-slate-400">{c.id.slice(0,8)}</span></div><p className="my-1 text-slate-500">Firmas: {c.signatures.length}/2 · Parte contraria: {c.party_a===session.user.id?c.party_b:c.party_a}</p>{c.status!=='active'&&<button className={`${buttonClass} mt-1`} disabled={busy} onClick={()=>signContract(c.id)}>Firmar contrato</button>}</div>)}</div>
              <div className="space-y-2"><h3 className="text-sm font-bold text-slate-800">Propiedades registradas</h3>{properties.map(p=><div key={p.id} className="rounded-xl border border-slate-200 bg-white p-3 text-xs"><b>{p.title}</b><p className="text-slate-500">{p.region_id} · {p.ownership?.map(o=>`${o.sharePercent}%`).join(' / ')}</p></div>)}</div>
            </>}
          </div>
        )}
        {tab === 'court' && (
          <div className="space-y-3">
            {!session ? <p className="text-sm text-slate-600">Inicia sesión para presentar una disputa de propiedad.</p> : <>
              <div className="rounded-2xl bg-white p-3"><h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800"><Gavel size={16}/>Presentar disputa</h3><p className="mb-2 text-xs text-slate-500">El juzgado registra el desacuerdo y conserva la propiedad bloqueada. El expediente registra reclamaciones y conserva las participaciones existentes. La sentencia requiere revisión judicial del sistema.</p><input className={fieldClass} placeholder="UUID de la otra parte" value={casePartnerId} onChange={e=>setCasePartnerId(e.target.value)}/><select className={`${fieldClass} mt-2`} value={caseContractId} onChange={e=>setCaseContractId(e.target.value)}><option value="">Sin contrato</option>{contracts.filter(c=>c.status==='active'||c.status==='disputed').map(c=><option key={c.id} value={c.id}>{c.id.slice(0,8)} · {c.status}</option>)}</select><label className="mt-2 block text-xs font-semibold text-slate-600">Propiedades compartidas en disputa (opcional)<select multiple className={`${fieldClass} mt-1 min-h-20`} value={selectedPropertyIds} onChange={e=>setSelectedPropertyIds(Array.from(e.target.selectedOptions).map(o=>o.value))}>{properties.filter(p=>p.ownership?.length>1).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><button className={`${buttonClass} mt-2 w-full`} disabled={busy} onClick={fileCase}>Abrir expediente</button></div>
              <div className="space-y-2"><h3 className="text-sm font-bold text-slate-800">Expedientes</h3>{cases.map(c=><button key={c.id} onClick={()=>setSelectedCase(c.id)} className={`w-full rounded-xl border p-3 text-left text-xs ${selectedCase===c.id?'border-teal-500 bg-teal-50':'border-slate-200 bg-white'}`}><b>{c.status==='filed'?'Presentado':c.status}</b><p className="break-all text-slate-500">{c.id}</p></button>)}</div>
              {selectedCase && <div className="rounded-xl border border-slate-200 bg-white p-3"><h4 className="mb-2 text-xs font-bold text-slate-800">Historial del expediente</h4>{caseEvents.filter(ev=>ev.case_id===selectedCase).length===0?<p className="text-xs text-slate-500">Sin movimientos todavía.</p>:caseEvents.filter(ev=>ev.case_id===selectedCase).map(ev=><div key={ev.id} className="border-t border-slate-100 py-2 text-xs"><b>{ev.event_type==='claim_submitted'?'Reclamación':ev.event_type==='case_filed'?'Demanda presentada':ev.event_type==='review_requested'?'Enviada a revisión':ev.event_type}</b><p className="mt-1 text-slate-600">{ev.details?.text || 'Movimiento registrado en el expediente.'}</p></div>)}</div>}
              <textarea className={fieldClass} rows={3} placeholder="Escribe tu reclamación para el expediente…" value={claimText} onChange={e=>setClaimText(e.target.value)}/><button className={buttonClass} disabled={busy||!selectedCase} onClick={submitClaim}>Añadir reclamación</button>
              {selectedCase && cases.find(c=>c.id===selectedCase)?.status!=='court_review' && <button className="w-full rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900" disabled={busy||!caseEvents.some(ev=>ev.case_id===selectedCase&&ev.event_type==='claim_submitted'&&ev.actor_id===session?.user.id)||!cases.find(c=>c.id===selectedCase)||!caseEvents.some(ev=>ev.case_id===selectedCase&&ev.event_type==='claim_submitted'&&ev.actor_id!==session?.user.id)} onClick={requestReview}>Solicitar revisión judicial (requiere reclamaciones de ambas partes)</button>}
            </>}
          </div>
        )}
        {message && <p role="status" className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">{message}</p>}
        {busy && <p className="mt-2 text-center text-[11px] text-slate-500">Procesando…</p>}
        <p className="mt-4 text-[10px] leading-relaxed text-slate-400">La clave pública se utiliza solo desde el navegador. Nunca se incluye una clave secreta de Supabase en la aplicación.</p>
      </section>
    </div>
  );
}
