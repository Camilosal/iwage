import { useEffect, useMemo, useState } from 'react';
import { useFetchClient } from '@strapi/strapi/admin';

type Property = { documentId: string; titulo: string; slug: string; estado: string; publicado: boolean; ubicacion_municipio?: string; tipo_gestion?: string; tipo_alojamiento?: string; modelo_alianza?: string; capa_secundaria?: string; dias_uso_propietario_mes?: number; area_hectareas?: number; prospecto_referencia?: string; prospecto_detalle?: { interes_capa_secundaria?: string | null; restricciones_propietario?: string[]; capacidades_predio?: string[]; origen_datos?: string; estado_revision?: string } };
type Intention = { documentId: string; slug: string; nombre_huesped: string; descripcion_corta: string; senales_clave: string[]; orden: number };
type Aptitude = { documentId?: string; intencion: Intention; aptitud: number; es_principal: boolean; es_secundaria: boolean; estado_verificacion: string; verificada_por?: string; verificada_en?: string; notas?: string };
type Signal = { documentId: string; slug: string; nombre: string; tipo: string; unidad?: string; intenciones_relevantes: string[] };
type Measurement = { documentId?: string; senal: Signal; estado: string; valor_numero?: number; valor_booleano?: boolean; valor_texto?: string; evidencia_url?: string; evidencia?: { url?: string; name?: string }; medida_en?: string; medida_por?: string; observaciones?: string };
type OwnerRule = { documentId: string; tipo: string; permitido: boolean; valor?: unknown; activa: boolean; detalle_publico?: string; nota_interna?: string };
type Sheet = { property: Property; intentions: Intention[]; aptitudes: Aptitude[]; measurements: Measurement[]; checklist: Signal[]; rules: OwnerRule[] };
type Recommendation = { documentId: string; texto: string; estado: string; propiedad: string; intencion: string; zona_origen: string; busquedas_origen: number; aptitud_actual: number; aptitud_potencial: number; senales_pendientes: string[]; generada_en: string };
type Dashboard = { periodoDias: number; umbralRecomendacion: number; busquedas: number; porIntencion: Array<{ slug: string; nombre: string; busquedas: number }>; porZona: Array<{ zona: string; busquedas: number }>; activos: { total: number; publicados: number }; recomendaciones: Recommendation[] };

const API = '/alojamientos-operacion';
const verde = '#2D5A27';
const estados: Record<string, string> = { hipotesis: 'Hipótesis', pendiente: 'Pendiente', verificada: 'Verificada', desactualizada: 'Desactualizada', certificada: 'Certificada', no_aplica: 'No aplica' };
const ruleLabels: Record<string, string> = { eventos: 'Eventos', mascotas: 'Mascotas', grupo_max: 'Tamaño máximo del grupo', ruido_hasta_hora: 'Horario de ruido', estadia_min_noches: 'Estadía mínima', menores: 'Menores de edad', fumar: 'Fumar', fogatas: 'Fogatas', drones: 'Drones', visitantes_externos: 'Visitantes externos', residuos: 'Manejo de residuos', deposito_danos: 'Depósito / daños' };
const capaLabels: Record<string, string> = { si: 'Sí, quiere conversar la posibilidad', no: 'No por ahora', conversar: 'Quiere conocer las condiciones' };

const buttonStyle = (primary = false) => ({ border: `1px solid ${primary ? verde : '#dcdce4'}`, borderRadius: 8, background: primary ? verde : '#fff', color: primary ? '#fff' : '#32324d', cursor: 'pointer', padding: '9px 13px', fontWeight: 600 as const });
const inputStyle = { width: '100%', border: '1px solid #dcdce4', borderRadius: 8, background: '#fff', padding: '9px 10px', color: '#32324d' };
const cardStyle = { background: '#fff', border: '1px solid #eaeae7', borderRadius: 12, padding: 16, marginBottom: 14 };

function numberValue(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default function App() {
  const { get, post } = useFetchClient();
  const [tab, setTab] = useState<'verificacion' | 'demanda'>('verificacion');
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [values, setValues] = useState<Record<string, { number?: string; boolean?: string; text?: string; evidenceUrl?: string; file?: File; note?: string }>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [ruleType, setRuleType] = useState('eventos');
  const [rulePermitted, setRulePermitted] = useState(false);
  const [ruleValue, setRuleValue] = useState('');
  const [ruleNote, setRuleNote] = useState('');

  const loadProperties = async () => {
    const { data } = await get(`${API}/properties`);
    setProperties(data.data || []);
    if (!selectedId && data.data?.[0]?.documentId) setSelectedId(data.data[0].documentId);
  };
  const loadSheet = async (documentId = selectedId) => {
    if (!documentId) return;
    const { data } = await get(`${API}/properties/${encodeURIComponent(documentId)}`);
    setSheet(data.data);
    setValues({});
  };
  const loadDashboard = async () => {
    const { data } = await get(`${API}/dashboard`);
    setDashboard(data.data);
  };

  useEffect(() => { loadProperties().catch((error) => setMessage(error.message || 'No fue posible cargar los alojamientos.')); }, []);
  useEffect(() => { if (selectedId) loadSheet(selectedId).catch((error) => setMessage(error.message || 'No fue posible cargar la ficha.')); }, [selectedId]);
  useEffect(() => { if (tab === 'demanda') loadDashboard().catch((error) => setMessage(error.message || 'No fue posible cargar la demanda.')); }, [tab]);

  const measurementBySlug = useMemo(() => new Map((sheet?.measurements || []).map((item) => [item.senal.slug, item])), [sheet]);
  const assignedIntentions = useMemo(() => {
    const set = new Set((sheet?.aptitudes || []).filter((item) => item.es_principal || item.es_secundaria || item.aptitud > 0).map((item) => item.intencion.slug));
    return (sheet?.intentions || []).filter((item) => set.has(item.slug));
  }, [sheet]);
  const checklist = useMemo(() => {
    const assignedSlugs = new Set(assignedIntentions.flatMap((item) => item.senales_clave || []));
    return (sheet?.checklist || []).filter((item) => assignedSlugs.has(item.slug));
  }, [sheet, assignedIntentions]);

  const saveIntention = async (intention: Intention, patch: Partial<Aptitude>, verified = false) => {
    if (!sheet) return;
    setBusy(true); setMessage('');
    try {
      await post(`${API}/properties/${encodeURIComponent(sheet.property.documentId)}/intentions`, { intentionDocumentId: intention.documentId, ...patch, ...(verified ? { estado_verificacion: 'verificada' } : {}) });
      setMessage(verified ? 'Aptitud verificada; quedó registrada la persona y fecha.' : 'Aptitud guardada.');
      await loadSheet();
    } catch (error: any) { setMessage(error?.response?.data?.error?.message || error.message || 'No se pudo guardar la aptitud.'); }
    finally { setBusy(false); }
  };

  const saveMeasurement = async (signal: Signal, certify = false) => {
    if (!sheet) return;
    const input = values[signal.slug] || {};
    setBusy(true); setMessage('');
    try {
      let evidenceDocumentId: string | undefined;
      if (input.file) {
        const form = new FormData();
        form.append('files', input.file);
        const upload = await post('/upload', form);
        evidenceDocumentId = upload.data?.[0]?.documentId;
        if (!evidenceDocumentId) throw new Error('El archivo se cargó, pero Strapi no devolvió su identificador. Revisa la biblioteca de medios.');
      }
      const payload: Record<string, unknown> = {
        signalDocumentId: signal.documentId,
        evidencia_url: input.evidenceUrl?.trim() || undefined,
        evidenceDocumentId,
        observaciones: input.note?.trim() || undefined,
        certificar: certify,
      };
      if (signal.tipo === 'numerico') payload.valor_numero = input.number === undefined || input.number === '' ? undefined : Number(input.number);
      if (signal.tipo === 'booleano') payload.valor_booleano = input.boolean === undefined || input.boolean === '' ? undefined : input.boolean === 'true';
      if (signal.tipo === 'enum') payload.valor_texto = input.text?.trim() || undefined;
      await post(`${API}/properties/${encodeURIComponent(sheet.property.documentId)}/signals`, payload);
      setMessage(certify ? 'Señal certificada con respaldo.' : 'Medición guardada como pendiente.');
      await loadSheet();
    } catch (error: any) { setMessage(error?.response?.data?.error?.message || error.message || 'No se pudo guardar la señal.'); }
    finally { setBusy(false); }
  };

  const saveRule = async () => {
    if (!sheet) return;
    setBusy(true); setMessage('');
    try {
      let value: unknown = undefined;
      if (ruleValue.trim()) {
        try { value = JSON.parse(ruleValue); } catch { value = ruleValue.trim(); }
      }
      await post(`${API}/properties/${encodeURIComponent(sheet.property.documentId)}/rules`, { tipo: ruleType, permitido: rulePermitted, valor: value, nota_interna: ruleNote.trim() || undefined });
      setMessage('Regla guardada.'); setRuleValue(''); setRuleNote(''); await loadSheet();
    } catch (error: any) { setMessage(error?.response?.data?.error?.message || error.message || 'No se pudo guardar la regla.'); }
    finally { setBusy(false); }
  };

  const setRecommendationState = async (documentId: string, estado: string) => {
    setBusy(true); setMessage('');
    try { await post(`${API}/recommendations/${encodeURIComponent(documentId)}/state`, { estado }); setMessage('Oportunidad actualizada.'); await loadDashboard(); }
    catch (error: any) { setMessage(error?.response?.data?.error?.message || error.message || 'No se pudo actualizar la oportunidad.'); }
    finally { setBusy(false); }
  };

  const generateNow = async () => {
    setBusy(true); setMessage('');
    try { const { data } = await post(`${API}/recommendations/generate`, {}); setMessage(`Revisión terminada: ${data.data.created} oportunidades nuevas.`); await loadDashboard(); }
    catch (error: any) { setMessage(error?.response?.data?.error?.message || error.message || 'No se pudo generar el análisis.'); }
    finally { setBusy(false); }
  };

  const printChecklist = () => {
    document.body.classList.add('iwage-checklist-print');
    window.print();
    window.setTimeout(() => document.body.classList.remove('iwage-checklist-print'), 500);
  };

  return (
    <main style={{ padding: '32px clamp(16px, 3vw, 36px)', color: '#32324d', maxWidth: 1440, margin: '0 auto' }}>
      <style>{`@media print { body.iwage-checklist-print * { visibility:hidden!important } body.iwage-checklist-print .iwage-checklist-print-area, body.iwage-checklist-print .iwage-checklist-print-area * { visibility:visible!important } body.iwage-checklist-print .iwage-checklist-print-area { position:absolute!important; left:0!important; top:0!important; width:100%!important; border:0!important } body.iwage-checklist-print .print-heading { display:block!important } .iwage-no-print { display:none!important } }`}</style>
      <header className="iwage-no-print" style={{ display: 'flex', gap: 16, justifyContent: 'space-between', alignItems: 'end', flexWrap: 'wrap', marginBottom: 24 }}>
        <div><p style={{ color: verde, fontWeight: 700, fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', margin: 0 }}>Iwagé · Alojamientos</p><h1 style={{ fontSize: 28, margin: '6px 0' }}>Verificación y oportunidades</h1><p style={{ margin: 0, color: '#666687' }}>Registra lo observado en el predio y revisa qué busca la gente en cada zona.</p></div>
        <div style={{ display: 'flex', gap: 8 }}><button style={buttonStyle(tab === 'verificacion')} onClick={() => setTab('verificacion')}>Fichas de aptitud</button><button style={buttonStyle(tab === 'demanda')} onClick={() => setTab('demanda')}>Demanda y oportunidades</button></div>
      </header>
      {message && <p role="status" style={{ ...cardStyle, borderColor: '#d6e8d3', background: '#f5faf3' }}>{message}</p>}

      {tab === 'verificacion' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 0.8fr) minmax(0, 2fr)', gap: 20, alignItems: 'start' }}>
          <aside className="iwage-no-print" style={cardStyle}>
            <h2 style={{ fontSize: 17, marginTop: 0 }}>Alojamientos</h2>
            {!properties.length && <p style={{ color: '#666687' }}>Aún no hay alojamientos en el CMS. Crea la ficha en Alojamientos y vuelve aquí.</p>}
            <div style={{ display: 'grid', gap: 8 }}>
              {properties.map((property) => <button key={property.documentId} onClick={() => setSelectedId(property.documentId)} style={{ textAlign: 'left', border: `1px solid ${property.documentId === selectedId ? verde : '#eaeae7'}`, background: property.documentId === selectedId ? '#f4f8f2' : '#fff', borderRadius: 9, padding: 12, cursor: 'pointer', color: '#32324d' }}><strong style={{ display: 'block' }}>{property.titulo}</strong><span style={{ color: '#666687', fontSize: 12 }}>{property.ubicacion_municipio || 'Zona pendiente'} · {property.estado === 'prospecto' ? 'Prospecto · pendiente de visita' : property.publicado ? 'Publicado' : 'Borrador'}</span></button>)}
            </div>
          </aside>
          {!sheet ? <section style={cardStyle}><p>Selecciona un alojamiento para revisar su ficha.</p></section> : (
            <section>
              <div className="iwage-no-print" style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 16, flexWrap: 'wrap' }}>
                <div><p style={{ color: verde, textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: 11, fontWeight: 700, margin: '0 0 6px' }}>Ficha de aptitud</p><h2 style={{ margin: '0 0 4px', fontSize: 22 }}>{sheet.property.titulo}</h2><p style={{ color: '#666687', margin: 0 }}>{sheet.property.ubicacion_municipio || 'Ubicación por completar'} · {sheet.property.slug}</p></div>
                <button onClick={printChecklist} style={buttonStyle()}>Imprimir checklist</button>
              </div>

              {sheet.property.estado === 'prospecto' && <section style={{ ...cardStyle, borderColor: '#d7c49a', background: '#fcf8ef' }}>
                <h3 style={{ margin: '0 0 6px' }}>Prospecto · declaraciones pendientes de visita</h3>
                <p style={{ color: '#666687', fontSize: 13, margin: '0 0 12px' }}>La información siguiente fue declarada en el formulario. No está verificada y no publica ni habilita reservas para el predio.</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, fontSize: 13 }}>
                  <div><strong>Objetivo de gestión</strong><div>{sheet.property.tipo_gestion || 'Por definir'}</div></div>
                  <div><strong>Área aproximada</strong><div>{sheet.property.area_hectareas ? `${sheet.property.area_hectareas} ha` : 'Pendiente'}</div></div>
                  <div><strong>Uso del propietario</strong><div>{sheet.property.dias_uso_propietario_mes == null ? 'Pendiente' : `${sheet.property.dias_uso_propietario_mes} días al mes`}</div></div>
                  <div><strong>Interés en capa secundaria</strong><div>{capaLabels[sheet.property.prospecto_detalle?.interes_capa_secundaria || ''] || 'Sin respuesta'}</div></div>
                  <div><strong>Capacidades declaradas</strong><div>{sheet.property.prospecto_detalle?.capacidades_predio?.join(', ') || 'Sin datos'}</div></div>
                  <div><strong>Restricciones declaradas</strong><div>{sheet.property.prospecto_detalle?.restricciones_propietario?.join(', ') || 'Sin restricciones declaradas'}</div></div>
                </div>
                <p style={{ color: '#666687', fontSize: 12, margin: '12px 0 0' }}>Las aptitudes calculadas desde estas capacidades son hipótesis preliminares. Confírmalas o corrígelas durante la visita.</p>
              </section>}

              <div className="iwage-no-print" style={cardStyle}>
                <h3 style={{ marginTop: 0 }}>Aptitud por intención</h3>
                <p style={{ color: '#666687', fontSize: 13 }}>La aptitud documenta para quién sirve mejor este alojamiento. “Verificada” registra a la persona del equipo y la fecha; la publicación también requiere señales clave certificadas.</p>
                <div style={{ display: 'grid', gap: 12 }}>
                  {sheet.intentions.map((intention) => {
                    const aptitude = sheet.aptitudes.find((item) => item.intencion.slug === intention.slug);
                    const level = aptitude?.aptitud ?? 0;
                    return <div key={intention.documentId} style={{ display: 'grid', gridTemplateColumns: 'minmax(150px, 1.5fr) 90px 130px 100px 100px', gap: 8, alignItems: 'center', borderTop: '1px solid #eee', paddingTop: 10 }}>
                      <div><strong>{intention.nombre_huesped}</strong><div style={{ fontSize: 12, color: '#666687' }}>{intention.descripcion_corta}</div></div>
                      <label style={{ fontSize: 12 }}>Aptitud<select aria-label={`Aptitud ${intention.nombre_huesped}`} value={level} onChange={(event) => saveIntention(intention, { aptitud: Number(event.target.value), es_principal: aptitude?.es_principal || false, es_secundaria: aptitude?.es_secundaria || false, estado_verificacion: aptitude?.estado_verificacion || 'hipotesis' })} style={{ ...inputStyle, padding: 6 }} disabled={busy}><option value={0}>0/3</option><option value={1}>1/3</option><option value={2}>2/3</option><option value={3}>3/3</option></select></label>
                      <label style={{ fontSize: 12 }}>Vínculo<select aria-label={`Vínculo ${intention.nombre_huesped}`} value={aptitude?.es_principal ? 'principal' : aptitude?.es_secundaria ? 'secundaria' : 'ninguno'} onChange={(event) => saveIntention(intention, { aptitud: level, es_principal: event.target.value === 'principal', es_secundaria: event.target.value === 'secundaria', estado_verificacion: aptitude?.estado_verificacion || 'hipotesis' })} style={{ ...inputStyle, padding: 6 }} disabled={busy}><option value="ninguno">No asignada</option><option value="principal">Principal</option><option value="secundaria">Secundaria</option></select></label>
                      <span style={{ fontSize: 12, color: '#666687' }}>{estados[aptitude?.estado_verificacion || 'hipotesis']}</span>
                      <button style={buttonStyle()} disabled={busy} onClick={() => saveIntention(intention, { aptitud: level, es_principal: aptitude?.es_principal || false, es_secundaria: aptitude?.es_secundaria || false }, true)}>Verificar</button>
                    </div>;
                  })}
                </div>
              </div>

              <section className="iwage-checklist-print-area" style={cardStyle}>
                <div className="iwage-no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><div><h3 style={{ margin: '0 0 4px' }}>Checklist de visita</h3><p style={{ color: '#666687', fontSize: 13, margin: 0 }}>Señales clave de las intenciones asignadas a este alojamiento.</p></div><button className="iwage-no-print" style={buttonStyle()} onClick={printChecklist}>Preparar para imprimir</button></div>
                <div style={{ display: 'none' }} className="print-heading"><h1>Checklist de visita · {sheet.property.titulo}</h1><p>{sheet.property.ubicacion_municipio || 'Ubicación por completar'} · Generada {new Date().toLocaleDateString('es-CO')}</p></div>
                {!checklist.length ? <p style={{ color: '#666687' }}>Asigna una intención principal o secundaria para generar su lista de señales de visita.</p> : <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                  {checklist.map((signal) => {
                    const current = measurementBySlug.get(signal.slug);
                    const input = values[signal.slug] || {};
                    const displayValue = current?.valor_numero ?? (current?.valor_booleano === undefined ? current?.valor_texto : current.valor_booleano ? 'Sí' : 'No');
                    return <div key={signal.documentId} style={{ borderTop: '1px solid #eee', paddingTop: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}><div><strong>{signal.nombre}</strong><span style={{ color: '#666687', fontSize: 12 }}> {signal.unidad ? `(${signal.unidad})` : ''}</span></div><span style={{ color: current?.estado === 'certificada' ? verde : '#777', fontSize: 12 }}>{estados[current?.estado || 'pendiente']}{displayValue !== undefined ? ` · ${displayValue}` : ''}</span></div>
                      <div className="iwage-no-print" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                        {signal.tipo === 'numerico' && <input aria-label={`Valor ${signal.nombre}`} type="number" step="any" value={input.number ?? (current?.valor_numero !== undefined ? String(current.valor_numero) : '')} onChange={(event) => setValues((old) => ({ ...old, [signal.slug]: { ...old[signal.slug], number: event.target.value } }))} placeholder="Medición" style={inputStyle} />}
                        {signal.tipo === 'booleano' && <select aria-label={`Valor ${signal.nombre}`} value={input.boolean ?? (current?.valor_booleano === undefined ? '' : String(current.valor_booleano))} onChange={(event) => setValues((old) => ({ ...old, [signal.slug]: { ...old[signal.slug], boolean: event.target.value } }))} style={inputStyle}><option value="">Selecciona</option><option value="true">Sí</option><option value="false">No</option></select>}
                        {signal.tipo === 'enum' && <input aria-label={`Valor ${signal.nombre}`} value={input.text ?? current?.valor_texto ?? ''} onChange={(event) => setValues((old) => ({ ...old, [signal.slug]: { ...old[signal.slug], text: event.target.value } }))} placeholder="Valor observado" style={inputStyle} />}
                        <input aria-label={`URL evidencia ${signal.nombre}`} type="url" value={input.evidenceUrl ?? current?.evidencia_url ?? ''} onChange={(event) => setValues((old) => ({ ...old, [signal.slug]: { ...old[signal.slug], evidenceUrl: event.target.value } }))} placeholder="URL HTTPS de evidencia" style={inputStyle} />
                        <input aria-label={`Archivo evidencia ${signal.nombre}`} type="file" accept="image/*,.pdf" onChange={(event) => setValues((old) => ({ ...old, [signal.slug]: { ...old[signal.slug], file: event.target.files?.[0] } }))} style={{ ...inputStyle, padding: 6 }} />
                        <input aria-label={`Nota ${signal.nombre}`} value={input.note ?? ''} onChange={(event) => setValues((old) => ({ ...old, [signal.slug]: { ...old[signal.slug], note: event.target.value } }))} placeholder="Observación interna" style={inputStyle} />
                        <button disabled={busy} onClick={() => saveMeasurement(signal, false)} style={buttonStyle()}>Guardar pendiente</button>
                        <button disabled={busy} onClick={() => saveMeasurement(signal, true)} style={buttonStyle(true)}>Certificar señal</button>
                      </div>
                      {current?.medida_en && <p className="iwage-no-print" style={{ fontSize: 11, color: '#666687', margin: '5px 0 0' }}>Última medición: {new Date(current.medida_en).toLocaleDateString('es-CO')} · {current.medida_por || 'Autor no registrado'}</p>}
                    </div>;
                  })}
                </div>}
              </section>

              <section className="iwage-no-print" style={cardStyle}>
                <h3 style={{ marginTop: 0 }}>Reglas del propietario</h3>
                <div style={{ display: 'grid', gap: 7, marginBottom: 14 }}>
                  {!sheet.rules.length && <p style={{ color: '#666687' }}>Todavía no hay reglas registradas.</p>}
                  {sheet.rules.map((rule) => <div key={rule.documentId} style={{ borderTop: '1px solid #eee', paddingTop: 8 }}><strong>{ruleLabels[rule.tipo] || rule.tipo}</strong> · {rule.permitido ? 'Permitido' : 'No permitido'}{rule.valor !== undefined ? ` · ${typeof rule.valor === 'string' ? rule.valor : JSON.stringify(rule.valor)}` : ''}{!rule.activa && ' · Inactiva'}</div>)}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
                  <select value={ruleType} onChange={(event) => setRuleType(event.target.value)} style={inputStyle}>{Object.entries(ruleLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
                  <select value={String(rulePermitted)} onChange={(event) => setRulePermitted(event.target.value === 'true')} style={inputStyle}><option value="false">No permitido</option><option value="true">Permitido</option></select>
                  <input value={ruleValue} onChange={(event) => setRuleValue(event.target.value)} placeholder="Límite/valor opcional" style={inputStyle} />
                  <input value={ruleNote} onChange={(event) => setRuleNote(event.target.value)} placeholder="Nota interna" style={inputStyle} />
                  <button disabled={busy} onClick={saveRule} style={buttonStyle(true)}>Guardar regla</button>
                </div>
              </section>
            </section>
          )}
        </div>
      )}

      {tab === 'demanda' && (
        <div>
          <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><div><h2 style={{ margin: '0 0 4px' }}>Demanda anónima · últimos {dashboard?.periodoDias || 90} días</h2><p style={{ margin: 0, color: '#666687' }}>Se cuentan búsquedas por zona e intención; no se muestran IP, sesiones ni datos de contacto.</p></div><button disabled={busy} onClick={generateNow} style={buttonStyle(true)}>Revisar oportunidades ahora</button></div>
          {!dashboard ? <p>Cargando resumen…</p> : <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12 }}>
              {[['Búsquedas', dashboard.busquedas], ['Alojamientos', dashboard.activos.total], ['Publicados', dashboard.activos.publicados], ['Umbral semanal', `${dashboard.umbralRecomendacion} por zona`]].map(([label, value]) => <div key={String(label)} style={cardStyle}><div style={{ fontSize: 12, color: '#666687' }}>{label}</div><strong style={{ display: 'block', fontSize: 22, marginTop: 4 }}>{value}</strong></div>)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 14 }}>
              <section style={cardStyle}><h3 style={{ marginTop: 0 }}>Por intención</h3>{dashboard.porIntencion.length ? dashboard.porIntencion.map((item) => <p key={item.slug} style={{ borderTop: '1px solid #eee', paddingTop: 8 }}><strong>{item.nombre}</strong><span style={{ float: 'right' }}>{item.busquedas}</span></p>) : <p style={{ color: '#666687' }}>Aún no hay búsquedas registradas.</p>}</section>
              <section style={cardStyle}><h3 style={{ marginTop: 0 }}>Por zona</h3>{dashboard.porZona.length ? dashboard.porZona.map((item) => <p key={item.zona} style={{ borderTop: '1px solid #eee', paddingTop: 8 }}><strong>{item.zona}</strong><span style={{ float: 'right' }}>{item.busquedas}</span></p>) : <p style={{ color: '#666687' }}>Aún no hay zonas registradas.</p>}</section>
            </div>
            <section style={cardStyle}><h3 style={{ marginTop: 0 }}>Oportunidades para conversar</h3>
              {!dashboard.recomendaciones.length && <p style={{ color: '#666687' }}>No hay recomendaciones todavía. El sistema solo las genera al alcanzar el umbral de demanda y con una aptitud verificada.</p>}
              <div style={{ display: 'grid', gap: 10 }}>{dashboard.recomendaciones.map((item) => <article key={item.documentId} style={{ border: '1px solid #eaeae7', borderRadius: 9, padding: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><strong>{item.propiedad} · {item.intencion}</strong><span style={{ color: '#666687', fontSize: 12 }}>{estados[item.estado] || item.estado}</span></div><p>{item.texto}</p><p style={{ fontSize: 12, color: '#666687' }}>{item.busquedas_origen} búsquedas en {item.zona_origen} · Aptitud {item.aptitud_actual}/3 → {item.aptitud_potencial}/3 · Pendientes: {item.senales_pendientes.join(', ') || 'revisión de mejora'}</p>
                {['nueva', 'vista'].includes(item.estado) && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button disabled={busy} style={buttonStyle()} onClick={() => setRecommendationState(item.documentId, 'aceptada')}>Aceptar</button><button disabled={busy} style={buttonStyle()} onClick={() => setRecommendationState(item.documentId, 'descartada')}>Descartar</button><button disabled={busy} style={buttonStyle(true)} onClick={() => setRecommendationState(item.documentId, 'cotizacion_solicitada')}>Solicitar cotización</button></div>}
              </article>)}</div>
            </section>
          </>}
        </div>
      )}
    </main>
  );
}
