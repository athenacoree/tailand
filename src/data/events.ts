import { LifeEventCard, SeasonKind } from '../types/game';

export function getSeasonForMonth(monthIndex: number): {
  kind: SeasonKind;
  label: string;
  festivalNote?: string;
} {
  if (monthIndex === 3) {
    return {
      kind: 'songkran',
      label: 'Festival de Songkran',
      festivalNote: 'Año Nuevo tradicional con celebraciones de agua en cada calle.',
    };
  }
  if (monthIndex === 10) {
    return {
      kind: 'lantern',
      label: 'Loy Krathong y Yi Peng',
      festivalNote: 'Faroles de papel flotan en el cielo y en el río al anochecer.',
    };
  }
  if (monthIndex >= 5 && monthIndex <= 9) {
    return {
      kind: 'monsoon',
      label: 'Temporada de monzón',
      festivalNote: 'Chubascos tropicales breves y vegetación muy verde.',
    };
  }
  if (monthIndex === 11 || monthIndex <= 1) {
    return {
      kind: 'cool',
      label: 'Estación fresca',
      festivalNote: 'Tardes despejadas, perfectas para volar o recorrer mercados.',
    };
  }
  return {
    kind: 'sunny',
    label: 'Estación cálida',
    festivalNote: 'Cielos brillantes y mucho movimiento turístico.',
  };
}

export const LIFE_EVENTS: LifeEventCard[] = [
  {
    id: 'evt_songkran',
    title: 'Celebración de Songkran en la avenida',
    kicker: 'Tradición anual',
    description: 'Tus vecinos cierran la calle con música, cubos de agua fresca y comida compartida para dar la bienvenida al año nuevo.',
    season: 'songkran',
    choices: [
      {
        label: 'Unirte a la fiesta del barrio',
        outcomeText: 'Compartiste risas, agua bendecida y platos caseros toda la tarde.',
        baht: -250,
        sanuk: 22,
        karma: 10,
        reputation: 6,
      },
      {
        label: 'Ayudar en el puesto de té helado',
        outcomeText: 'Aprovechaste el gran flujo de visitantes para sumar un ingreso extra.',
        baht: 1450,
        energy: -14,
        sanuk: 10,
      },
    ],
  },
  {
    id: 'evt_loy_krathong',
    title: 'Noche de faroles junto al agua',
    kicker: 'Festival cultural',
    description: 'Cientos de cestas flotantes iluminan la orilla y el cielo se llena de faroles dorados en calma.',
    season: 'lantern',
    choices: [
      {
        label: 'Soltar un krathong artesanal',
        outcomeText: 'Despediste las preocupaciones del año con una sensación de paz enorme.',
        baht: -180,
        sanuk: 18,
        karma: 16,
      },
      {
        label: 'Fotografiar y compartir con turistas',
        outcomeText: 'Te agradecieron tus consejos locales con propinas generosas.',
        baht: 980,
        reputation: 8,
        sanuk: 10,
      },
    ],
  },
  {
    id: 'evt_monsoon_rush',
    title: 'Chubasco tropical al caer la tarde',
    kicker: 'Clima del día',
    description: 'La lluvia repentina refresca las calles y obliga a buscar refugio bajo los toldos del mercado.',
    season: 'monsoon',
    choices: [
      {
        label: 'Compartir paraguas con una vecina mayor',
        outcomeText: 'Te presentó a su hijo dueño de un hotel en el sur.',
        karma: 14,
        reputation: 9,
        sanuk: 8,
      },
      {
        label: 'Tomar un tazón caliente y descansar',
        outcomeText: 'Recuperaste calma y energía mientras escampaba.',
        baht: -120,
        energy: 18,
        health: 8,
      },
    ],
  },
  {
    id: 'evt_airport_upgrade',
    title: 'Invitación a la sala del aeropuerto',
    kicker: 'Oportunidad en BKK',
    description: 'Antes de embarcar, un ejecutivo de logística te pregunta si puedes coordinar pequeños envíos locales.',
    choices: [
      {
        label: 'Aceptar el encargo de prueba',
        outcomeText: 'Cerraste una entrega puntual y recibiste tu pago por PromptPay.',
        baht: 2100,
        energy: -12,
        reputation: 8,
      },
      {
        label: 'Intercambiar contacto y seguir de viaje',
        outcomeText: 'Conservaste tu energía y dejaste una excelente impresión.',
        reputation: 6,
        sanuk: 8,
      },
    ],
  },
  {
    id: 'evt_market_opportunity',
    title: 'Receta familiar viral en el mercado',
    kicker: 'Comunidad',
    description: 'Un creador de viajes probó tu recomendación favorita de Som Tum y ahora hay fila en la esquina.',
    choices: [
      {
        label: 'Promocionar el puesto del barrio',
        outcomeText: 'El barrio entero te agradece y el dueño te invita a cenar gratis.',
        karma: 10,
        reputation: 12,
        health: 6,
        sanuk: 10,
      },
      {
        label: 'Organizar entregas rápidas por comisión',
        outcomeText: 'Sumaste ganancias inmediatas durante el fin de semana.',
        baht: 1650,
        energy: -10,
        reputation: 4,
      },
    ],
  },
  {
    id: 'evt_promptpay_bonus',
    title: 'Reembolso de promoción PromptPay',
    kicker: 'Finanzas diarias',
    description: 'Tu aplicación bancaria confirma una bonificación por pagos digitales en comercios locales.',
    choices: [
      {
        label: 'Guardar el bono en tus ahorros',
        outcomeText: 'Tu saldo crece sin esfuerzo adicional.',
        baht: 1200,
        sanuk: 6,
      },
      {
        label: 'Invitar a tu círculo cercano',
        outcomeText: 'Fortaleciste lazos y subiste tu reputación social.',
        baht: 350,
        reputation: 10,
        sanuk: 14,
      },
    ],
  },
];

export function pickRandomEvent(season: SeasonKind): LifeEventCard {
  const seasonal = LIFE_EVENTS.filter((e) => e.season === season);
  if (seasonal.length > 0 && Math.random() < 0.55) {
    return seasonal[Math.floor(Math.random() * seasonal.length)];
  }
  const general = LIFE_EVENTS.filter((e) => !e.season);
  return general[Math.floor(Math.random() * general.length)] ?? LIFE_EVENTS[0];
}
