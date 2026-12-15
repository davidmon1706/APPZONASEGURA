import type { IdiomaCodigo } from './tranqui-i18n';

/**
 * Enlace público a la política de privacidad. Las tiendas exigen una URL que abra sin iniciar sesión.
 * Si Tranqui pasa a tener dominio propio, cambia solo esta línea.
 */
export const POLITICA_PRIVACIDAD_URL = 'https://davidmon1706.github.io/APPZONASEGURA/privacidad/';

/** Textos de las funciones de la app nativa: permisos, sin conexión, avisos y privacidad. */
export interface TextosApp {
  offlineBanner: string;
  mapOfflineTitle: string;
  mapOfflineBody: string;
  retry: string;
  yourZoneNow: string;
  seeDetail: string;
  locIntroTitle: string;
  locIntroBody: string;
  locIntroPoints: string[];
  locIntroAllow: string;
  locIntroLater: string;
  alertsTitle: string;
  alertsSub: string;
  alertsOn: string;
  alertsOff: string;
  alertsDenied: string;
  alertsUnsupported: string;
  notifTitle: string;
  notifBody: (lugar: string) => string;
  privacyLink: string;
  privacyTitle: string;
  privacyPoints: string[];
  privacyPolicy: string;
  signInToDelete: string;
  deleteData: string;
  deleteDataSub: string;
  deleteConfirm: string;
  deleteAccount: string;
  deleteAccountSub: string;
  deleteAccountConfirm: string;
  deleteAccountDone: string;
  deleteNeedsRecentLogin: string;
  deleteAccountError: string;
  deleteConfirmYes: string;
  cancel: string;
  deleteDone: string;
}

export const TEXTOS_APP: Record<IdiomaCodigo, TextosApp> = {
  es: {
    offlineBanner: 'Sin conexión. El SOS, la guía y tu zona siguen funcionando.',
    mapOfflineTitle: 'El mapa necesita internet',
    mapOfflineBody:
      'Mientras vuelve la señal puedes usar el SOS, la guía anti-estafas y ver el nivel de tu zona con el GPS.',
    retry: 'Reintentar',
    yourZoneNow: 'Tu zona ahora',
    seeDetail: 'Ver detalle',
    locIntroTitle: '¿Usamos tu ubicación?',
    locIntroBody: 'Con tu ubicación, Tranqui te dice al instante qué tan segura es la zona donde estás.',
    locIntroPoints: [
      'Solo mientras tienes la app abierta.',
      'Tranqui no guarda tu ubicación ni la envía a sus servidores.',
      'Puedes cambiarlo cuando quieras en los ajustes del teléfono.'
    ],
    locIntroAllow: 'Permitir ubicación',
    locIntroLater: 'Ahora no',
    alertsTitle: 'Avisarme al entrar a una zona roja',
    alertsSub: 'Solo mientras la app está abierta.',
    alertsOn: 'Activado',
    alertsOff: 'Desactivado',
    alertsDenied: 'Activa las notificaciones de Tranqui en los ajustes del teléfono.',
    alertsUnsupported: 'Este navegador no permite notificaciones.',
    notifTitle: 'Entraste a una zona roja',
    notifBody: lugar =>
      `${lugar}: riesgo alto. Guarda el celular, prefiere taxi por app y quédate en calles concurridas.`,
    privacyLink: 'Privacidad',
    privacyTitle: 'Privacidad y tus datos',
    privacyPoints: [
      'Tu ubicación se usa en el teléfono para mostrar tu zona. Tranqui no la guarda ni la envía a sus servidores.',
      'La cuenta es opcional. Si inicias sesión, Tranqui guarda tu nombre, tu correo y, si entras con Google, tu foto.',
      'Los reportes de calle que publicas son públicos: cualquiera ve el punto, el tipo, el comentario y la hora (no tu nombre).',
      'El mapa y la búsqueda son de Google Maps; las cuentas y los reportes se guardan en Firebase, de Google.',
      'Tranqui no tiene publicidad ni vende datos.'
    ],
    privacyPolicy: 'Leer la política de privacidad completa',
    signInToDelete: '¿Tienes cuenta? Inicia sesión para borrarla junto con tus reportes.',
    deleteData: 'Borrar mis datos',
    deleteDataSub: 'Borra de este teléfono tu idioma, tus avisos y tus preferencias.',
    deleteConfirm: '¿Borrar todos tus datos de Tranqui en este teléfono? No se puede deshacer.',
    deleteConfirmYes: 'Sí, borrar',
    deleteAccount: 'Borrar mi cuenta',
    deleteAccountSub: 'Borra tu cuenta de Tranqui, todos los reportes que publicaste y lo guardado en este teléfono.',
    deleteAccountConfirm: '¿Borrar tu cuenta y todos tus reportes? No se puede deshacer.',
    deleteAccountDone: 'Listo, tu cuenta y tus reportes se borraron. Para quitar el permiso de ubicación, ve a los ajustes del teléfono.',
    deleteNeedsRecentLogin: 'Por seguridad, cierra sesión, vuelve a entrar y repite el borrado.',
    deleteAccountError: 'No se pudo borrar la cuenta. Revisa tu conexión e inténtalo de nuevo.',
    cancel: 'Cancelar',
    deleteDone:
      'Listo, tus datos se borraron. Para quitar el permiso de ubicación, ve a los ajustes del teléfono.'
  },
  en: {
    offlineBanner: 'No connection. SOS, the guide and your area still work.',
    mapOfflineTitle: 'The map needs internet',
    mapOfflineBody:
      'Until you are back online you can use SOS, the scam guide and see your area’s level with GPS.',
    retry: 'Try again',
    yourZoneNow: 'Your area now',
    seeDetail: 'See details',
    locIntroTitle: 'Can we use your location?',
    locIntroBody: 'With your location, Tranqui instantly tells you how safe the area you are in is.',
    locIntroPoints: [
      'Only while the app is open.',
      'Tranqui does not store your location or send it to its servers.',
      'You can change this anytime in your phone settings.'
    ],
    locIntroAllow: 'Allow location',
    locIntroLater: 'Not now',
    alertsTitle: 'Alert me when I enter a red zone',
    alertsSub: 'Only while the app is open.',
    alertsOn: 'On',
    alertsOff: 'Off',
    alertsDenied: 'Turn on Tranqui notifications in your phone settings.',
    alertsUnsupported: 'This browser does not support notifications.',
    notifTitle: 'You entered a red zone',
    notifBody: lugar =>
      `${lugar}: high risk. Keep your phone away, prefer ride-hailing apps and stay on busy streets.`,
    privacyLink: 'Privacy',
    privacyTitle: 'Privacy and your data',
    privacyPoints: [
      'Your location is used on your phone to show your area. Tranqui does not store it or send it to its servers.',
      'An account is optional. If you sign in, Tranqui stores your name, your email and, if you use Google, your photo.',
      'Street reports you publish are public: anyone sees the spot, type, comment and time (not your name).',
      'The map and search come from Google Maps; accounts and reports are stored in Google’s Firebase.',
      'Tranqui has no ads and does not sell data.'
    ],
    privacyPolicy: 'Read the full privacy policy',
    signInToDelete: 'Have an account? Sign in to delete it along with your reports.',
    deleteData: 'Delete my data',
    deleteDataSub: 'Deletes your language, alerts and preferences from this phone.',
    deleteConfirm: 'Delete all your Tranqui data on this phone? This cannot be undone.',
    deleteConfirmYes: 'Yes, delete',
    deleteAccount: 'Delete my account',
    deleteAccountSub: 'Deletes your Tranqui account, every report you published and what is stored on this phone.',
    deleteAccountConfirm: 'Delete your account and all your reports? This cannot be undone.',
    deleteAccountDone: 'Done, your account and reports were deleted. To remove location access, go to your phone settings.',
    deleteNeedsRecentLogin: 'For security, sign out, sign in again and repeat the deletion.',
    deleteAccountError: 'The account could not be deleted. Check your connection and try again.',
    cancel: 'Cancel',
    deleteDone:
      'Done, your data was deleted. To remove location access, go to your phone settings.'
  },
  pt: {
    offlineBanner: 'Sem conexão. O SOS, o guia e a sua área continuam funcionando.',
    mapOfflineTitle: 'O mapa precisa de internet',
    mapOfflineBody:
      'Enquanto o sinal não volta, você pode usar o SOS, o guia contra golpes e ver o nível da sua área com o GPS.',
    retry: 'Tentar de novo',
    yourZoneNow: 'Sua área agora',
    seeDetail: 'Ver detalhes',
    locIntroTitle: 'Podemos usar sua localização?',
    locIntroBody: 'Com sua localização, o Tranqui mostra na hora o quão segura é a área onde você está.',
    locIntroPoints: [
      'Só enquanto o app está aberto.',
      'O Tranqui não guarda sua localização nem a envia aos seus servidores.',
      'Você pode mudar isso quando quiser nos ajustes do celular.'
    ],
    locIntroAllow: 'Permitir localização',
    locIntroLater: 'Agora não',
    alertsTitle: 'Avisar ao entrar em uma zona vermelha',
    alertsSub: 'Só enquanto o app está aberto.',
    alertsOn: 'Ativado',
    alertsOff: 'Desativado',
    alertsDenied: 'Ative as notificações do Tranqui nos ajustes do celular.',
    alertsUnsupported: 'Este navegador não permite notificações.',
    notifTitle: 'Você entrou em uma zona vermelha',
    notifBody: lugar =>
      `${lugar}: risco alto. Guarde o celular, prefira táxi por app e fique em ruas movimentadas.`,
    privacyLink: 'Privacidade',
    privacyTitle: 'Privacidade e seus dados',
    privacyPoints: [
      'Sua localização é usada no celular para mostrar sua área. O Tranqui não a guarda nem a envia aos seus servidores.',
      'A conta é opcional. Se você entrar, o Tranqui guarda seu nome, seu e-mail e, se entrar com o Google, sua foto.',
      'Os relatos de rua que você publica são públicos: qualquer pessoa vê o ponto, o tipo, o comentário e a hora (não o seu nome).',
      'O mapa e a busca são do Google Maps; as contas e os relatos ficam no Firebase, do Google.',
      'O Tranqui não tem publicidade nem vende dados.'
    ],
    privacyPolicy: 'Ler a política de privacidade completa',
    signInToDelete: 'Tem conta? Entre para apagá-la junto com seus relatos.',
    deleteData: 'Apagar meus dados',
    deleteDataSub: 'Apaga deste celular seu idioma, seus avisos e suas preferências.',
    deleteConfirm: 'Apagar todos os seus dados do Tranqui neste celular? Não é possível desfazer.',
    deleteConfirmYes: 'Sim, apagar',
    deleteAccount: 'Apagar minha conta',
    deleteAccountSub: 'Apaga sua conta do Tranqui, todos os relatos que você publicou e o que está salvo neste celular.',
    deleteAccountConfirm: 'Apagar sua conta e todos os seus relatos? Não é possível desfazer.',
    deleteAccountDone: 'Pronto, sua conta e seus relatos foram apagados. Para remover o acesso à localização, vá aos ajustes do celular.',
    deleteNeedsRecentLogin: 'Por segurança, saia, entre de novo e repita a exclusão.',
    deleteAccountError: 'Não foi possível apagar a conta. Verifique sua conexão e tente de novo.',
    cancel: 'Cancelar',
    deleteDone:
      'Pronto, seus dados foram apagados. Para remover o acesso à localização, vá aos ajustes do celular.'
  },
  fr: {
    offlineBanner: 'Pas de connexion. Le SOS, le guide et votre zone fonctionnent toujours.',
    mapOfflineTitle: 'La carte a besoin d’internet',
    mapOfflineBody:
      'En attendant le réseau, vous pouvez utiliser le SOS, le guide anti-arnaques et voir le niveau de votre zone grâce au GPS.',
    retry: 'Réessayer',
    yourZoneNow: 'Votre zone maintenant',
    seeDetail: 'Voir le détail',
    locIntroTitle: 'Pouvons-nous utiliser votre position ?',
    locIntroBody: 'Avec votre position, Tranqui vous indique tout de suite le niveau de sécurité de votre zone.',
    locIntroPoints: [
      'Uniquement lorsque l’app est ouverte.',
      'Tranqui ne conserve pas votre position et ne l’envoie pas à ses serveurs.',
      'Vous pouvez le modifier à tout moment dans les réglages du téléphone.'
    ],
    locIntroAllow: 'Autoriser la position',
    locIntroLater: 'Pas maintenant',
    alertsTitle: 'M’alerter quand j’entre dans une zone rouge',
    alertsSub: 'Uniquement lorsque l’app est ouverte.',
    alertsOn: 'Activé',
    alertsOff: 'Désactivé',
    alertsDenied: 'Activez les notifications de Tranqui dans les réglages du téléphone.',
    alertsUnsupported: 'Ce navigateur ne permet pas les notifications.',
    notifTitle: 'Vous êtes entré dans une zone rouge',
    notifBody: lugar =>
      `${lugar} : risque élevé. Rangez votre téléphone, préférez un VTC et restez dans les rues animées.`,
    privacyLink: 'Confidentialité',
    privacyTitle: 'Confidentialité et vos données',
    privacyPoints: [
      'Votre position est utilisée sur le téléphone pour afficher votre zone. Tranqui ne la conserve pas et ne l’envoie pas à ses serveurs.',
      'Le compte est facultatif. Si vous vous connectez, Tranqui conserve votre nom, votre e-mail et, avec Google, votre photo.',
      'Les signalements de rue que vous publiez sont publics : tout le monde voit le lieu, le type, le commentaire et l’heure (pas votre nom).',
      'La carte et la recherche viennent de Google Maps ; les comptes et les signalements sont stockés dans Firebase, de Google.',
      'Tranqui n’a pas de publicité et ne vend pas de données.'
    ],
    privacyPolicy: 'Lire la politique de confidentialité complète',
    signInToDelete: 'Vous avez un compte ? Connectez-vous pour le supprimer avec vos signalements.',
    deleteData: 'Supprimer mes données',
    deleteDataSub: 'Supprime de ce téléphone votre langue, vos alertes et vos préférences.',
    deleteConfirm: 'Supprimer toutes vos données Tranqui sur ce téléphone ? C’est irréversible.',
    deleteConfirmYes: 'Oui, supprimer',
    deleteAccount: 'Supprimer mon compte',
    deleteAccountSub: 'Supprime votre compte Tranqui, tous les signalements publiés et ce qui est enregistré sur ce téléphone.',
    deleteAccountConfirm: 'Supprimer votre compte et tous vos signalements ? C’est irréversible.',
    deleteAccountDone: 'C’est fait, votre compte et vos signalements ont été supprimés. Pour retirer l’accès à la position, allez dans les réglages du téléphone.',
    deleteNeedsRecentLogin: 'Par sécurité, déconnectez-vous, reconnectez-vous et recommencez la suppression.',
    deleteAccountError: 'Impossible de supprimer le compte. Vérifiez votre connexion et réessayez.',
    cancel: 'Annuler',
    deleteDone:
      'C’est fait, vos données ont été supprimées. Pour retirer l’accès à la position, allez dans les réglages du téléphone.'
  }
};
