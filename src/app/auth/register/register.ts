import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { CredentialRegister } from '../../models/user.model';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { FormErrorMessage } from '../../common/form-error-message/form-error-message';
import { RouterLink } from '@angular/router';
import { Session } from '../session/session';
import { mensajeDeError } from '../../common/http-error';
import { hasChangedFrom } from '../../common/unsaved-changes';
import { UnsavedChangesDirective } from '../../common/unsaved-changes.directive';

const INITIAL_REGISTER_MODEL: CredentialRegister = {
  firstname: '',
  lastname: '',
  email: '',
  phone: '',
  username: '',
  password: '',
};

@Component({
  imports: [FormField, FormErrorMessage, RouterLink, UnsavedChangesDirective],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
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

  model = signal<CredentialRegister>({ ...INITIAL_REGISTER_MODEL });
  resendEmailModel = signal({ email: '' });
  formRegister = form(this.model, (path) => {
    required(path.firstname, {message: 'El primer nombre es requerido'});
    required(path.lastname, {message: 'El apellido es requerido'});
    required(path.email, {message: 'El correo electrónico es requerido'});
    required(path.phone, {message: 'El teléfono es requerido'});
    required(path.username, {message: 'El nombre de usuario es requerido'});
    required(path.password, {message: 'La contraseña es requerida'});

    email(path.email, {message: 'El correo electrónico no es válido'});
    minLength(path.password, 8, {message: 'La contraseña debe tener al menos 8 caracteres'});
  })
  resendForm = form(this.resendEmailModel, (path) => {
    required(path.email, {message: 'El correo electrónico es requerido'});
    email(path.email, {message: 'El correo electrónico no es válido'});
  });

  private sessionProvider = inject(Session);

  error = signal("")
  resendError = signal("")
  resendSuccess = signal("")
  loading = signal(false)
  resendLoading = signal(false)
  pendingVerification = signal(false)
  private readonly savedModel = signal<CredentialRegister>({ ...INITIAL_REGISTER_MODEL })

  hasUnsavedChanges(): boolean {
    return hasChangedFrom(this.model(), this.savedModel());
  }

  onSubmit(event: Event) {
    event.preventDefault();
    if (this.loading() || this.formRegister().invalid()) return;

    const submittedModel = { ...this.model() };
    this.loading.set(true);

    this.sessionProvider.registerUser(submittedModel).subscribe({
      next: () => {
        this.error.set("");
        this.savedModel.set(submittedModel);
        this.resendEmailModel.set({ email: submittedModel.email });
        this.pendingVerification.set(true);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(mensajeDeError(error, "No se pudo completar el registro"));
        this.loading.set(false);
      }
    });
  }

  onResendVerification(event: Event) {
    event.preventDefault();
    if (this.resendLoading() || this.resendForm().invalid()) return;

    this.resendError.set("");
    this.resendSuccess.set("");
    this.resendLoading.set(true);
    this.sessionProvider.resendVerification(this.resendEmailModel().email).subscribe({
      next: () => {
        this.resendSuccess.set('Si hay una cuenta pendiente asociada a ese correo, recibirás un enlace para verificarla.');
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
