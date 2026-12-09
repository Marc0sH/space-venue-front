import { Component, computed, inject, input, signal, HostListener, viewChild } from '@angular/core';
import { Spaceservice } from '../spaceservice';
import { Router, RouterLink } from '@angular/router';
import { Session } from '../../auth/session/session';
import { ReservationModalComponent } from '../../reservations/reservation-modal/reservation-modal';
import { LocationMap } from '../../common/location-map/location-map';
import { hasLocation } from '../../models/location.model';
import { Comment } from '../comments/comment';
import { CommentCreation } from '../comments/comment-creation/comment-creation';
import { CommentsList } from '../comments/comments-list/comments-list';
import { SpaceCalendar } from '../space-calendar/space-calendar';
import { UnsavedChangesDirective } from '../../common/unsaved-changes.directive';
import { durationSummary, scheduleSummary } from '../reservation-rules';
import { capacitySummary } from '../../models/space.model';

@Component({
   imports: [LocationMap, RouterLink, CommentCreation, CommentsList, ReservationModalComponent, SpaceCalendar, UnsavedChangesDirective],  selector: 'app-spacesdetail',
  styleUrl: './spacesdetail.css',
  templateUrl: './spacesdetail.html',
})
export class Spacesdetail {
  private readonly router = inject(Router)
  readonly service = inject(Spaceservice)
  readonly id = input.required<string>();
  protected readonly space = this.service.getById(this.id);
  protected readonly images = this.service.getImagesBySpaceId(this.id);
  protected readonly currentImageIndex = signal(0);
  protected readonly hasLocation = hasLocation;
  protected readonly durationSummary = durationSummary;
  protected readonly scheduleSummary = scheduleSummary;
  protected readonly capacitySummary = capacitySummary;
  private readonly session = inject(Session);
  protected readonly isLoggedIn = this.session.isLoggedIn;
  private readonly commentService = inject(Comment)

  readonly commentStatus = this.commentService.commentStatusOnSpace(this.id);
  readonly canComment = this.commentService.canCommentOnSpace(this.id);

  readonly canWriteComment = computed(() => {
    if (!this.commentStatus.hasValue() || !this.canComment.hasValue()) {
      return false;
    }

    return this.commentStatus.value() === 'NONE' && this.canComment.value();
  });

  private readonly commentsList = viewChild(CommentsList); //viewChild le da acceso a spacesDetail al primer componente de de cierto tipo, aca lo uso para que spacesDetail pueda recargar la lista de cometarios caundo se publica una resenia
  private readonly reservationModal = viewChild(ReservationModalComponent);
  private readonly commentCreation = viewChild(CommentCreation);
  protected readonly reservationModalOpen = signal(false);
  protected readonly reservationInitialDate = signal<string | null>(null);

  // El calendario y el CTA lateral abren el mismo modal; el calendario además aporta la fecha inicial.
  protected onCalendarDateSelected(date: string): void {
    this.reservationInitialDate.set(date);
    this.reservationModalOpen.set(true);
  }

  protected openReservationModal(): void {
    this.reservationModalOpen.set(true);
  }

  protected closeReservationModal(): void {
    this.reservationModalOpen.set(false);
  }

  hasUnsavedChanges(): boolean {
    return (this.reservationModal()?.hasUnsavedChanges() ?? false)
      || (this.commentCreation()?.hasUnsavedChanges() ?? false)
      || (this.commentsList()?.hasUnsavedChanges() ?? false);
  }

  // Al publicar un comentario: se oculta el formulario y la reseña nueva aparece en la lista
  protected onCommentCreated(): void {
    this.commentStatus.reload();
    this.commentsList()?.reload();
  }

  // Al eliminar o modificar un comentario se vuelve a consultar si el usuario puede comentar
  protected onCommentsChanged(): void {
    this.commentStatus.reload();
  }

  //Solo el dueño puede editar, y no si ya eliminó el espacio. Además tiene que poder gestionar espacios (ADMIN u OFFERER)
  protected readonly esDuenio = computed(() => {
    const s = this.space.hasValue() ? this.space.value() : undefined;
    const idLogueado = this.session.session()?.consumerId;
    return !!s && idLogueado != null && s.consumerOwner?.idConsumer === idLogueado && !s.deletedByOwner && this.session.puedePublicar();
  });

  protected showPreviousImage(): void {
    this.moveImage(-1);
  }

  protected showNextImage(): void {
    this.moveImage(1);
  }

  private moveImage(direction: number): void {
    const imageCount = this.images.value()?.length ?? 0;
    if (imageCount > 1) {
      this.currentImageIndex.update(index => Math.max(0, Math.min(index + direction, imageCount - 1)));
    }
  }

  protected formatName(name: string): string {
    if (!/[ÃÂ][\u0080-\u00bf]/u.test(name)) {
      return name;
    }

    const bytes = new Uint8Array(name.length);
    for (let index = 0; index < name.length; index++) {
      const codeUnit = name.charCodeAt(index);
      if (codeUnit > 0xff) {
        return name;
      }
      bytes[index] = codeUnit;
    }

    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return name;
    }
  }

  navToReservations(){
    this.router.navigate(['/reservas', 'recibidas'], {
      queryParams: { idSpace: this.space.value()?.idSpace },
    })
  }
protected readonly lightboxOpen = signal(false);

protected openLightbox(index: number): void {
  this.currentImageIndex.set(index);
  this.lightboxOpen.set(true);
}

protected closeLightbox(): void {
  this.lightboxOpen.set(false);
}

@HostListener('document:keydown', ['$event'])
protected onKeydown(event: KeyboardEvent): void {
  if (!this.lightboxOpen()) return;
  if (event.key === 'Escape') this.closeLightbox();
  if (event.key === 'ArrowLeft') this.showPreviousImage();
  if (event.key === 'ArrowRight') this.showNextImage();
}

}