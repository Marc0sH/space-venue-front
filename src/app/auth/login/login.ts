import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { LoginRequest } from '../../models/user.model';
import { email, form, required, FormField } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormErrorMessage } from '../../common/form-error-message/form-error-message';
import { Session } from '../session/session';
import { codigoDeError, mensajeDeError } from '../../common/http-error';

@Component({
  imports: [FormField, FormErrorMessage, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private destroyRef = inject(DestroyRef)
  private intervaloId: ReturnType<typeof setInterval> | null = null
  private readonly TIEMPO_INICIAL = 60

  segundosRestantes = signal(0);
  botonDeshabilitado = computed(() => this.segundosRestantes() > 0)

  constructor(){
    this.limpiarIntervalo()
    this.destroyRef.onDestroy(() => this.limpiarIntervalo())
  }

  iniciarTimer(){
    this.limpiarIntervalo()
    this.segundosRestantes.set(this.TIEMPO_INICIAL)

    this.intervaloId = setInterval(() => {
      if (this.segundosRestantes() > 0) {
        this.segundosRestantes.update((valor) => valor - 1);
      } else {
        this.limpiarIntervalo();
      }
    }, 1000)
  }

  private limpiarIntervalo(){
    if(this.intervaloId){
      clearInterval(this.intervaloId)
      this.intervaloId = null
    }
  }


  private loginServiceProvider = inject(Session);
  error = signal<string>("");
  private router = inject(Router);
  private route = inject(ActivatedRoute); /// ActivatedRoute para obtener parámetros de la URL, como returnUrl
  loading = signal<boolean>(false);
  resendEmailModel = signal({ email: '' });
  resendForm = form(this.resendEmailModel, (path) => {
    required(path.email, {message: 'El correo electrónico es requerido'});
    email(path.email, {message: 'El correo electrónico no es válido'});
  });
  showResendVerification = signal(false);
  resendLoading = signal(false);
  resendError = signal('');
  resendSuccess = signal('');

  model = signal<LoginRequest>({username: "", password: ""});
  loginForm = form(this.model, (path) => {
    required(path.username, {message: "El nombre de usuario es requerido"})
    required(path.password, {message: "La contraseña es requerida"})
    //Por el momento no voy a incluir mas restricciones, no vaya a ser que no coincidan con las de registro
  })

  onSubmit(event: Event) {
    event.preventDefault();
    if (this.loading() || this.loginForm().invalid()) return;

    this.loading.set(true);
    this.showResendVerification.set(false);

    this.loginServiceProvider.loginUser(this.model()).subscribe({
      next: () => {
        this.error.set("");
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        // Si el login se inició desde una ruta protegida, volvemos allí; si no, mantenemos el destino habitual.
        this.router.navigateByUrl(returnUrl || '/espacios');
        this.loading.set(false);
      },
      error: (error) => {
        switch (codigoDeError(error)) {
          case 'EMAIL_NOT_VERIFIED':
            this.error.set('Debés verificar tu dirección de correo electrónico para iniciar sesión.');
            this.showResendVerification.set(true);
            break;
          case 'INVALID_CREDENTIALS':
            this.error.set('Nombre de usuario o contraseña incorrectos.');
            break;
          case 'ACCOUNT_INACTIVE':
            this.error.set('Tu cuenta está inactiva. No podés iniciar sesión.');
            break;
          default:
            this.error.set(mensajeDeError(error, "No se pudo iniciar sesión"));
        }
        this.loading.set(false);
      }
    });
  }

  onResendVerification(event: Event) {
    event.preventDefault();
    if (this.resendLoading() || this.resendForm().invalid()) return;

    this.resendError.set('');
    this.resendSuccess.set('');
    this.resendLoading.set(true);
    this.loginServiceProvider.resendVerification(this.resendEmailModel().email).subscribe({
      next: (response) => {
        this.resendSuccess.set(response.mensaje || 'Si hay una cuenta pendiente asociada a ese correo, recibirás un enlace para verificarla.');
        this.resendLoading.set(false);
        this.iniciarTimer()
      },
      error: (error) => {
        this.resendError.set(mensajeDeError(error, 'No se pudo solicitar el reenvío del correo'));
        this.resendLoading.set(false);
      }
    });
  }
}
