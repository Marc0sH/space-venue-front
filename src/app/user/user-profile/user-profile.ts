import { Component, computed, inject, input, signal } from '@angular/core';
import { User } from '../user';
import { Session } from '../../auth/session/session';
import { RouterLink } from '@angular/router';
import { etiquetaEstadoCuenta, etiquetaRol } from '../../models/user.model';
import { mensajeDeError } from '../../common/http-error';
import { UserCommentsList } from '../user-comments-list/user-comments-list';
import { ClientRatingList } from '../client-rating/client-rating-list/client-rating-list';
import { Notificationservice } from '../user-notifications/notificationservice';
import { MercadoPago } from '../../mercadopago/mercadopago';
import { DatePipe } from '@angular/common';

@Component({
  imports: [RouterLink, UserCommentsList, ClientRatingList, DatePipe],
  selector: 'app-user-profile',
  styleUrl: './user-profile.css',
  templateUrl: './user-profile.html',
})
export class UserProfile {
  private userService = inject(User);
  private notificationService = inject(Notificationservice);
  protected sessionService = inject(Session);

  //Viene de la ruta admin/usuarios/:id (withComponentInputBinding). En /perfil queda undefined
  readonly id = input<string>();

  //Si hay id, el admin está viendo la ficha de otro usuario: solo lectura, sin editar ni dar de baja
  protected readonly vistaAdmin = computed(() => this.id() != null);

  protected readonly perfil = this.userService.getProfile(() =>
    this.vistaAdmin() ? Number(this.id()) : this.sessionService.session()?.consumerId,
  );

  protected readonly etiquetaEstado = etiquetaEstadoCuenta;
  protected readonly etiquetaRol = etiquetaRol;

  protected confirmingDeletion = signal(false);
  protected deleting = signal(false);
  protected deletionError = signal<string | null>(null);

  protected requestingOfferer = signal(false);
  protected offererRequestSent = signal(false);
  protected offererRequestError = signal<string | null>(null);

  //Manda la solicitud para ser oferente. Al admin le llega como notificación con el mail del usuario
  requestOffererRole() {
    this.requestingOfferer.set(true);
    this.offererRequestError.set(null);
    this.notificationService.requestOffererRole().subscribe({
      next: () => {
        this.offererRequestSent.set(true);
        this.requestingOfferer.set(false);
      },
      error: (err) => {
        this.offererRequestError.set(mensajeDeError(err, 'No se pudo enviar la solicitud'));
        this.requestingOfferer.set(false);
      },
    });
  }

  // ---- Cuenta de Mercado Pago (solo oferentes y admins, en su propio perfil) ----
  private mercadoPago = inject(MercadoPago);
  protected readonly mpStatus = this.mercadoPago.accountStatus();
  protected readonly mpConnecting = signal(false);
  protected readonly mpConfirmingDisconnect = signal(false);
  protected readonly mpDisconnecting = signal(false);
  protected readonly mpError = signal<string | null>(null);

  //Pide al back la URL de autorización y redirige a Mercado Pago. Al volver, se completa en /mercadopago/callback
  connectMercadoPago() {
    this.mpConnecting.set(true);
    this.mpError.set(null);
    this.mercadoPago.getAuthorizationUrl().subscribe({
      next: ({ url }) => {
        window.location.href = url;
      },
      error: (err) => {
        this.mpError.set(mensajeDeError(err, 'No se pudo iniciar la conexión con Mercado Pago'));
        this.mpConnecting.set(false);
      },
    });
  }

  disconnectMercadoPago() {
    this.mpDisconnecting.set(true);
    this.mpError.set(null);
    this.mercadoPago.disconnect().subscribe({
      next: () => {
        this.mpDisconnecting.set(false);
        this.mpConfirmingDisconnect.set(false);
        this.mpStatus.reload();
      },
      error: (err) => {
        this.mpError.set(mensajeDeError(err, 'No se pudo desconectar la cuenta'));
        this.mpDisconnecting.set(false);
      },
    });
  }

  softDeleteUser() {
    if (this.sessionService.isAdmin()) return; //Un admin no puede darse de baja a sí mismo
    this.deleting.set(true);
    this.deletionError.set(null);
    this.userService.deleteLoggedUser().subscribe({
      next: () => this.sessionService.clearSession(), //El backend ya invalidó el token en la baja, solo limpiamos la sesion local
      error: (err) => {
        this.deletionError.set(mensajeDeError(err, 'No se pudo dar de baja la cuenta'));
        this.deleting.set(false);
      },
    });
  }
}
