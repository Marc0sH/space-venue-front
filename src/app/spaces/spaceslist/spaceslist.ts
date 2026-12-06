import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Spaceservice } from '../spaceservice';
import { Spacescard } from '../spacescard/spacescard';
import { Session } from '../../auth/session/session';
import { Notificationservice } from '../../user/user-notifications/notificationservice';
import { mensajeDeError } from '../../common/http-error';

@Component({
  imports: [Spacescard, RouterLink],
  selector: 'app-spaceslist',
  styleUrl: './spaceslist.css',
  templateUrl: './spaceslist.html',
})
export class Spaceslist {
  private readonly spaceService = inject(Spaceservice);
  private readonly notificationService = inject(Notificationservice);
  protected readonly sessionService = inject(Session);

  // Cada carrusel pide solo sus 10 espacios: los mejor valorados y los publicados más recientemente
  private readonly topResource = this.spaceService.getFirstSpaces(['rating,desc', 'commentCount,desc', 'idSpace,desc'], 10);
  private readonly recentResource = this.spaceService.getFirstSpaces(['publicationDate,desc', 'idSpace,desc'], 10);

  // Los que todavía no tienen reseñas no cuentan como "mejor valorados"
  readonly featuredSpaces = computed(() =>
    (this.topResource.value()?.content ?? []).filter((s) => s.commentCount > 0)
  );
  readonly spaces = computed(() => this.recentResource.value()?.content ?? []);

  readonly loading = computed(() => this.topResource.isLoading() || this.recentResource.isLoading());
  readonly error = computed(() =>
    this.topResource.error() || this.recentResource.error()
      ? 'No se pudieron cargar los espacios'
      : null,
  );

  // Estado para la solicitud de ser oferente
  protected readonly requestingOfferer = signal(false);
  protected readonly offererRequestSent = signal(false);
  protected readonly offererRequestError = signal<string | null>(null);

  // Muestra el banner a visitantes no logueados o usuarios con rol ROLE_CLIENT
  protected readonly mostrarBannerOferente = computed(() => {
    const sesion = this.sessionService.session();
    if (!sesion) return true;
    return sesion.rol === 'ROLE_CLIENT';
  });

  requestOffererRole() {
    this.requestingOfferer.set(true);
    this.offererRequestError.set(null);

    this.notificationService.requestOffererRole().subscribe({
      next: () => {
        this.offererRequestSent.set(true);
        this.requestingOfferer.set(false);
      },
      error: (err) => {
        this.offererRequestError.set(
          mensajeDeError(err, 'No se pudo enviar la solicitud')
        );
        this.requestingOfferer.set(false);
      },
    });
  }
}