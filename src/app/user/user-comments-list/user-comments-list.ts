import { Component, computed, inject, input, signal } from '@angular/core';
import { Comment } from '../../spaces/comments/comment';
import { CommentViewCard } from '../../spaces/comments/comment-view-card/comment-view-card';
import { CommentFilter, CommentFilterOptions } from '../../spaces/comments/comment-filter/comment-filter';
import { Paginator } from '../../common/paginator/paginator';

@Component({
  imports: [CommentViewCard, CommentFilter, Paginator],
  selector: 'app-user-comments-list',
  styleUrl: './user-comments-list.css',
  templateUrl: './user-comments-list.html',
})
export class UserCommentsList {
  protected commentService = inject(Comment)
  readonly idUser = input.required<string>()

  readonly page = signal(0)
  filterOptions = signal<CommentFilterOptions>({
    score: null,
    username: '',
    scoreOrder: 'none',
    status: 'all',
  })

  //Filtros, orden y página se resuelven en el back
  readonly comments = this.commentService.getCommentsOfUser(this.idUser, this.filterOptions, this.page)
  readonly lista = computed(() => this.comments.hasValue() ? this.comments.value().content : [])

  //Hay filtros activos: el mensaje de lista vacía cambia
  readonly hayFiltros = computed(() => {
    const f = this.filterOptions()
    return f.score !== null || !!f.username.trim() || f.status !== 'all'
  })

  changeFilters(value: CommentFilterOptions) {
    this.filterOptions.set(value);
    this.page.set(0);
  }

  onCommentChanged(){
    //Si se fue el único comentario de una página que no es la primera, se vuelve a la anterior
    if (this.lista().length === 1 && this.page() > 0) this.page.update(p => p - 1)
    else this.comments.reload()
  }
}
