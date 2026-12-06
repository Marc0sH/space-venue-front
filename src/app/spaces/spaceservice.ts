import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service, Signal, signal } from '@angular/core';
import { switchMap } from 'rxjs';
import { environment } from '../../environments/enviroment';
import { NewSpace, Space, SpaceSearch, SpaceUpdate } from '../models/space.model';
import { ImageUploadUrl, SpaceImage } from '../models/space-image.model';
import { NearbyFilter } from '../models/location.model';

@Service()
export class Spaceservice {
    protected readonly http = inject(HttpClient)

    //Filtrado de espacios (permite reutilización)
    spaceListFiltration(spaces : Space[], order : string){
      let lista = [...spaces];
      if (order === 'Precio') {
        lista.sort((a, b) => a.basePrice - b.basePrice);
      } else if (order === 'Nombre') {
        lista.sort((a, b) => a.nameSpace.localeCompare(b.nameSpace));
      }
      else if (order === 'Rating') {
        lista.sort((a,b) => b.rating - a.rating )
      }

      return lista;
    }

    //Filtra por nombre (sin distinguir mayúsculas ni tildes), por rango de precio base y por calificación promedio mínima
    spaceListSearch(spaces: Space[], busqueda: SpaceSearch) {
      const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      const nombre = normalizar(busqueda.nombre);
      return spaces.filter(s =>
        (!nombre || normalizar(s.nameSpace).includes(nombre)) &&
        (busqueda.precioMin === null || s.basePrice >= busqueda.precioMin) &&
        (busqueda.precioMax === null || s.basePrice <= busqueda.precioMax) &&
        (busqueda.calificacionMin === null || (s.rating ?? 0) >= busqueda.calificacionMin)
      );
    }

    //Arma la URL pública de una imagen a partir de la key guardada en el back
    imageUrl(key: string) {
      return key.startsWith('http') ? key : `${environment.mediaUrl}/${key}`;
    }

    // Llamadas HTTP
    //Sin filtro trae todos los espacios activos; con filtro, solo los que están dentro del radio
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

    //Solo ADMIN: incluye los espacios inactivos
    getAllSpaces() {
      return httpResource<Space[]>(() => `${environment.apiUrl}/spaces/showinactives`);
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

    getSpacesByOwnerLogged() {
      return this.http.get<Space[]>(`${environment.apiUrl}/spaces/ownedspaces`);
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
