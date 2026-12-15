import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service, Signal, signal } from '@angular/core';
import { switchMap } from 'rxjs';
import { environment } from '../../environments/enviroment';
import { NewSpace, Space, SpaceQuery, SpaceUpdate } from '../models/space.model';
import { Page } from '../models/page.model';
import { ImageUploadUrl, SpaceImage } from '../models/space-image.model';
import { NearbyFilter } from '../models/location.model';

@Service()
export class Spaceservice {
    protected readonly http = inject(HttpClient)

    //Orden elegido en el filtro -> parámetro sort del back. Siempre termina en idSpace para que las páginas sean estables
    spaceSort(order: string): string[] {
      switch (order) {
        case 'Precio': return ['basePrice,asc', 'idSpace,desc'];
        case 'Nombre': return ['nameSpace,asc', 'idSpace,desc'];
        case 'Rating': return ['rating,desc', 'idSpace,desc'];
        default: return ['idSpace,desc'];
      }
    }

    //Arma la URL pública de una imagen a partir de la key guardada en el back
    imageUrl(key: string) {
      return key.startsWith('http') ? key : `${environment.mediaUrl}/${key}`;
    }

    // Llamadas HTTP
    //Búsqueda sin paginación: permite combinar cercanía, nombre y capacidad
    getSpaces(
      cercania: Signal<NearbyFilter | null> = signal(null),
      capacity: Signal<number | null> = signal(null),
      nameSpace: Signal<string> = signal(''),
    ) {
      return httpResource<Space[]>(() => {
        const filtro = cercania();
        const cantidad = capacity();
        const nombre = nameSpace().trim();
        if (!filtro && cantidad === null) return { url: `${environment.apiUrl}/spaces` };
        return {
          url: `${environment.apiUrl}/spaces/byfields`,
          method: 'POST',
          body: {
            ...(filtro ? { lat: filtro.latitude, lng: filtro.longitude, radious: filtro.radiusKm } : {}),
            ...(nombre ? { nameSpace: nombre } : {}),
            ...(cantidad === null ? {} : { capacity: cantidad }),
          }
        };
      });
    }

    //Primeros espacios disponibles en el orden pedido (carruseles de la página principal)
    getFirstSpaces(sort: string[], size: number) {
      return httpResource<Page<Space>>(() => ({ url: `${environment.apiUrl}/spaces`, params: { sort, size } }));
    }

    //Espacios destacados: el back los filtra y ordena por rating y cantidad de reseñas
    getFeaturedSpaces() {
      return httpResource<Page<Space>>(() => ({ url: `${environment.apiUrl}/spaces/featured` }));
    }

    //Listado de /espacios/todos: los filtros van en el body y la página y el orden en la URL.
    //Se vuelve a pedir cada vez que cambia la consulta
    searchSpaces(consulta: Signal<SpaceQuery>) {
      return httpResource<Page<Space>>(() => {
        const { busqueda, cercania, orden, page } = consulta();
        return {
          url: `${environment.apiUrl}/spaces/byfields`,
          method: 'POST',
          params: { page, size: 12, sort: this.spaceSort(orden) },
          body: {
            nameSpace: busqueda.nombre.trim() || null,
            minPrice: busqueda.precioMin,
            maxPrice: busqueda.precioMax,
            minRating: busqueda.calificacionMin,
            ...(busqueda.capacity === null ? {} : { capacity: busqueda.capacity }),
            lat: cercania?.latitude ?? null,
            lng: cercania?.longitude ?? null,
            radious: cercania?.radiusKm ?? null,
          }
        };
      });
    }

    //Solo ADMIN: incluye los espacios inactivos. estado es Todos, Activos, Inactivos o un motivo de baja
    getAllSpaces(consulta: Signal<{ texto: string, estado: string, page: number }>) {
      return httpResource<Page<Space>>(() => {
        const { texto, estado, page } = consulta();
        const params: Record<string, string | number | boolean> = { page, size: 15 };
        if (texto.trim()) params['q'] = texto.trim();
        if (estado === 'Activos') params['active'] = true;
        else if (estado !== 'Todos') {
          params['active'] = false;
          if (estado !== 'Inactivos') params['reason'] = estado;
        }
        return { url: `${environment.apiUrl}/spaces/showinactives`, params };
      });
    }

    //Solo ADMIN: activa o desactiva un espacio
    setActive(id: number, active: boolean) {
      return this.http.put<{ mensaje: string }>(`${environment.apiUrl}/spaces/${id}/active`, null, { params: { active } });
    }

    getById(id: Signal<string | undefined>) {
     return httpResource<Space>(() => id() ? `${environment.apiUrl}/spaces/${id()}` : undefined);
    }

    createSpace(space : NewSpace){
      return this.http.post<{ idSpace: number }>(`${environment.apiUrl}/spaces/ownedspace`, space)
    }

    //"Mis espacios", de a una página
    getSpacesByOwnerLogged(page: number, orden: string) {
      return this.http.get<Page<Space>>(`${environment.apiUrl}/spaces/ownedspaces`, {
        params: { page, size: 10, sort: this.spaceSort(orden) }
      });
    }

    //Todos los espacios propios sin paginar (id y nombre alcanzan), para los selectores del panel del oferente
    getAllOwnedSpaces() {
      return this.http.post<Space[]>(`${environment.apiUrl}/spaces/ownedspaces/byfields`, {});
    }

    //Edita los datos de un espacio propio. El back lo deja inactivo hasta que un admin lo vuelva a aprobar
    updateOwnedSpace(id: number, space: SpaceUpdate) {
      return this.http.put<{ mensaje: string }>(`${environment.apiUrl}/spaces/ownedspace/${id}`, space);
    }

    //Soft delete de un espacio propio
    deleteOwnedSpace(id: number) {
      return this.http.delete<{ mensaje: string }>(`${environment.apiUrl}/spaces/ownedspace/${id}`);
    }

    pauseOwnedSpace(id: number) {
      return this.http.delete<{ mensaje: string }>(`${environment.apiUrl}/spaces/ownedspace/pause/${id}`);
    }

    reactiveOwnedSpace(id: number) {
      return this.http.put<{ mensaje: string }>(
        `${environment.apiUrl}/spaces/ownedspace/reactive/${id}`,
        null
      );
    }

    //Borra la imagen de la base y de S3. Si la borra el dueño, el back deja el espacio inactivo
    deleteImage(idImage: number) {
      return this.http.delete<void>(`${environment.apiUrl}/spaceimages/${idImage}`);
    }

    getImagesBySpaceId(id: Signal<string>) {
      return httpResource<SpaceImage[]>(() => `${environment.apiUrl}/spaceimages/byspaceid/${id()}`);
    }

    //1. El back firma una URL de subida  2. El archivo va directo a S3  3. Se registra la imagen en el espacio
    //El PUT a S3 no lleva el token porque no empieza con apiUrl (ver auth-interceptor)
    uploadImage(idSpace: number, file: File) {
      return this.http.post<ImageUploadUrl>(`${environment.apiUrl}/spaceimages/upload-url`, {
        idSpace, contentType: file.type, size: file.size
      }).pipe(
        switchMap(({ uploadUrl, key }) =>
          this.http.put(uploadUrl, file, { headers: { 'Content-Type': file.type }, responseType: 'text' }).pipe(
            switchMap(() => this.http.post<void>(`${environment.apiUrl}/spaceimages`, {
              idSpace,
              fileName: file.name,
              urlImage: key,
              // Fecha local sin zona horaria, que es lo que espera el LocalDateTime del back
              dateSend: new Date().toLocaleString('sv-SE').replace(' ', 'T')
            }))
          )
        )
      );
    }
}
