import { Component, computed, inject, signal } from '@angular/core';
import { Notificationservice } from '../notificationservice';
import { NotificationCard } from '../notification-card/notification-card';
import { NotificationDetails } from '../notification-details/notification-details';
import { Notificacion } from '../../../models/notification.model';
import { Paginator } from '../../../common/paginator/paginator';

@Component({
  imports: [NotificationCard, NotificationDetails, Paginator],
  selector: 'app-notification-list',
  styleUrl: './notification-list.css',
  templateUrl: './notification-list.html',
})
export class NotificationList {
  private notiservice = inject(Notificationservice)
  protected readonly page = signal(0);
  protected readonly notificaciones = this.notiservice.getNotification(this.page);

  //Página actual (el back ya las manda ordenadas)
  protected readonly notificacionesOrdenadas = computed(() =>
    this.notificaciones.hasValue() ? this.notificaciones.value().content : []
  );

  protected readonly hayNoVistas = computed(() => this.notificacionesOrdenadas().some(n => !n.isSeen));

  // Notificación abierta en el panel de la derecha
  protected readonly seleccionadaId = signal<number | null>(null);
  // Última abierta, para no cerrar el detalle al cambiar de página
  private readonly ultimaSeleccionada = signal<Notificacion | null>(null);

  // Se busca en la lista (y no se guarda el objeto) para que se actualice sola
  // cuando se recarga y pasa a estar vista
  protected readonly seleccionada = computed(() =>
    this.seleccionadaId() === null ? null :
      this.notificacionesOrdenadas().find(n => n.idNotification === this.seleccionadaId()) ?? this.ultimaSeleccionada()
  );

  protected seleccionar(noti: Notificacion): void {
    this.seleccionadaId.set(noti.idNotification);
    this.ultimaSeleccionada.set(noti);
  }

  protected recargarNotificaciones(): void {
    this.notificaciones.reload();
  }
  protected markAllAsSeen(): void {
    if (!this.hayNoVistas()) return;
    this.notiservice.markAllAsSeen().subscribe({
      next: () => this.notificaciones.reload(),
      error: (e) => console.error('Hubo un error al marcar todas las notificaciones como vistas', e),
    });
  }
}