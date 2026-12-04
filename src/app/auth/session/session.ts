import { computed, inject, Service, signal } from '@angular/core';
import { environment } from '../../../environments/enviroment';
import { CredentialRegister, LoginRequest, LoginResponse, Rol, UserProfileData } from '../../models/user.model';
import { HttpClient } from '@angular/common/http';
import { finalize, tap } from 'rxjs';
import { Router } from '@angular/router';
import { Notificationservice } from '../../user/user-notifications/notificationservice';
import { ToastService } from '../../common/toast-service';
import type { SessionAuthenticationErrorCode } from '../../common/http-error';

@Service()
export class Session {
    private baseUrl = environment.apiUrl + "/auth";
    private http = inject(HttpClient);
    private router = inject(Router);
    private toastService = inject(ToastService);
    private _logoutInProgress = false;

    private _session = signal<LoginResponse | null>(this.loadFromStorage());
    session = this._session.asReadonly();
    isLoggedIn = computed(() => this._session() != null);
    get isLoggingOut(): boolean { return this._logoutInProgress; }
    isAdmin = computed(() => this._session()?.rol === 'ROLE_ADMIN');
    //Solo ADMIN y OFFERER pueden crear, publicar y gestionar espacios (el back también lo exige)
    puedePublicar = computed(() => this.isAdmin() || this._session()?.rol === 'ROLE_OFFERER');
    private _username = signal<string | null>(null);
    username = this._username.asReadonly();

    registerUser(user: CredentialRegister) {
        return this.http.post(`${this.baseUrl}/register`, user);
    }

    resendVerification(email: string) {
        return this.http.post<{ mensaje?: string }>(`${this.baseUrl}/resend-verification`, null, {
            params: { email }
        });
    }

    verifyEmail(token: string) {
        return this.http.post(`${this.baseUrl}/verify-email`, { token });
    }


    //Esto devuelve el login: return ResponseEntity.ok(new LoginResponseDTO(token, "Bearer", rol, consumerId));
    //LoginResponseDTO es: public record LoginResponseDTO(String token, String tipo, String rol, Integer consumerId) {}
    //Guarda en local sotrage la sesion para que no se pierda al recargar
    loginUser(loginRequest: LoginRequest){
        return this.http.post<LoginResponse>(`${this.baseUrl}/login`, loginRequest).pipe(
            tap(res =>{
                localStorage.setItem('session', JSON.stringify(res));
                this._session.set(res);
                this.refrescarRolyUsername(); //Trae el nombre de usuario para la cabecera
            })
        );
    }

    //El rol guardado en la sesion es el que se tenia al loguearse. Si un admin lo cambia despues
    //(por ej. de cliente a oferente), el back aplica el cambio enseguida, pero el front no se entera.
    //Esto vuelve a pedir el usuario y actualiza el rol guardado. Se llama al iniciar la app y al loguearse.
    //De paso guarda el nombre de usuario, que se muestra en la cabecera.
    refrescarRolyUsername(){
        const id = this._session()?.consumerId;
        if (id == null) return;
        this.http.get<UserProfileData>(`${environment.apiUrl}/usuarios/${id}`).subscribe({
            next: u => {
                this._username.set(u.credentials?.username ?? null);
                this.actualizarRol(u.credentials?.rol);
            },
            error: () => {} //Si falla (sin red, token vencido) se queda con el rol que tenia; el 401 lo maneja el interceptor
        });
    }

    private actualizarRol(rol: Rol | undefined){
        const actual = this._session();
        if (!actual || !rol || actual.rol === rol) return;
        const nueva = { ...actual, rol };
        localStorage.setItem('session', JSON.stringify(nueva));
        this._session.set(nueva);
    }

    //Avisa al backend para que invalide el token (blacklist) y despues limpia la sesion local.
    //La sesion local se limpia siempre, aunque el request falle (sin red, token ya vencido, etc.)
    logoutUser(){
        if (this._logoutInProgress) return;
        if (!this._session()) {
            this.clearSession();
            return;
        }
        this._logoutInProgress = true;
        this.http.post(`${this.baseUrl}/logout`, {}).pipe(
            finalize(() => {
                this.clearSession();
                this._logoutInProgress = false;
            })
        ).subscribe({ error: () => {} });
    }

    handleAuthenticationFailure(code: SessionAuthenticationErrorCode): void {
        if (!this._session() || this._logoutInProgress) return;

        const notice = code === 'ACCOUNT_INACTIVE'
            ? 'Tu cuenta está inactiva. Iniciá sesión nuevamente.'
            : 'Tu sesión venció o dejó de ser válida. Iniciá sesión nuevamente.';
        this.clearSession();
        this.toastService.warning(notice);
    }

    //Solo limpia la sesion local, sin llamar al backend.
    //Se usa cuando el token ya no es valido (401) o ya fue invalidado por el backend (baja de cuenta),
    //para no entrar en un loop de 401 -> logout -> 401
    clearSession(){
        localStorage.removeItem('session');
        this._session.set(null);
        this._username.set(null);
        this.router.navigateByUrl('login');
    }


    private loadFromStorage(): LoginResponse | null{ 
        const raw = localStorage.getItem('session');
        return raw ? JSON.parse(raw) : null; 
    }

}
