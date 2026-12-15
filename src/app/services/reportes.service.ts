import { inject, Injectable, NgZone, OnDestroy, signal } from '@angular/core';
import { getApps, initializeApp } from 'firebase/app';
import {
  addDoc,
  collection,
  deleteDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  where,
  type DocumentData,
  type Firestore,
  type QueryDocumentSnapshot,
  type Unsubscribe
} from 'firebase/firestore';
import { AuthService, FIREBASE_CONFIG_TOKEN } from './auth.service';
import { tieneConfiguracionFirebase } from '../config/firebase.config';

export type TipoReporteCalle = 'segura' | 'insegura';
export type ResultadoGuardarReporte = 'guardado' | 'sin-configuracion' | 'requiere-login' | 'error';

export interface ReporteCalle {
  id: string;
  lat: number;
  lng: number;
  tipo: TipoReporteCalle;
  comentario: string;
  creadoEn: Date;
  autorUid: string;
}

export interface NuevoReporteCalle {
  lat: number;
  lng: number;
  tipo: TipoReporteCalle;
  comentario: string;
}

const COLECCION_REPORTES = 'reportes';
const MAX_REPORTES_EN_MAPA = 500;
const MAX_CARACTERES_COMENTARIO = 500;

@Injectable({ providedIn: 'root' })
export class ReportesService implements OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly authService = inject(AuthService);
  private readonly firebaseConfig = inject(FIREBASE_CONFIG_TOKEN);
  private readonly db: Firestore | null;
  private readonly cancelarEscucha: Unsubscribe | null;

  readonly estado = signal<'sin-configuracion' | 'cargando' | 'listo' | 'error'>(
    'cargando'
  );
  readonly reportes = signal<ReporteCalle[]>([]);

  constructor() {
    if (!tieneConfiguracionFirebase(this.firebaseConfig)) {
      this.db = null;
      this.cancelarEscucha = null;
      this.estado.set('sin-configuracion');
      return;
    }

    try {
      const app = getApps()[0] ?? initializeApp(this.firebaseConfig);
      this.db = getFirestore(app);
    } catch {
      this.db = null;
      this.cancelarEscucha = null;
      this.estado.set('error');
      return;
    }

    const consulta = query(
      collection(this.db, COLECCION_REPORTES),
      orderBy('creadoEn', 'desc'),
      limit(MAX_REPORTES_EN_MAPA)
    );

    this.cancelarEscucha = onSnapshot(
      consulta,
      snapshot => {
        this.ngZone.run(() => {
          this.reportes.set(
            snapshot.docs
              .map(documento => this.convertirDocumento(documento))
              .filter((reporte): reporte is ReporteCalle => reporte !== null)
          );
          this.estado.set('listo');
        });
      },
      () => this.ngZone.run(() => this.estado.set('error'))
    );
  }

  ngOnDestroy(): void {
    this.cancelarEscucha?.();
  }

  async guardar(nuevo: NuevoReporteCalle): Promise<ResultadoGuardarReporte> {
    if (!this.db) return 'sin-configuracion';

    const usuario = this.authService.usuario();
    if (!usuario) return 'requiere-login';

    const comentario = nuevo.comentario.trim();
    if (
      !Number.isFinite(nuevo.lat) ||
      !Number.isFinite(nuevo.lng) ||
      nuevo.lat < -90 ||
      nuevo.lat > 90 ||
      nuevo.lng < -180 ||
      nuevo.lng > 180 ||
      !comentario ||
      comentario.length > MAX_CARACTERES_COMENTARIO
    ) {
      return 'error';
    }

    try {
      await addDoc(collection(this.db, COLECCION_REPORTES), {
        lat: nuevo.lat,
        lng: nuevo.lng,
        tipo: nuevo.tipo,
        comentario,
        creadoEn: serverTimestamp(),
        autorUid: usuario.uid
      });
      return 'guardado';
    } catch {
      this.estado.set('error');
      return 'error';
    }
  }

  /** Borra todos los reportes publicados por una persona (las reglas solo permiten borrar los propios). */
  async borrarReportesDe(autorUid: string): Promise<boolean> {
    if (!this.db || !autorUid.trim()) return true;
    try {
      const propios = await getDocs(
        query(collection(this.db, COLECCION_REPORTES), where('autorUid', '==', autorUid))
      );
      await Promise.all(propios.docs.map(documento => deleteDoc(documento.ref)));
      return true;
    } catch {
      return false;
    }
  }

  observarPorUsuario(
    autorUid: string,
    alActualizar: (reportes: ReporteCalle[]) => void
  ): Unsubscribe {
    if (!this.db || !autorUid.trim()) return () => undefined;

    const consulta = query(
      collection(this.db, COLECCION_REPORTES),
      where('autorUid', '==', autorUid),
      orderBy('creadoEn', 'desc'),
      limit(MAX_REPORTES_EN_MAPA)
    );

    return onSnapshot(
      consulta,
      snapshot => {
        const reportes = snapshot.docs
          .map(documento => this.convertirDocumento(documento))
          .filter((reporte): reporte is ReporteCalle => reporte !== null);
        this.ngZone.run(() => alActualizar(reportes));
      },
      () => this.ngZone.run(() => this.estado.set('error'))
    );
  }

  private convertirDocumento(
    documento: QueryDocumentSnapshot<DocumentData>
  ): ReporteCalle | null {
    const datos = documento.data();
    const creadoEn = datos['creadoEn'];
    const tipo = datos['tipo'];
    const lat = datos['lat'];
    const lng = datos['lng'];
    const comentario = datos['comentario'];
    const autorUid = datos['autorUid'];

    if (
      !(creadoEn instanceof Timestamp) ||
      (tipo !== 'segura' && tipo !== 'insegura') ||
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      typeof comentario !== 'string' ||
      typeof autorUid !== 'string'
    ) {
      return null;
    }

    return {
      id: documento.id,
      lat,
      lng,
      tipo,
      comentario,
      creadoEn: creadoEn.toDate(),
      autorUid
    };
  }
}
