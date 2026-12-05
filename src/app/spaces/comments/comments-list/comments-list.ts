import { Component, computed, inject, input, output, signal, viewChildren } from '@angular/core';
import { Comment } from '../comment';
import { CommentViewCard } from '../comment-view-card/comment-view-card';
import { CommentFilter, type CommentFilterOptions } from '../comment-filter/comment-filter';
import { Paginator } from '../../../common/paginator/paginator';

@Component({
  imports: [CommentViewCard, CommentFilter, Paginator],
  selector: 'app-comments-list',
  styleUrl: './comments-list.css',
  templateUrl: './comments-list.html',
})
export class CommentsList {
  private commentService = inject(Comment)
  private readonly commentCards = viewChildren(CommentViewCard);
  readonly idSpace = input.required<string>()
  readonly commentsChanged = output<void>()
  readonly page = signal(0)
  filterOptions = signal<CommentFilterOptions>({
    score: null,
    username: '',
    scoreOrder: 'none',
    status: 'all',
  })
  //Filtros, orden y página se resuelven en el back
  comments = this.commentService.getCommentsOfSpace(this.idSpace, this.filterOptions, this.page)
  readonly lista = computed(() => this.comments.hasValue() ? this.comments.value().content : [])

  //Hay filtros activos: el mensaje de lista vacía cambia
  readonly hayFiltros = computed(() => {
    const f = this.filterOptions()
    return f.score !== null || !!f.username.trim() || f.status !== 'all'
  })

  hasUnsavedChanges(): boolean {
    return this.commentCards().some(card => card.hasUnsavedChanges());
  }

  changeFilters(value: CommentFilterOptions) {
    this.filterOptions.set(value);
    this.page.set(0);
  }

  onCommentChanged(){
    this.reload()
    this.commentsChanged.emit()
  }

  reload(){
    //Si se fue el único comentario de una página que no es la primera, se vuelve a la anterior
    if (this.lista().length === 1 && this.page() > 0) this.page.update(p => p - 1)
    else this.comments.reload()
  }
}
