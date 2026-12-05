import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service, Signal } from '@angular/core';
import { environment } from '../../../environments/enviroment';
import { CommentComplete, CommentForm, CommentStatus } from '../../models/comment.model';
import { Page } from '../../models/page.model';
import type { CommentFilterOptions } from './comment-filter/comment-filter';

//Filtros, orden y página tal como los espera el back (de a 5 comentarios)
function commentParams(f: CommentFilterOptions, page: number, conEstado: boolean) {
    const params: Record<string, string | number | boolean | string[]> = { page, size: 5 }
    if (f.score !== null) params['score'] = f.score
    if (f.username.trim()) params['username'] = f.username.trim()
    //El estado solo lo filtra el back en los comentarios de un usuario (y solo para el admin)
    if (conEstado && f.status !== 'all') params['active'] = f.status === 'active'
    //Sin orden por puntaje queda el del back: los más nuevos primero
    if (f.scoreOrder !== 'none') params['sort'] = [`score,${f.scoreOrder}`, 'createdAt,desc']
    return params
}

@Service()
export class Comment {
    private readonly http = inject(HttpClient)
    private readonly baseUrl = `${environment.apiUrl}/comments`

    createComment(comment : CommentForm){
        return this.http.post(this.baseUrl, comment)
    }

    getCommentsOfSpace(idSpace: Signal<string>, filters: Signal<CommentFilterOptions>, page: Signal<number>){
        return httpResource<Page<CommentComplete>>(() => ({
            url: `${this.baseUrl}/byspaceid/${idSpace()}`,
            params: commentParams(filters(), page(), false)
        }))
    }

    getCommentsOfUser(idUser: Signal<string>, filters: Signal<CommentFilterOptions>, page: Signal<number>){
        return httpResource<Page<CommentComplete>>(() => ({
            url: `${this.baseUrl}/byconsumerid/${idUser()}`,
            params: commentParams(filters(), page(), true)
        }))
    }

    // NONE: puede escribir uno nuevo · ACTIVE: ya tiene su reseña publicada · MODERATED: un admin la desactivó
    commentStatusOnSpace(idSpace: Signal<string>){
        return httpResource<CommentStatus>(() => `${this.baseUrl}/spaces/${idSpace()}/comment-status`)
    }

    canCommentOnSpace(idSpace: Signal<string>){
        return httpResource<boolean>(() => `${this.baseUrl}/spaces/${idSpace()}/can-comment`)
    }

    deleteComment(idComment: string){
        return this.http.delete(`${this.baseUrl}/deactivate/${idComment}`)
    }

    activateComment(idComment: string){
        return this.http.delete(`${this.baseUrl}/activate/${idComment}`)
    }

    modifyComment(idComment: number, comment: CommentForm){
        return this.http.put(`${this.baseUrl}/${idComment}`, comment)
    }
}
