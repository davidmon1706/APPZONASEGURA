export type IdiomaCodigo = 'es' | 'en' | 'pt' | 'fr';

export const IDIOMAS: { code: IdiomaCodigo; label: string }[] = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
  { code: 'pt', label: 'Português' },
  { code: 'fr', label: 'Français' }
];

export const FRASES_ES: string[] = [
  'Necesito ayuda, por favor.',
  'Por favor, llame a la policía.',
  'Me robaron el celular.',
  'Necesito un médico.',
  'Estoy perdido. ¿Me ayuda a llegar a esta dirección?',
  'No hablo español. ¿Alguien habla inglés?'
];

export const PRECIOS_PLUS = {
  pase7: 4.99,
  pase30: 9.99,
  anual: 29.99
};

export interface TextosIdioma {
  locale: string;
  search: string;
  tabs: { mapa: string; sos: string; guia: string; plus: string };
  locate: string;
  rojo: string;
  amarillo: string;
  verde: string;
  sin_datos: string;
  about: string;
  close: string;
  population: string;
  crime: string;
  cases: string;
  rate: string;
  national: string;
  timesNationalPrefix: string;
  timesNationalSuffix: string;
  timesCityPrefix: string;
  timesCitySuffix: (ciudad: string) => string;
  mainRisk: string;
  night: (pct: number) => string;
  topBarrios: string;
  lowConfidence: string;
  reasonHomicidioAlto: string;
  periodLabel: string;
  periodConnector: string;
  source: string;
  youAreIn: string;
  locating: string;
  trackingActive: string;
  plusBeta: string;
  zoomHint: (ciudad: string) => string;
  crimes: {
    homicidio: string;
    secuestro: string;
    lesiones: string;
    hurto_personas: string;
  };
  sosTitle: string;
  call123: string;
  call123Sub: string;
  share: string;
  shareSub: string;
  shared: string;
  shareCopied: string;
  geoError: string;
  geoDeniedError: string;
  geoHttpsError: string;
  checkin: string;
  checkinSub: string;
  phrasesTitle: string;
  phrasesSub: string;
  phrases: string[] | null;
  guideTitle: string;
  guideSub: string;
  scams: [string, string][];
  plusTitle: string;
  plusFeatures: string[];
  pass7: string;
  pass30: string;
  year: string;
  best: string;
  soon: string;
  hostCta: string;
  hostSub: string;
  disclaimer: string;
  streetReportsTitle: string;
  streetSafe: string;
  streetUnsafe: string;
  reportTitle: string;
  reportPlaceholder: string;
  reportSubmit: string;
  reportSaving: string;
  reportErrors: { firebase: string; login: string; save: string };
  calcTitle: string;
  calcIntro: string;
  calcSteps: string[];
  calcImportant: string;
  reportPointHere: string;
  auth: {
    accountBtn: string;
    accountLabel: string;
    title: string;
    subtitle: string;
    googleBtn: string;
    orEmail: string;
    tabLogin: string;
    tabSignup: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submitLogin: string;
    submitSignup: string;
    forgotPassword: string;
    resetSent: string;
    signedInAs: string;
    providerGoogle: string;
    providerEmail: string;
    signOut: string;
    missingConfig: string;
    errors: {
      notConfigured: string;
      invalidEmail: string;
      wrongCredentials: string;
      emailInUse: string;
      weakPassword: string;
      tooManyRequests: string;
      network: string;
      popupClosed: string;
      unauthorizedDomain: string;
      providerDisabled: string;
      unsupportedEnvironment: string;
      firebaseConfiguration: string;
      accountExistsDifferentProvider: string;
      generic: string;
    };
  };
}

export const TEXTOS_TRANQUI: Record<IdiomaCodigo, TextosIdioma> = {
  es: {
    locale: 'es-CO',
    search: 'Buscar ciudad, localidad, comuna o calle…',
    tabs: { mapa: 'Mapa', sos: 'SOS', guia: 'Guía', plus: 'Plus' },
    locate: '¿Dónde estoy?',
    locating: 'Ubicando…',
    trackingActive: 'Ubicación en vivo',
    rojo: 'Riesgo alto',
    amarillo: 'Precaución',
    verde: 'Riesgo menor',
    sin_datos: 'Sin datos',
    about: '¿Cómo se calcula?',
    close: 'Cerrar',
    population: 'Población',
    crime: 'Delitos',
    cases: 'Casos',
    rate: 'por 100 mil',
    national: 'Colombia',
    timesNationalPrefix: 'Índice de delitos:',
    timesNationalSuffix: 'el promedio de Colombia.',
    timesCityPrefix: 'Índice:',
    timesCitySuffix: (ciudad) => `el promedio de ${ciudad}.`,
    mainRisk: 'Riesgo principal',
    night: (pct) => `${pct} % de estos delitos ocurre de noche (6 p. m. – 6 a. m.).`,
    topBarrios: 'Barrios con más denuncias',
    lowConfidence: 'Población pequeña: pocas denuncias cambian mucho las cifras. Toma esta calificación con cautela.',
    reasonHomicidioAlto: 'Tasa de homicidio superior a 40 por 100 mil.',
    periodLabel: 'Periodo de datos',
    periodConnector: 'a',
    source: 'Fuente: Policía Nacional vía datos.gov.co, DANE.',
    youAreIn: 'Estás en o cerca de',
    plusBeta: 'Plus · gratis en beta',
    zoomHint: (ciudad) => `Acércate a ${ciudad} para ver el detalle por zona`,
    crimes: {
      homicidio: 'Homicidio',
      secuestro: 'Secuestro',
      lesiones: 'Lesiones personales',
      hurto_personas: 'Hurto a personas'
    },
    sosTitle: '¿Necesitas ayuda?',
    call123: 'Llamar al 123',
    call123Sub: 'Línea de emergencias de Colombia: policía, ambulancia y bomberos.',
    share: 'Compartir mi ubicación',
    shareSub: 'Envía un enlace de tu ubicación a quien quieras.',
    shared: 'Ubicación compartida.',
    shareCopied: 'Enlace copiado. Pégalo en WhatsApp o en un mensaje.',
    geoError: 'No pudimos obtener tu ubicación. Revisa el permiso de ubicación.',
    geoDeniedError: 'Permiso de ubicación denegado. Actívalo en los ajustes de tu navegador o celular.',
    geoHttpsError: 'El navegador bloqueó el GPS porque la página no usa HTTPS. Ábrela con HTTPS, localhost o en la app móvil.',
    checkin: 'Avísame si no llego',
    checkinSub: 'Llega con Tranqui Plus: si no confirmas a tiempo, avisamos a tu contacto.',
    phrasesTitle: 'Frases para pedir ayuda',
    phrasesSub: 'Toca ▶ y la app las dice en voz alta.',
    phrases: null,
    guideTitle: 'Guía anti-estafas',
    guideSub: 'Lo que más les pasa a los viajeros en Colombia y cómo evitarlo.',
    scams: [
      ['Bebidas o volantes de extraños', 'No aceptes bebidas, cigarrillos ni papeles de desconocidos, y no descuides tu vaso. Hay casos de drogas como la escopolamina.'],
      ['Citas por aplicaciones', 'La primera vez, encuéntrate en un lugar público y concurrido, avisa a alguien dónde estás y no lleves a la persona a tu alojamiento.'],
      ['Taxis tomados en la calle', 'De noche pide el taxi por aplicación o por teléfono. Evita subirte a uno que te ofrecen en la calle.'],
      ['Falsos policías', 'La policía no te pide revisar tu dinero ni tus tarjetas. Si dudas, pide ir a la estación (CAI) más cercana.'],
      ['Robo de celular', 'No uses el celular en la orilla de la calle ni en multitudes; en moto lo arrebatan rápido. Entra a una tienda para usarlo.'],
      ['Cajeros y cambio de dólares', 'Usa cajeros dentro de bancos o centros comerciales y de día. Cambia dinero solo en casas de cambio.']
    ],
    plusTitle: 'Viaja con todo Tranqui',
    plusFeatures: [
      'Detalle por localidad y comuna en Bogotá y Bucaramanga',
      'Alertas al entrar a una zona roja',
      'Rutas seguras a pie y modo sin internet',
      '“Avísame si no llego”'
    ],
    pass7: 'Pase 7 días',
    pass30: 'Pase 30 días',
    year: 'Anual',
    best: 'El más elegido',
    soon: 'Muy pronto. Durante la beta, el detalle de Bogotá y Bucaramanga es gratis.',
    hostCta: '¿Tienes un hostal, hotel o Airbnb?',
    hostSub: 'Tus huéspedes pueden recibir Plus gratis con tu QR de bienvenida.',
    disclaimer: 'Tranqui es una guía basada en datos oficiales; no garantiza la seguridad de ningún lugar.',
    streetReportsTitle: 'Reportes en calles',
    streetSafe: 'Zona Segura',
    streetUnsafe: 'Zona Insegura',
    reportTitle: 'Reportar esta ubicación',
    reportPlaceholder: 'Escribe tu comentario sobre esta zona...',
    reportSubmit: 'Publicar reporte en el mapa',
    reportSaving: 'Guardando reporte…',
    reportErrors: {
      firebase: 'Conecta Firebase para activar los reportes compartidos.',
      login: 'Inicia sesión para asociar este reporte con tu cuenta.',
      save: 'No se pudo guardar el reporte. Revisa tu conexión e inténtalo de nuevo.'
    },
    calcTitle: 'Cómo se calculan los colores',
    calcIntro: 'Usamos denuncias oficiales de la Policía Nacional publicadas en datos.gov.co y proyecciones de población del DANE.',
    calcSteps: [
      'Para cada municipio calculamos la tasa por 100.000 habitantes.',
      'Los municipios pequeños se ajustan hacia el promedio nacional, para que un solo caso no los pinte de rojo.',
      'Cada delito se pondera por gravedad: homicidio ×10, secuestro ×4, hurto ×3, lesiones ×2.',
      'En Bogotá y Bucaramanga, cada localidad o comuna se compara con el promedio de su ciudad.'
    ],
    calcImportant: 'Importante: esto es una guía informativa, no una garantía. Muchos delitos no se denuncian.',
    reportPointHere: 'Reportar este punto en la calle',
    auth: {
      accountBtn: 'Entrar',
      accountLabel: 'Cuenta de usuario',
      title: 'Tu cuenta en Tranqui',
      subtitle: 'Inicia sesión con Google o crea una cuenta con tu correo.',
      googleBtn: 'Continuar con Google',
      orEmail: 'o con tu correo',
      tabLogin: 'Iniciar sesión',
      tabSignup: 'Crear cuenta',
      nameLabel: 'Nombre',
      namePlaceholder: 'Tu nombre',
      emailLabel: 'Correo electrónico',
      emailPlaceholder: 'nombre@correo.com',
      passwordLabel: 'Contraseña',
      passwordPlaceholder: 'Mínimo 6 caracteres',
      submitLogin: 'Entrar con correo',
      submitSignup: 'Crear cuenta',
      forgotPassword: '¿Olvidaste tu contraseña?',
      resetSent: 'Te enviamos un enlace a tu correo para restablecer la contraseña.',
      signedInAs: 'Sesión iniciada',
      providerGoogle: 'Cuenta de Google',
      providerEmail: 'Correo y contraseña',
      signOut: 'Cerrar sesión',
      missingConfig: 'Falta conectar tu proyecto de Firebase en firebase.config.ts para activar el acceso real.',
      errors: {
        notConfigured: 'Configura primero tus credenciales de Firebase en firebase.config.ts.',
        invalidEmail: 'El correo no tiene un formato válido.',
        wrongCredentials: 'Correo o contraseña incorrectos.',
        emailInUse: 'Ya existe una cuenta registrada con este correo.',
        weakPassword: 'La contraseña debe tener al menos 6 caracteres.',
        tooManyRequests: 'Demasiados intentos seguidos. Espera un momento e intenta de nuevo.',
        network: 'Error de red. Verifica tu conexión a internet.',
        popupClosed: 'Se cerró la ventana de Google antes de completar el inicio de sesión.',
        unauthorizedDomain: 'Este dominio aún no está autorizado en Firebase Authentication.',
        providerDisabled: 'El acceso con Google está desactivado en Firebase Authentication. Activa el proveedor Google en Firebase Console.',
        unsupportedEnvironment: 'Este navegador o entorno no admite la ventana de acceso. Abre la app en un navegador web actualizado e intenta de nuevo.',
        firebaseConfiguration: 'La configuración de Google Sign-In en Firebase no está completa. Revisa el proveedor Google y su configuración OAuth.',
        accountExistsDifferentProvider: 'Ya existe una cuenta con este correo usando otro método de acceso. Entra con ese método primero.',
        generic: 'No se pudo completar. Revisa que Google esté habilitado en Firebase y que el dominio de la app esté autorizado.'
      }
    }
  },
  en: {
    locale: 'en-US',
    search: 'Search a city, district or street…',
    tabs: { mapa: 'Map', sos: 'SOS', guia: 'Guide', plus: 'Plus' },
    locate: 'Where am I?',
    locating: 'Locating…',
    trackingActive: 'Live location',
    rojo: 'High risk',
    amarillo: 'Caution',
    verde: 'Lower risk',
    sin_datos: 'No data',
    about: 'How is this calculated?',
    close: 'Close',
    population: 'Population',
    crime: 'Crime',
    cases: 'Cases',
    rate: 'per 100k',
    national: 'Colombia',
    timesNationalPrefix: 'Crime index:',
    timesNationalSuffix: 'the Colombian average.',
    timesCityPrefix: 'Index:',
    timesCitySuffix: (ciudad) => `the ${ciudad} average.`,
    mainRisk: 'Main risk',
    night: (pct) => `${pct}% of these crimes happen at night (6 pm – 6 am).`,
    topBarrios: 'Neighborhoods with the most reports',
    lowConfidence: 'Small population: a few reports can swing the figures a lot. Take this rating with caution.',
    reasonHomicidioAlto: 'Homicide rate above 40 per 100k.',
    periodLabel: 'Data period',
    periodConnector: 'to',
    source: 'Source: Colombian National Police via datos.gov.co, DANE.',
    youAreIn: 'You are in or near',
    plusBeta: 'Plus · free during beta',
    zoomHint: (ciudad) => `Zoom into ${ciudad} to see each area`,
    crimes: {
      homicidio: 'Homicide',
      secuestro: 'Kidnapping',
      lesiones: 'Assault',
      hurto_personas: 'Robbery / theft'
    },
    sosTitle: 'Need help?',
    call123: 'Call 123',
    call123Sub: "Colombia's emergency line: police, ambulance and fire.",
    share: 'Share my location',
    shareSub: 'Send a link with your location to anyone.',
    shared: 'Location shared.',
    shareCopied: 'Link copied. Paste it into WhatsApp or a message.',
    geoError: 'We could not get your location. Check that location permission is enabled.',
    geoDeniedError: 'Location permission denied. Enable it in your browser or phone settings.',
    geoHttpsError: 'The browser blocked GPS because this page is not using HTTPS. Open it over HTTPS, localhost, or in the mobile app.',
    checkin: 'Check on me',
    checkinSub: "Coming with Tranqui Plus: if you don't confirm in time, we alert your contact.",
    phrasesTitle: 'Phrases in Spanish',
    phrasesSub: 'Tap ▶ and the app says them out loud.',
    phrases: [
      'I need help, please.',
      'Please call the police.',
      'My phone was stolen.',
      'I need a doctor.',
      "I'm lost. Can you help me get to this address?",
      "I don't speak Spanish. Does anyone speak English?"
    ],
    guideTitle: 'Scam guide',
    guideSub: 'What happens most often to travelers in Colombia, and how to avoid it.',
    scams: [
      ['Drinks or flyers from strangers', "Don't accept drinks, cigarettes or papers from strangers, and never leave your drink unattended. Drugs such as scopolamine have been used."],
      ['Dating apps', "On a first meeting, choose a busy public place, tell someone where you are, and don't bring the person to your lodging."],
      ['Taxis hailed on the street', 'At night, book taxis through an app or by phone. Avoid getting into one offered to you on the street.'],
      ['Fake police', "Police won't ask to inspect your cash or cards. If in doubt, ask to go to the nearest police station (CAI)."],
      ['Phone snatching', "Don't use your phone at the curb or in crowds; thieves on motorbikes grab it fast. Step into a shop to use it."],
      ['ATMs and money exchange', 'Use ATMs inside banks or malls, in daylight. Exchange money only at official exchange offices.']
    ],
    plusTitle: 'Travel with all of Tranqui',
    plusFeatures: [
      'District and neighborhood detail in Bogotá and Bucaramanga',
      'Alerts when entering a red zone',
      'Safe walking routes and offline mode',
      '“Check on me”'
    ],
    pass7: '7-day pass',
    pass30: '30-day pass',
    year: 'Yearly',
    best: 'Most popular',
    soon: 'Coming soon. During the beta, Bogotá and Bucaramanga detail is free.',
    hostCta: 'Do you run a hostel, hotel or Airbnb?',
    hostSub: 'Your guests can get Plus for free with your welcome QR.',
    disclaimer: 'Tranqui is a guide based on official data; it does not guarantee the safety of any place.',
    streetReportsTitle: 'Street reports',
    streetSafe: 'Safe Zone',
    streetUnsafe: 'Unsafe Zone',
    reportTitle: 'Report this location',
    reportPlaceholder: 'Write your comment about this area...',
    reportSubmit: 'Publish report on map',
    reportSaving: 'Saving report…',
    reportErrors: {
      firebase: 'Connect Firebase to enable shared reports.',
      login: 'Sign in to link this report to your account.',
      save: 'The report could not be saved. Check your connection and try again.'
    },
    calcTitle: 'How the colors are calculated',
    calcIntro: 'We use official crime reports from the Colombian National Police published on datos.gov.co and DANE population data.',
    calcSteps: [
      'For each town we compute the rate per 100,000 residents.',
      'Small towns are adjusted toward the national average, so one single case does not turn them red.',
      'Each crime is weighted by severity: homicide ×10, kidnapping ×4, robbery ×3, assault ×2.',
      'In Bogotá and Bucaramanga, each district is compared with its city average.'
    ],
    calcImportant: 'Important: this is a guide, not a guarantee. Many crimes are never reported.',
    reportPointHere: 'Report this street spot',
    auth: {
      accountBtn: 'Sign in',
      accountLabel: 'User account',
      title: 'Your Tranqui account',
      subtitle: 'Sign in with Google or create an account with email.',
      googleBtn: 'Continue with Google',
      orEmail: 'or with email',
      tabLogin: 'Sign in',
      tabSignup: 'Create account',
      nameLabel: 'Name',
      namePlaceholder: 'Your name',
      emailLabel: 'Email',
      emailPlaceholder: 'name@email.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'At least 6 characters',
      submitLogin: 'Sign in with email',
      submitSignup: 'Create account',
      forgotPassword: 'Forgot your password?',
      resetSent: 'We sent a password reset link to your email.',
      signedInAs: 'Signed in',
      providerGoogle: 'Google account',
      providerEmail: 'Email & password',
      signOut: 'Sign out',
      missingConfig: 'Add your Firebase Web config in firebase.config.ts to enable live sign-in.',
      errors: {
        notConfigured: 'Add your Firebase credentials in firebase.config.ts first.',
        invalidEmail: 'Please enter a valid email address.',
        wrongCredentials: 'Incorrect email or password.',
        emailInUse: 'An account with this email already exists.',
        weakPassword: 'Password must be at least 6 characters.',
        tooManyRequests: 'Too many attempts. Please wait a moment and try again.',
        network: 'Network error. Check your internet connection.',
        popupClosed: 'Google sign-in window was closed before finishing.',
        unauthorizedDomain: 'This domain is not authorized in Firebase Authentication yet.',
        providerDisabled: 'Google sign-in is disabled in Firebase Authentication. Enable the Google provider in Firebase Console.',
        unsupportedEnvironment: 'This browser or environment does not support the sign-in window. Open the app in an up-to-date web browser and try again.',
        firebaseConfiguration: 'Google Sign-In is not fully configured in Firebase. Check the Google provider and its OAuth settings.',
        accountExistsDifferentProvider: 'An account with this email already uses another sign-in method. Sign in with that method first.',
        generic: 'Sign-in failed. Check that Google is enabled in Firebase and the app domain is authorized.'
      }
    }
  },
  pt: {
    locale: 'pt-BR',
    search: 'Buscar cidade, localidade ou rua…',
    tabs: { mapa: 'Mapa', sos: 'SOS', guia: 'Guia', plus: 'Plus' },
    locate: 'Onde estou?',
    locating: 'Localizando…',
    trackingActive: 'Localização ao vivo',
    rojo: 'Risco alto',
    amarillo: 'Atenção',
    verde: 'Risco menor',
    sin_datos: 'Sem dados',
    about: 'Como é calculado?',
    close: 'Fechar',
    population: 'População',
    crime: 'Crimes',
    cases: 'Casos',
    rate: 'por 100 mil',
    national: 'Colômbia',
    timesNationalPrefix: 'Índice de crimes:',
    timesNationalSuffix: 'a média da Colômbia.',
    timesCityPrefix: 'Índice:',
    timesCitySuffix: (ciudad) => `a média de ${ciudad}.`,
    mainRisk: 'Risco principal',
    night: (pct) => `${pct}% desses crimes acontecem à noite (18h – 6h).`,
    topBarrios: 'Bairros com mais denúncias',
    lowConfidence: 'População pequena: poucas denúncias mudam muito os números. Use esta classificação com cautela.',
    reasonHomicidioAlto: 'Taxa de homicídios acima de 40 por 100 mil.',
    periodLabel: 'Período dos dados',
    periodConnector: 'a',
    source: 'Fonte: Polícia Nacional da Colômbia via datos.gov.co, DANE.',
    youAreIn: 'Você está em ou perto de',
    plusBeta: 'Plus · grátis no beta',
    zoomHint: (ciudad) => `Aproxime em ${ciudad} para ver cada zona`,
    crimes: {
      homicidio: 'Homicídio',
      secuestro: 'Sequestro',
      lesiones: 'Agressão',
      hurto_personas: 'Roubo / furto'
    },
    sosTitle: 'Precisa de ajuda?',
    call123: 'Ligar para 123',
    call123Sub: 'Linha de emergência da Colômbia: polícia, ambulância e bombeiros.',
    share: 'Compartilhar minha localização',
    shareSub: 'Envie um link com sua localização para quem quiser.',
    shared: 'Localização compartilhada.',
    shareCopied: 'Link copiado. Cole no WhatsApp ou em uma mensagem.',
    geoError: 'Não foi possível obter sua localização. Verifique a permissão de localização.',
    geoDeniedError: 'Permissão de localização negada. Ative-a nas configurações do navegador ou celular.',
    geoHttpsError: 'O navegador bloqueou o GPS porque esta página não usa HTTPS. Abra por HTTPS, localhost ou no app móvel.',
    checkin: 'Me avise se eu não chegar',
    checkinSub: 'Em breve no Tranqui Plus: se você não confirmar a tempo, avisamos seu contato.',
    phrasesTitle: 'Frases em espanhol',
    phrasesSub: 'Toque ▶ e o app fala em voz alta.',
    phrases: [
      'Preciso de ajuda, por favor.',
      'Por favor, chame a polícia.',
      'Roubaram meu celular.',
      'Preciso de um médico.',
      'Estou perdido. Pode me ajudar a chegar a este endereço?',
      'Não falo espanhol. Alguém fala inglês?'
    ],
    guideTitle: 'Guia contra golpes',
    guideSub: 'O que mais acontece com viajantes na Colômbia e como evitar.',
    scams: [
      ['Bebidas ou panfletos de estranhos', 'Não aceite bebidas, cigarros ou papéis de desconhecidos e não deixe seu copo sozinho. Há casos com drogas como a escopolamina.'],
      ['Encontros por aplicativo', 'No primeiro encontro, escolha um lugar público e movimentado, avise alguém onde você está e não leve a pessoa à sua hospedagem.'],
      ['Táxis pegos na rua', 'À noite, peça táxi por aplicativo ou telefone. Evite entrar em um que oferecem na rua.'],
      ['Falsos policiais', 'A polícia não pede para revisar seu dinheiro ou cartões. Na dúvida, peça para ir ao posto policial (CAI) mais próximo.'],
      ['Roubo de celular', 'Não use o celular na beira da calçada nem em multidões; em motos, levam rápido. Entre em uma loja para usá-lo.'],
      ['Caixas eletrônicos e câmbio', 'Use caixas dentro de bancos ou shoppings, de dia. Troque dinheiro só em casas de câmbio.']
    ],
    plusTitle: 'Viaje com todo o Tranqui',
    plusFeatures: [
      'Detalhe por zona e bairro em Bogotá e Bucaramanga',
      'Alertas ao entrar em zona vermelha',
      'Rotas seguras a pé e modo offline',
      '“Me avise se eu não chegar”'
    ],
    pass7: 'Passe 7 dias',
    pass30: 'Passe 30 dias',
    year: 'Anual',
    best: 'O mais escolhido',
    soon: 'Em breve. Durante o beta, o detalhe de Bogotá e Bucaramanga é grátis.',
    hostCta: 'Você tem hostel, hotel ou Airbnb?',
    hostSub: 'Seus hóspedes podem receber Plus grátis com seu QR de boas-vindas.',
    disclaimer: 'Tranqui é um guia baseado em dados oficiais; não garante a segurança de nenhum lugar.',
    streetReportsTitle: 'Relatos na rua',
    streetSafe: 'Zona Segura',
    streetUnsafe: 'Zona Insegura',
    reportTitle: 'Reportar esta localização',
    reportPlaceholder: 'Escreva seu comentário sobre esta zona...',
    reportSubmit: 'Publicar relato no mapa',
    reportSaving: 'Salvando relato…',
    reportErrors: {
      firebase: 'Conecte o Firebase para ativar os relatos compartilhados.',
      login: 'Entre na sua conta para vincular este relato ao seu perfil.',
      save: 'Não foi possível salvar o relato. Verifique sua conexão e tente novamente.'
    },
    calcTitle: 'Como as cores são calculadas',
    calcIntro: 'Usamos denúncias oficiais da Polícia Nacional publicadas em datos.gov.co e dados do DANE.',
    calcSteps: [
      'Para cada município calculamos a taxa por 100.000 habitantes.',
      'Municípios pequenos são ajustados em direção à média nacional, para que um único caso não os deixe vermelhos.',
      'Cada crime é ponderado por gravidade: homicídio ×10, sequestro ×4, roubo ×3, agressão ×2.',
      'Em Bogotá e Bucaramanga, cada zona é comparada com a média da sua cidade.'
    ],
    calcImportant: 'Importante: é um guia, não uma garantia. Muitos crimes não são denunciados.',
    reportPointHere: 'Reportar este ponto na rua',
    auth: {
      accountBtn: 'Entrar',
      accountLabel: 'Conta de usuário',
      title: 'Sua conta no Tranqui',
      subtitle: 'Entre com Google ou crie uma conta com seu e-mail.',
      googleBtn: 'Continuar com Google',
      orEmail: 'ou com seu e-mail',
      tabLogin: 'Entrar',
      tabSignup: 'Criar conta',
      nameLabel: 'Nome',
      namePlaceholder: 'Seu nome',
      emailLabel: 'E-mail',
      emailPlaceholder: 'nome@email.com',
      passwordLabel: 'Senha',
      passwordPlaceholder: 'Mínimo 6 caracteres',
      submitLogin: 'Entrar com e-mail',
      submitSignup: 'Criar conta',
      forgotPassword: 'Esqueceu sua senha?',
      resetSent: 'Enviamos um link para o seu e-mail para redefinir a senha.',
      signedInAs: 'Sessão iniciada',
      providerGoogle: 'Conta Google',
      providerEmail: 'E-mail e senha',
      signOut: 'Sair',
      missingConfig: 'Falta conectar seu projeto Firebase em firebase.config.ts para ativar o acesso real.',
      errors: {
        notConfigured: 'Configure primeiro suas credenciais do Firebase em firebase.config.ts.',
        invalidEmail: 'O e-mail não tem um formato válido.',
        wrongCredentials: 'E-mail ou senha incorretos.',
        emailInUse: 'Já existe uma conta cadastrada com este e-mail.',
        weakPassword: 'A senha deve ter pelo menos 6 caracteres.',
        tooManyRequests: 'Muitas tentativas seguidas. Aguarde um momento e tente novamente.',
        network: 'Erro de rede. Verifique sua conexão com a internet.',
        popupClosed: 'A janela do Google foi fechada antes de concluir o login.',
        unauthorizedDomain: 'Este domínio ainda não está autorizado no Firebase Authentication.',
        providerDisabled: 'O acesso com Google está desativado no Firebase Authentication. Ative o provedor Google no Firebase Console.',
        unsupportedEnvironment: 'Este navegador ou ambiente não suporta a janela de acesso. Abra o app em um navegador atualizado e tente novamente.',
        firebaseConfiguration: 'O Google Sign-In não está totalmente configurado no Firebase. Verifique o provedor Google e as configurações OAuth.',
        accountExistsDifferentProvider: 'Já existe uma conta com este e-mail usando outro método de acesso. Entre com esse método primeiro.',
        generic: 'Não foi possível entrar. Verifique se o Google está ativo no Firebase e se o domínio do app está autorizado.'
      }
    }
  },
  fr: {
    locale: 'fr-FR',
    search: 'Rechercher une ville, un quartier ou une rue…',
    tabs: { mapa: 'Carte', sos: 'SOS', guia: 'Guide', plus: 'Plus' },
    locate: 'Où suis-je ?',
    locating: 'Localisation…',
    trackingActive: 'Position en direct',
    rojo: 'Risque élevé',
    amarillo: 'Prudence',
    verde: 'Risque faible',
    sin_datos: 'Pas de données',
    about: 'Comment est-ce calculé ?',
    close: 'Fermer',
    population: 'Population',
    crime: 'Délits',
    cases: 'Cas',
    rate: 'pour 100 000',
    national: 'Colombie',
    timesNationalPrefix: 'Indice de délinquance :',
    timesNationalSuffix: 'la moyenne colombienne.',
    timesCityPrefix: 'Indice :',
    timesCitySuffix: (ciudad) => `la moyenne de ${ciudad}.`,
    mainRisk: 'Risque principal',
    night: (pct) => `${pct} % de ces délits ont lieu la nuit (18 h – 6 h).`,
    topBarrios: 'Quartiers avec le plus de plaintes',
    lowConfidence: 'Petite population : quelques plaintes changent beaucoup les chiffres. Prenez cette note avec prudence.',
    reasonHomicidioAlto: "Taux d'homicides supérieur à 40 pour 100 000.",
    periodLabel: 'Période des données',
    periodConnector: 'au',
    source: 'Source : Police nationale colombienne via datos.gov.co, DANE.',
    youAreIn: 'Vous êtes à ou près de',
    plusBeta: 'Plus · gratuit pendant la bêta',
    zoomHint: (ciudad) => `Zoomez sur ${ciudad} pour voir chaque quartier`,
    crimes: {
      homicidio: 'Homicide',
      secuestro: 'Enlèvement',
      lesiones: 'Agression',
      hurto_personas: "Vol / vol à l'arraché"
    },
    sosTitle: "Besoin d'aide ?",
    call123: 'Appeler le 123',
    call123Sub: "Numéro d'urgence en Colombie : police, ambulance et pompiers.",
    share: 'Partager ma position',
    shareSub: 'Envoyez un lien avec votre position à qui vous voulez.',
    shared: 'Position partagée.',
    shareCopied: 'Lien copié. Collez-le dans WhatsApp ou un message.',
    geoError: "Impossible d'obtenir votre position. Vérifiez l'autorisation de localisation.",
    geoDeniedError: "Autorisation de localisation refusée. Activez-la dans les réglages du navigateur ou du téléphone.",
    geoHttpsError: "Le navigateur a bloqué le GPS car cette page n'utilise pas HTTPS. Ouvrez-la en HTTPS, localhost ou dans l'app mobile.",
    checkin: "Prévenez si je n'arrive pas",
    checkinSub: 'Bientôt avec Tranqui Plus : sans confirmation à temps, nous prévenons votre contact.',
    phrasesTitle: 'Phrases en espagnol',
    phrasesSub: "Touchez ▶ et l'application les dit à voix haute.",
    phrases: [
      "J'ai besoin d'aide, s'il vous plaît.",
      "Appelez la police, s'il vous plaît.",
      "On m'a volé mon téléphone.",
      "J'ai besoin d'un médecin.",
      'Je suis perdu. Pouvez-vous m’aider à aller à cette adresse ?',
      "Je ne parle pas espagnol. Quelqu'un parle anglais ?"
    ],
    guideTitle: 'Guide anti-arnaques',
    guideSub: 'Ce qui arrive le plus aux voyageurs en Colombie, et comment l’éviter.',
    scams: [
      ['Boissons ou prospectus d’inconnus', 'N’acceptez ni boisson, ni cigarette, ni papier d’un inconnu, et ne laissez jamais votre verre. Des drogues comme la scopolamine ont été utilisées.'],
      ['Rencontres par application', 'Pour un premier rendez-vous, choisissez un lieu public et animé, dites à quelqu’un où vous êtes et n’amenez pas la personne à votre logement.'],
      ['Taxis hélés dans la rue', 'La nuit, réservez par application ou par téléphone. Évitez de monter dans un taxi proposé dans la rue.'],
      ['Faux policiers', 'La police ne demande pas à vérifier votre argent ou vos cartes. En cas de doute, demandez à aller au poste (CAI) le plus proche.'],
      ['Vol de téléphone', 'N’utilisez pas votre téléphone au bord du trottoir ni dans la foule ; à moto, ils l’arrachent vite. Entrez dans un magasin.'],
      ['Distributeurs et change', 'Utilisez les distributeurs dans les banques ou centres commerciaux, de jour. Changez de l’argent uniquement dans des bureaux de change.']
    ],
    plusTitle: 'Voyagez avec tout Tranqui',
    plusFeatures: [
      'Détail par quartier à Bogotá et Bucaramanga',
      'Alertes en entrant dans une zone rouge',
      'Itinéraires sûrs à pied et mode hors ligne',
      '« Prévenez si je n’arrive pas »'
    ],
    pass7: 'Pass 7 jours',
    pass30: 'Pass 30 jours',
    year: 'Annuel',
    best: 'Le plus choisi',
    soon: 'Bientôt. Pendant la bêta, le détail de Bogotá et Bucaramanga est gratuit.',
    hostCta: 'Vous gérez une auberge, un hôtel ou un Airbnb ?',
    hostSub: 'Vos clients peuvent recevoir Plus gratuitement avec votre QR d’accueil.',
    disclaimer: 'Tranqui est un guide basé sur des données officielles ; il ne garantit la sécurité d’aucun lieu.',
    streetReportsTitle: 'Signalements de rue',
    streetSafe: 'Zone Sûre',
    streetUnsafe: 'Zone Dangereuse',
    reportTitle: 'Signaler cet endroit',
    reportPlaceholder: 'Écrivez votre commentaire sur cette zone...',
    reportSubmit: 'Publier sur la carte',
    reportSaving: 'Enregistrement…',
    reportErrors: {
      firebase: 'Connectez Firebase pour activer les signalements partagés.',
      login: 'Connectez-vous pour associer ce signalement à votre compte.',
      save: 'Le signalement n’a pas pu être enregistré. Vérifiez la connexion et réessayez.'
    },
    calcTitle: 'Comment les couleurs sont calculées',
    calcIntro: 'Nous utilisons les plaintes officielles de la Police nationale publiées sur datos.gov.co et les données du DANE.',
    calcSteps: [
      'Pour chaque commune, nous calculons le taux pour 100 000 habitants.',
      'Les petites communes sont ajustées vers la moyenne nationale, pour qu’un seul cas ne les rende pas rouges.',
      'Chaque délit est pondéré : homicide ×10, enlèvement ×4, vol ×3, agression ×2.',
      'À Bogotá et Bucaramanga, chaque quartier est comparé à la moyenne de sa ville.'
    ],
    calcImportant: 'Important : c’est un guide, pas une garantie. Beaucoup de délits ne sont jamais signalés.',
    reportPointHere: 'Signaler cet endroit dans la rue',
    auth: {
      accountBtn: 'Connexion',
      accountLabel: 'Compte utilisateur',
      title: 'Votre compte Tranqui',
      subtitle: 'Connectez-vous avec Google ou créez un compte par e-mail.',
      googleBtn: 'Continuer avec Google',
      orEmail: 'ou par e-mail',
      tabLogin: 'Se connecter',
      tabSignup: 'Créer un compte',
      nameLabel: 'Nom',
      namePlaceholder: 'Votre nom',
      emailLabel: 'Adresse e-mail',
      emailPlaceholder: 'nom@email.com',
      passwordLabel: 'Mot de passe',
      passwordPlaceholder: '6 caractères minimum',
      submitLogin: 'Se connecter par e-mail',
      submitSignup: 'Créer un compte',
      forgotPassword: 'Mot de passe oublié ?',
      resetSent: 'Nous avons envoyé un lien de réinitialisation à votre adresse e-mail.',
      signedInAs: 'Connecté',
      providerGoogle: 'Compte Google',
      providerEmail: 'E-mail et mot de passe',
      signOut: 'Se déconnecter',
      missingConfig: 'Ajoutez votre configuration Firebase dans firebase.config.ts pour activer la connexion réelle.',
      errors: {
        notConfigured: 'Configurez d’abord vos identifiants Firebase dans firebase.config.ts.',
        invalidEmail: "L'adresse e-mail n'est pas valide.",
        wrongCredentials: 'E-mail ou mot de passe incorrect.',
        emailInUse: 'Un compte existe déjà avec cette adresse e-mail.',
        weakPassword: 'Le mot de passe doit contenir au moins 6 caractères.',
        tooManyRequests: 'Trop de tentatives. Patientez un instant puis réessayez.',
        network: 'Erreur réseau. Vérifiez votre connexion internet.',
        popupClosed: 'La fenêtre Google a été fermée avant la fin de la connexion.',
        unauthorizedDomain: "Ce domaine n'est pas encore autorisé dans Firebase Authentication.",
        providerDisabled: "La connexion Google est désactivée dans Firebase Authentication. Activez le fournisseur Google dans la console Firebase.",
        unsupportedEnvironment: "Ce navigateur ou environnement ne prend pas en charge la fenêtre de connexion. Ouvrez l'application dans un navigateur récent puis réessayez.",
        firebaseConfiguration: "Google Sign-In n'est pas entièrement configuré dans Firebase. Vérifiez le fournisseur Google et les paramètres OAuth.",
        accountExistsDifferentProvider: "Un compte existe déjà avec cette adresse e-mail via une autre méthode. Connectez-vous d'abord avec cette méthode.",
        generic: "Connexion impossible. Vérifiez que Google est activé dans Firebase et que le domaine de l'application est autorisé."
      }
    }
  }
};

